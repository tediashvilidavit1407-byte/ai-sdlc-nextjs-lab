"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentProfile } from "@/lib/auth/profile";
import { readLocale } from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/server";

export type ReviewState = { status: "idle" | "done" | "error"; message?: "selfLock" | "error" };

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

  const now = new Date().toISOString();
  const change: Record<string, unknown> =
    action === "approve" || action === "reinstate"
      ? { status: "approved", status_reason: null }
      : action === "reject"
        ? { status: "rejected", status_reason: reason }
        : action === "suspend"
          ? { status: "suspended", status_reason: reason }
          : { role: action === "role_military" ? "military" : "general" };

  const supabase = await createClient();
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

  await supabase.from("audit_log").insert({
    actor_id: admin.id,
    target_user_id: userId,
    action,
    details: { reason, name: updated.full_name },
  });

  revalidatePath(`/${lang}/admin`);
  return { status: "done" };
}
