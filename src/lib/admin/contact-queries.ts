import "server-only";
import { createClient } from "@/lib/supabase/server";

/** Contact requests for the admin inbox. Call only after requireAdmin(); RLS is the real gate. */
export type ContactRequest = {
  id: string;
  fullName: string;
  organization: string | null;
  email: string;
  message: string;
  programSlug: string | null;
  locale: string;
  createdAt: string;
  handledAt: string | null;
};

export const CONTACT_FILTERS = ["open", "handled", "all"] as const;
export type ContactFilter = (typeof CONTACT_FILTERS)[number];

export async function listContactRequests(filter: ContactFilter): Promise<ContactRequest[]> {
  const supabase = await createClient();
  let query = supabase
    .from("contact_requests")
    .select(
      "id, full_name, organization, email, message, program_slug, locale, created_at, handled_at",
    )
    .order("created_at", { ascending: false })
    .limit(200);
  if (filter === "open") query = query.is("handled_at", null);
  if (filter === "handled") query = query.not("handled_at", "is", null);
  const { data, error } = await query;
  if (error) throw new Error(`Failed to load contact requests: ${error.message}`);
  return (data ?? []).map((r) => ({
    id: r.id,
    fullName: r.full_name,
    organization: r.organization,
    email: r.email,
    message: r.message,
    programSlug: r.program_slug,
    locale: r.locale,
    createdAt: r.created_at,
    handledAt: r.handled_at,
  }));
}
