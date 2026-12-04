import "server-only";
import { redirect } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser, type SessionUser } from "./session";

export type Role = "general" | "military" | "admin";
export type ApprovalStatus = "pending" | "approved" | "rejected" | "suspended";

export type Profile = {
  id: string;
  role: Role;
  accountKind: "individual" | "organization" | null;
  portal: "military" | "civil";
  fullName: string;
  organizationName: string | null;
  status: ApprovalStatus;
  statusReason: string | null;
  military: { rank: string; unit: string; position: string } | null;
};

/** The signed-in user's own profile (RLS: users can only read their own row). */
export async function getCurrentProfile(): Promise<(Profile & { user: SessionUser }) | null> {
  const user = await getSessionUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select(
      "id, role, account_kind, portal, full_name, organization_name, status, status_reason, military_profiles(rank, unit, position)",
    )
    .eq("id", user.id)
    .maybeSingle();
  if (!data) return null;
  const mil =
    (data.military_profiles as unknown as Profile["military"] | Profile["military"][]) ?? null;
  return {
    user,
    id: data.id,
    role: data.role as Role,
    accountKind: data.account_kind as Profile["accountKind"],
    portal: data.portal as Profile["portal"],
    fullName: data.full_name,
    organizationName: data.organization_name,
    status: data.status as ApprovalStatus,
    statusReason: data.status_reason,
    military: Array.isArray(mil) ? (mil[0] ?? null) : mil,
  };
}

/** Approved users only; others go to their account page, which explains the status. */
export async function requireApproved(lang: Locale, nextPath: string) {
  const profile = await getCurrentProfile();
  if (!profile) redirect(`/${lang}/login?next=${encodeURIComponent(nextPath)}`);
  if (profile.status !== "approved") redirect(`/${lang}/account`);
  return profile;
}

/** Approved administrators only (also enforced by RLS via public.is_admin()). */
export async function requireAdmin(lang: Locale) {
  const profile = await getCurrentProfile();
  if (!profile) redirect(`/${lang}/login?next=${encodeURIComponent(`/${lang}/admin`)}`);
  if (profile.role !== "admin" || profile.status !== "approved") redirect(`/${lang}/account`);
  return profile;
}
