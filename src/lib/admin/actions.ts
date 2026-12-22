"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentProfile } from "@/lib/auth/profile";
import { readLocale } from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/server";

export type ReviewState = {
  status: "idle" | "done" | "error";
  message?: "selfLock" | "consentRequired" | "error";
};

const reviewSchema = z.object({
  userId: z.string().uuid(),
  action: z.enum(["approve", "reject", "suspend", "reinstate", "role_military", "role_general"]),
  reason: z
    .string()
    .trim()
    .max(500)
    .transform((v) => v || null),
});

/**
 * Admin decision on an account. Authorisation is checked here AND by RLS
 * (only public.is_admin() may update profiles or write the audit log).
 */
export async function reviewAccount(_prev: ReviewState, formData: FormData): Promise<ReviewState> {
  const lang = readLocale(formData.get("lang"));
  const admin = await getCurrentProfile();
  if (!admin || admin.role !== "admin" || admin.status !== "approved") {
    return { status: "error", message: "error" };
  }

  const parsed = reviewSchema.safeParse({
    userId: formData.get("userId"),
    action: formData.get("action"),
    reason: String(formData.get("reason") ?? ""),
  });
  if (!parsed.success) return { status: "error", message: "error" };
  const { userId, action, reason } = parsed.data;
  if (userId === admin.id) return { status: "error", message: "selfLock" };

  const supabase = await createClient();

  // A military account with an ID photo is approved only after the admin has recorded the
  // ID consent. One without a military profile did not come through the form (SEC-004).
  if (action === "approve" || action === "reinstate") {
    const { data: target } = await supabase
      .from("profiles")
      .select("role, military_profiles(id_card_path, id_consent_at)")
      .eq("id", userId)
      .maybeSingle();
    const m = target?.military_profiles;
    const military = Array.isArray(m) ? m[0] : m;
    const blocked = !military || (Boolean(military.id_card_path) && !military.id_consent_at);
    if (target?.role === "military" && blocked) {
      return { status: "error", message: "consentRequired" };
    }
  }

  const now = new Date().toISOString();
  const change: Record<string, unknown> =
    action === "approve" || action === "reinstate"
      ? { status: "approved", status_reason: null }
      : action === "reject"
        ? { status: "rejected", status_reason: reason }
        : action === "suspend"
          ? { status: "suspended", status_reason: reason }
          : { role: action === "role_military" ? "military" : "general" };

  const { data: updated, error } = await supabase
    .from("profiles")
    .update({ ...change, reviewed_by: admin.id, reviewed_at: now })
    .eq("id", userId)
    .neq("role", "admin") // admins are managed directly in the database
    .select("full_name")
    .maybeSingle();
  if (error || !updated) {
    console.error(`[admin] review failed: ${error?.message ?? "no row updated"}`);
    return { status: "error", message: "error" };
  }

  const { error: logError } = await supabase.from("audit_log").insert({
    actor_id: admin.id,
    target_user_id: userId,
    action,
    details: { reason, name: updated.full_name },
  });
  // SEC-009: the decision is saved; a missing trail must at least reach the server log.
  if (logError) console.error(`[admin] audit log failed for ${action}: ${logError.message}`);

  revalidatePath(`/${lang}/admin`);
  return { status: "done" };
}

const consentSchema = z.object({
  userId: z.string().uuid(),
  consent: z.enum(["record", "withdraw"]),
});

/**
 * The administrator records (or withdraws) the person's consent to use their military ID photo
 * for verification. Admin-only: checked here AND by RLS ("Admins record ID consent").
 */
export async function setIdConsent(_prev: ReviewState, formData: FormData): Promise<ReviewState> {
  const lang = readLocale(formData.get("lang"));
  const admin = await getCurrentProfile();
  if (!admin || admin.role !== "admin" || admin.status !== "approved") {
    return { status: "error", message: "error" };
  }

  const parsed = consentSchema.safeParse({
    userId: formData.get("userId"),
    consent: formData.get("consent"),
  });
  if (!parsed.success) return { status: "error", message: "error" };
  const { userId, consent } = parsed.data;
  if (userId === admin.id) return { status: "error", message: "selfLock" };

  const record = consent === "record";
  const supabase = await createClient();
  const { data: updated, error } = await supabase
    .from("military_profiles")
    .update({
      id_consent_at: record ? new Date().toISOString() : null,
      id_consent_by: record ? admin.id : null,
    })
    .eq("user_id", userId)
    .select("user_id")
    .maybeSingle();
  if (error || !updated) {
    console.error(`[admin] id consent failed: ${error?.message ?? "no row updated"}`);
    return { status: "error", message: "error" };
  }

  const { error: logError } = await supabase.from("audit_log").insert({
    actor_id: admin.id,
    target_user_id: userId,
    action: record ? "id_consent_recorded" : "id_consent_withdrawn",
    details: {},
  });
  if (logError) console.error(`[admin] audit log failed for id consent: ${logError.message}`);

  revalidatePath(`/${lang}/admin`);
  return { status: "done" };
}
