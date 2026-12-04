import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/config";
import { publicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import seedJson from "../../../supabase/seed/programs.json";
import {
  seedToRow,
  toProgram,
  toProgramCard,
  toProgramTeaser,
  type Program,
  type ProgramCard,
  type ProgramSeed,
  type ProgramTeaser,
} from "./schema";

/**
 * Access model (spec 006):
 * - PUBLIC (anon key, shared cache): cards and teasers — title, lead, short_info, SEO, format columns.
 * - PRIVATE (user's session, never shared-cached, APPROVED users only — spec 007): long_info,
 *   delivery_info (table program_private_translations), modules, outcomes, audiences, module links. The database refuses these to anonymous requests (RLS + column grants),
 *   so private data has NO seed fallback: on error we show nothing rather than leak content.
 */

export const PROGRAMS_TAG = "programs";
const seed = seedJson as unknown as ProgramSeed[];

const CARD_SELECT =
  "id, slug, code, icon, sort_order, program_translations!inner(title, lead, short_info)";
const TEASER_SELECT = `id, slug, code, icon, sort_order, duration_days, group_size_min, group_size_max, course_mode,
  program_translations!inner(title, lead, short_info, seo_title, seo_description)`;
const DETAIL_SELECT = `id, slug, code, icon, sort_order, duration_days, group_size_min, group_size_max, course_mode,
  program_translations!inner(*),
  program_private_translations(long_info, delivery_info, locale),
  program_modules(id, slug, sort_order, program_module_translations(title, short_info, long_info, locale)),
  program_outcomes(sort_order, program_outcome_translations(text, locale)),
  program_audiences(sort_order, program_audience_translations(text, locale))`;

/** Public seed fallback (cards/teasers only — never used for private content). */
function seedRows(locale: Locale) {
  return seed
    .filter((p) => p.published)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((p) => seedToRow(p, locale));
}

function warnFallback(reason: string) {
  console.warn(`[programs] Supabase unavailable (${reason}); serving bundled public seed content.`);
}

/** PUBLIC · Program cards (short info) for a locale, ordered for display. */
export async function getProgramCards(locale: Locale): Promise<ProgramCard[]> {
  "use cache";
  cacheTag(PROGRAMS_TAG);
  cacheLife("hours");

  const { data, error } = await publicClient()
    .from("programs")
    .select(CARD_SELECT)
    .eq("program_translations.locale", locale)
    .order("sort_order");
  if (error || !data?.length) {
    warnFallback(error?.message ?? "no rows");
    return seedRows(locale)
      .map(toProgramCard)
      .filter((p): p is ProgramCard => p !== null);
  }
  return data.map(toProgramCard).filter((p): p is ProgramCard => p !== null);
}

/** PUBLIC · Teaser of one program (what guests see), by its unique slug. */
export async function getProgramTeaser(
  locale: Locale,
  slug: string,
): Promise<ProgramTeaser | null> {
  "use cache";
  cacheTag(PROGRAMS_TAG, `${PROGRAMS_TAG}:${slug}`);
  cacheLife("hours");

  const { data, error } = await publicClient()
    .from("programs")
    .select(TEASER_SELECT)
    .eq("slug", slug)
    .eq("program_translations.locale", locale)
    .maybeSingle();
  if (error) {
    warnFallback(error.message);
    const row = seedRows(locale).find((p) => p.slug === slug);
    return row ? toProgramTeaser(row) : null;
  }
  return data ? toProgramTeaser(data) : null;
}

/**
 * PRIVATE · Full program (long info, modules, outcomes, audience) using the visitor's session.
 * Returns null for guests: the database itself returns no private rows to them.
 */
export async function getProgramDetail(locale: Locale, slug: string): Promise<Program | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("programs")
    .select(DETAIL_SELECT)
    .eq("slug", slug)
    .eq("program_translations.locale", locale)
    .eq("program_private_translations.locale", locale)
    .eq("program_modules.program_module_translations.locale", locale)
    .eq("program_outcomes.program_outcome_translations.locale", locale)
    .eq("program_audiences.program_audience_translations.locale", locale)
    .maybeSingle();
  if (error) {
    // Expected for guests (permission denied on private columns); no fallback by design.
    return null;
  }
  return data ? toProgram(data) : null;
}

/** PUBLIC · Slugs of all published programs (for generateStaticParams and the sitemap). */
export async function getProgramSlugs(): Promise<string[]> {
  "use cache";
  cacheTag(PROGRAMS_TAG);
  cacheLife("hours");

  const { data, error } = await publicClient().from("programs").select("slug").order("sort_order");
  if (error || !data?.length) {
    warnFallback(error?.message ?? "no rows");
    return seedRows("en").map((p) => p.slug);
  }
  return data.map((row) => row.slug);
}

/**
 * Module URL slugs for build-time route validation only. Slugs are not secret; the module
 * content itself is private and loaded per request with the user's session.
 */
export function getModuleParams(): { slug: string; module: string }[] {
  return seed.flatMap((p) => p.modules.map((m) => ({ slug: p.slug, module: m.slug ?? "" })));
}

/** PRIVATE · Slugs of the principles a module trains (relation table `module_principles`). */
export async function getModulePrincipleSlugs(
  programSlug: string,
  moduleSlug: string,
): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("program_modules")
    .select("slug, programs!inner(slug), module_principles(principles(slug))")
    .eq("slug", moduleSlug)
    .eq("programs.slug", programSlug)
    .maybeSingle();
  if (error || !data) return [];
  const links = (data.module_principles ?? []) as unknown as {
    principles: { slug: string } | null;
  }[];
  return links.map((l) => l.principles?.slug).filter((s): s is string => Boolean(s));
}
