import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/config";
import { publicClient } from "@/lib/supabase/public";
import seed from "../../../supabase/seed/principles.json";
import { toPrinciple, type Principle } from "./schema";

export const PRINCIPLES_TAG = "principles";

const SELECT = "slug, sort_order, principle_translations!inner(*)";

/** Bundled fallback (same content the seed script loads) if the database is unavailable. */
function seedPrinciples(locale: Locale): Principle[] {
  return seed
    .filter((p) => p.published)
    .map((p) =>
      toPrinciple({
        ...p,
        principle_translations: [p.translations[locale] as Record<string, unknown>],
      }),
    )
    .filter((p): p is Principle => p !== null)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

function warnFallback(reason: string) {
  console.warn(`[principles] Supabase unavailable (${reason}); serving bundled seed content.`);
}

export async function getPrinciples(locale: Locale): Promise<Principle[]> {
  "use cache";
  cacheTag(PRINCIPLES_TAG);
  cacheLife("hours");

  const { data, error } = await publicClient()
    .from("principles")
    .select(SELECT)
    .eq("principle_translations.locale", locale)
    .order("sort_order");
  if (error || !data?.length) {
    warnFallback(error?.message ?? "no rows");
    return seedPrinciples(locale);
  }
  return data.map(toPrinciple).filter((p): p is Principle => p !== null);
}

export async function getPrinciple(locale: Locale, slug: string): Promise<Principle | null> {
  "use cache";
  cacheTag(PRINCIPLES_TAG, `${PRINCIPLES_TAG}:${slug}`);
  cacheLife("hours");

  const { data, error } = await publicClient()
    .from("principles")
    .select(SELECT)
    .eq("slug", slug)
    .eq("principle_translations.locale", locale)
    .maybeSingle();
  if (error) {
    warnFallback(error.message);
    return seedPrinciples(locale).find((p) => p.slug === slug) ?? null;
  }
  return data ? toPrinciple(data) : null;
}

export async function getPrincipleSlugs(): Promise<string[]> {
  "use cache";
  cacheTag(PRINCIPLES_TAG);
  cacheLife("hours");

  const { data, error } = await publicClient()
    .from("principles")
    .select("slug")
    .order("sort_order");
  if (error || !data?.length) {
    warnFallback(error?.message ?? "no rows");
    return seedPrinciples("en").map((p) => p.slug);
  }
  return data.map((row) => row.slug);
}

/** Slugs of programs in which a principle is trained (relation table `principle_programs`). */
export async function getPrincipleProgramSlugs(slug: string): Promise<string[]> {
  "use cache";
  cacheTag(PRINCIPLES_TAG, `${PRINCIPLES_TAG}:${slug}`, "programs");
  cacheLife("hours");

  const { data, error } = await publicClient()
    .from("principles")
    .select("slug, principle_programs(programs(slug))")
    .eq("slug", slug)
    .maybeSingle();
  if (error) {
    warnFallback(error.message);
    return (
      (seed.find((p) => p.slug === slug) as { programs?: string[] } | undefined)?.programs ?? []
    );
  }
  const links = (data?.principle_programs ?? []) as unknown as {
    programs: { slug: string } | null;
  }[];
  return links.map((l) => l.programs?.slug).filter((s): s is string => Boolean(s));
}
