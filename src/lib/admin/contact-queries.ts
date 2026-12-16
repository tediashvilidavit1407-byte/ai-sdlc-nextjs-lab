import "server-only";
import { createClient } from "@/lib/supabase/server";
import {
  CONTACT_CATEGORIES,
  CONTACT_LANGS,
  CONTACT_PRIORITIES,
  classifyContact,
  type ContactCategory,
  type ContactLang,
  type ContactPriority,
} from "@/lib/contact/classify";
import { isMissingColumnError } from "@/lib/contact/triage-columns";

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
  /** Stored triage, or computed on the fly for rows created before the triage migration. */
  category: ContactCategory;
  priority: ContactPriority;
  detectedLang: ContactLang;
};

export const CONTACT_FILTERS = ["open", "handled", "all"] as const;
export type ContactFilter = (typeof CONTACT_FILTERS)[number];

/** Category filter: "all" or one of the five categories. */
export const CONTACT_CATEGORY_FILTERS = ["all", ...CONTACT_CATEGORIES] as const;
export type ContactCategoryFilter = (typeof CONTACT_CATEGORY_FILTERS)[number];

const BASE_COLUMNS =
  "id, full_name, organization, email, message, program_slug, locale, created_at, handled_at";
const TRIAGE_COLUMNS = `${BASE_COLUMNS}, category, priority, detected_lang`;

type Row = {
  id: string;
  full_name: string;
  organization: string | null;
  email: string;
  message: string;
  program_slug: string | null;
  locale: string;
  created_at: string;
  handled_at: string | null;
  category?: string | null;
  priority?: string | null;
  detected_lang?: string | null;
};

const pick = <T extends string>(list: readonly T[], v: string | null | undefined): T | null =>
  list.find((x) => x === v) ?? null;

export function toContactRequest(r: Row): ContactRequest {
  const locale = pick(CONTACT_LANGS, r.locale) ?? "en";
  const computed = classifyContact({
    message: r.message,
    organization: r.organization,
    programSlug: r.program_slug,
    locale,
  });
  return {
    id: r.id,
    fullName: r.full_name,
    organization: r.organization,
    email: r.email,
    message: r.message,
    programSlug: r.program_slug,
    locale: r.locale,
    createdAt: r.created_at,
    handledAt: r.handled_at,
    category: pick(CONTACT_CATEGORIES, r.category) ?? computed.category,
    priority: pick(CONTACT_PRIORITIES, r.priority) ?? computed.priority,
    detectedLang: pick(CONTACT_LANGS, r.detected_lang) ?? computed.detectedLang,
  };
}

/**
 * Newest first. The category filter is applied after triage is resolved (stored value, or
 * computed for old rows), so it also works before the migration is applied.
 */
export async function listContactRequests(
  filter: ContactFilter,
  category: ContactCategoryFilter = "all",
): Promise<ContactRequest[]> {
  const supabase = await createClient();
  const run = (columns: string) => {
    let query = supabase
      .from("contact_requests")
      .select(columns)
      .order("created_at", { ascending: false })
      .limit(200);
    if (filter === "open") query = query.is("handled_at", null);
    if (filter === "handled") query = query.not("handled_at", "is", null);
    return query;
  };
  let { data, error } = await run(TRIAGE_COLUMNS);
  if (error && isMissingColumnError(error)) {
    // Triage migration not applied yet: fall back to the old columns (triage is computed below).
    ({ data, error } = await run(BASE_COLUMNS));
  }
  if (error) throw new Error(`Failed to load contact requests: ${error.message}`);
  const items = ((data ?? []) as unknown as Row[]).map(toContactRequest);
  return category === "all" ? items : items.filter((c) => c.category === category);
}

/** Number of requests nobody has handled yet, for the admin nav badge. 0 if the count fails. */
export async function countOpenContacts(): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("contact_requests")
    .select("id", { count: "exact", head: true })
    .is("handled_at", null);
  if (error) {
    console.error(`[admin] open contact count failed: ${error.message}`);
    return 0;
  }
  return count ?? 0;
}
