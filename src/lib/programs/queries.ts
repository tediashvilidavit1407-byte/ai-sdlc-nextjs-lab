import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/config";
import { publicClient } from "@/lib/supabase/public";
import seedJson from "../../../supabase/seed/programs.json";
import {
  seedToRow,
  toProgram,
  toProgramCard,
  type Program,
  type ProgramCard,
  type ProgramSeed,
} from "./schema";

export const PROGRAMS_TAG = "programs";
const seed = seedJson as unknown as ProgramSeed[];

/** Cards ask only for the short information (no long texts are transferred). */
const CARD_SELECT =
  "id, slug, code, icon, sort_order, program_translations!inner(title, lead, short_info)";

/** The detail page asks for the long information and all child rows. */
const DETAIL_SELECT = `id, slug, code, icon, sort_order, duration_days, group_size_min, group_size_max, course_mode,
  program_translations!inner(*),
  program_modules(id, slug, sort_order, program_module_translations(title, short_info, long_info, locale)),
  program_outcomes(sort_order, program_outcome_translations(text, locale)),
  program_audiences(sort_order, program_audience_translations(text, locale))`;

/** Fallback when the database is unreachable: the same content the seed script loads. */
function seedRows(locale: Locale) {
  return seed
    .filter((p) => p.published)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((p) => seedToRow(p, locale));
}

function warnFallback(reason: string) {
  console.warn(`[programs] Supabase unavailable (${reason}); serving bundled seed content.`);
}

/** Program cards (short info) for a locale, ordered for display. */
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

/** One program with long info, modules, outcomes and audience, by its unique slug. */
export async function getProgramBySlug(locale: Locale, slug: string): Promise<Program | null> {
  "use cache";
  cacheTag(PROGRAMS_TAG, `${PROGRAMS_TAG}:${slug}`);
  cacheLife("hours");

  const { data, error } = await publicClient()
    .from("programs")
    .select(DETAIL_SELECT)
    .eq("slug", slug)
    .eq("program_translations.locale", locale)
    .eq("program_modules.program_module_translations.locale", locale)
    .eq("program_outcomes.program_outcome_translations.locale", locale)
    .eq("program_audiences.program_audience_translations.locale", locale)
    .maybeSingle();
  if (error) {
    warnFallback(error.message);
    const row = seedRows(locale).find((p) => p.slug === slug);
    return row ? toProgram(row) : null;
  }
  return data ? toProgram(data) : null;
}

/** Slugs of all published programs (for generateStaticParams and the sitemap). */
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

/** All (program slug, module slug) pairs, for generateStaticParams and the sitemap. */
export async function getModuleParams(): Promise<{ slug: string; module: string }[]> {
  "use cache";
  cacheTag(PROGRAMS_TAG);
  cacheLife("hours");

  const { data, error } = await publicClient()
    .from("program_modules")
    .select("slug, sort_order, programs!inner(slug, sort_order)")
    .order("sort_order");
  if (error || !data?.length) {
    warnFallback(error?.message ?? "no module rows");
    return seed.flatMap((p) => p.modules.map((m) => ({ slug: p.slug, module: m.slug ?? "" })));
  }
  return data.map((row) => ({
    slug: (row.programs as unknown as { slug: string }).slug,
    module: row.slug,
  }));
}

/** Slugs of the principles a module trains (relation table `module_principles`). */
export async function getModulePrincipleSlugs(
  programSlug: string,
  moduleSlug: string,
): Promise<string[]> {
  "use cache";
  cacheTag(PROGRAMS_TAG, "principles");
  cacheLife("hours");

  const { data, error } = await publicClient()
    .from("program_modules")
    .select("slug, programs!inner(slug), module_principles(principles(slug))")
    .eq("slug", moduleSlug)
    .eq("programs.slug", programSlug)
    .maybeSingle();
  if (error) {
    warnFallback(error.message);
    const mod = seed
      .find((p) => p.slug === programSlug)
      ?.modules.find((m) => m.slug === moduleSlug);
    return (mod as { principles?: string[] } | undefined)?.principles ?? [];
  }
  const links = (data?.module_principles ?? []) as unknown as {
    principles: { slug: string } | null;
  }[];
  return links.map((l) => l.principles?.slug).filter((s): s is string => Boolean(s));
}
