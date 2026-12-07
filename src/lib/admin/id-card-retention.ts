import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Audit PII-001 (decision B, 2026-12-07): the military ID photo is only needed to decide
 * on the account. It is deleted ID_CARD_RETENTION_DAYS after the account is approved or
 * rejected, and when the account no longer exists (orphaned files).
 */
export const ID_CARD_RETENTION_DAYS = 7;
const BUCKET = "military-ids";
/** Orphan files younger than this are kept: sign-up uploads the photo before the row exists. */
const ORPHAN_GRACE_MS = 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function retentionCutoff(now: Date): string {
  return new Date(now.getTime() - ID_CARD_RETENTION_DAYS * DAY_MS).toISOString();
}

type StoredFile = { name: string; created_at?: string | null };

/** Files in a folder of a user who has no military profile, older than the grace period. */
export function orphanFiles(folder: string, files: StoredFile[], now: Date): string[] {
  return files
    .filter((f) => f.created_at && now.getTime() - Date.parse(f.created_at) > ORPHAN_GRACE_MS)
    .map((f) => `${folder}/${f.name}`);
}

export type PurgeResult = { expired: number; orphaned: number };

/** Deletes expired and orphaned ID photos. Safe to run repeatedly. */
export async function purgeIdCards(now = new Date()): Promise<PurgeResult> {
  const admin = createAdminClient();
  const result: PurgeResult = { expired: 0, orphaned: 0 };

  // 1. Decided accounts: approved or rejected more than N days ago.
  const { data: due, error } = await admin
    .from("military_profiles")
    .select("user_id, id_card_path, profiles!inner(status, reviewed_at)")
    .not("id_card_path", "is", null)
    .in("profiles.status", ["approved", "rejected"])
    .lt("profiles.reviewed_at", retentionCutoff(now));
  if (error) throw new Error(`id-card purge query failed: ${error.message}`);

  for (const row of due ?? []) {
    const path = row.id_card_path as string;
    const removed = await admin.storage.from(BUCKET).remove([path]);
    if (removed.error) {
      console.error(`[id-card purge] remove failed: ${removed.error.message}`);
      continue;
    }
    await admin.from("military_profiles").update({ id_card_path: null }).eq("user_id", row.user_id);
    await admin.from("audit_log").insert({
      actor_id: null,
      target_user_id: row.user_id,
      action: "delete_id_card",
      details: { reason: `retention_${ID_CARD_RETENTION_DAYS}d` },
    });
    result.expired += 1;
  }

  // 2. Orphans: folders (one per user id) whose user has no military profile any more.
  const { data: folders } = await admin.storage.from(BUCKET).list("", { limit: 1000 });
  const names = (folders ?? []).filter((f) => f.id === null).map((f) => f.name);
  if (names.length > 0) {
    const { data: known } = await admin
      .from("military_profiles")
      .select("user_id")
      .in("user_id", names);
    const knownIds = new Set((known ?? []).map((k) => k.user_id as string));
    for (const folder of names.filter((n) => !knownIds.has(n))) {
      const { data: files } = await admin.storage.from(BUCKET).list(folder, { limit: 100 });
      const paths = orphanFiles(folder, files ?? [], now);
      if (paths.length === 0) continue;
      const removed = await admin.storage.from(BUCKET).remove(paths);
      if (!removed.error) result.orphaned += paths.length;
    }
  }

  return result;
}
