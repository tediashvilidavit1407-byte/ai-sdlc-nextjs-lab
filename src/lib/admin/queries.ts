import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ApprovalStatus, Role } from "@/lib/auth/profile";

/**
 * Admin data. Call only after requireAdmin(): reads go through the admin's own session,
 * so RLS (public.is_admin()) is the real gate; the service role is used only for e-mail
 * addresses, which live in auth.users.
 */

export type AdminAccount = {
  id: string;
  email: string | null;
  role: Role;
  accountKind: "individual" | "organization" | null;
  portal: string;
  fullName: string;
  phone: string | null;
  organizationName: string | null;
  contactPosition: string | null;
  status: ApprovalStatus;
  statusReason: string | null;
  createdAt: string;
  reviewedAt: string | null;
  military: {
    rank: string;
    unit: string;
    position: string;
    serviceEmail: string | null;
    hasIdCard: boolean;
    idConsentAt: string | null;
  } | null;
};

export const STATUS_FILTERS = ["pending", "approved", "rejected", "suspended", "all"] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number];

export async function listAccounts(filter: StatusFilter): Promise<AdminAccount[]> {
  const supabase = await createClient();
  let query = supabase
    .from("profiles")
    .select(
      "id, role, account_kind, portal, full_name, phone, organization_name, contact_position, status, status_reason, created_at, reviewed_at, military_profiles(rank, unit, position, service_email, id_card_path, id_consent_at)",
    )
    .order("created_at", { ascending: false })
    .limit(200);
  if (filter !== "all") query = query.eq("status", filter);
  const { data, error } = await query;
  if (error) throw new Error(`Failed to load accounts: ${error.message}`);

  const emails = await emailsById((data ?? []).map((r) => r.id));
  return (data ?? []).map((r) => {
    const m = (
      Array.isArray(r.military_profiles) ? r.military_profiles[0] : r.military_profiles
    ) as
      | {
          rank: string;
          unit: string;
          position: string;
          service_email: string | null;
          id_card_path: string | null;
          id_consent_at: string | null;
        }
      | null
      | undefined;
    return {
      id: r.id,
      email: emails.get(r.id) ?? null,
      role: r.role as Role,
      accountKind: r.account_kind as AdminAccount["accountKind"],
      portal: r.portal,
      fullName: r.full_name,
      phone: r.phone,
      organizationName: r.organization_name,
      contactPosition: r.contact_position,
      status: r.status as ApprovalStatus,
      statusReason: r.status_reason,
      createdAt: r.created_at,
      reviewedAt: r.reviewed_at,
      military: m
        ? {
            rank: m.rank,
            unit: m.unit,
            position: m.position,
            serviceEmail: m.service_email,
            hasIdCard: Boolean(m.id_card_path),
            idConsentAt: m.id_consent_at,
          }
        : null,
    };
  });
}

/** Number of accounts waiting for review (RLS: only admins see other profiles). */
export async function pendingCount(): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  return count ?? 0;
}

export type AuditEntry = { id: number; action: string; createdAt: string; target: string | null };

export async function recentAudit(limit = 15): Promise<AuditEntry[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("audit_log")
    .select("id, action, created_at, target_user_id, details")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []).map((r) => ({
    id: r.id,
    action: r.action,
    createdAt: r.created_at,
    target:
      ((r.details as Record<string, unknown> | null)?.name as string | undefined) ??
      r.target_user_id,
  }));
}

async function emailsById(ids: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (ids.length === 0) return map;
  const wanted = new Set(ids);
  const admin = createAdminClient();
  for (let page = 1; page <= 10 && map.size < wanted.size; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error || !data.users.length) break;
    for (const u of data.users) if (wanted.has(u.id) && u.email) map.set(u.id, u.email);
  }
  return map;
}
