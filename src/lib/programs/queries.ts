import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/config";
import { publicClient } from "@/lib/supabase/public";
import seed from "../../../supabase/seed/programs.json";
import { toProgram, toProgramCard, type Program, type ProgramCard } from "./schema";

export const PROGRAMS_TAG = "programs";

/** Cards ask only for the short information (no long texts are transferred). */
const CARD_SELECT =
  "id, slug, code, icon, sort_order, program_translations!inner(title, lead, short_info)";
/** The detail page asks for everything, including the long information. */
const DETAIL_SELECT = "id, slug, code, icon, sort_order, program_translations!inner(*)";

/**
 * Fallback when the database is unreachable or not migrated yet: the same content
 * that `scripts/seed-content.mjs` loads, so the site keeps working.
 */
function seedRows(locale: Locale) {
  return seed
    .filter((p) => p.published)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((p) => ({
      ...p,
      program_translations: [p.translations[locale] as Record<string, unknown>],
    }));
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

/** One program with its long info, looked up by its unique slug; null if it does not exist. */
export async function getProgramBySlug(locale: Locale, slug: string): Promise<Program | null> {
  "use cache";
  cacheTag(PROGRAMS_TAG, `${PROGRAMS_TAG}:${slug}`);
  cacheLife("hours");

  const { data, error } = await publicClient()
    .from("programs")
    .select(DETAIL_SELECT)
    .eq("slug", slug)
    .eq("program_translations.locale", locale)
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

/** All (program slug, module slug) pairs, for generateStaticParams of module pages. */
export async function getModuleParams(): Promise<{ slug: string; module: string }[]> {
  "use cache";
  cacheTag(PROGRAMS_TAG);
  cacheLife("hours");

  const slugs = await getProgramSlugs();
  const programs = await Promise.all(slugs.map((slug) => getProgramBySlug("en", slug)));
  return programs.flatMap((p) =>
    p ? p.modules.map((m) => ({ slug: p.slug, module: m.slug })) : [],
  );
}
