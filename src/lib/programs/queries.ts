import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import type { Locale } from "@/i18n/config";
import { supabasePublicKey, supabaseUrl } from "@/lib/supabase/env";
import seed from "../../../supabase/seed/programs.json";
import { toProgram, type Program } from "./schema";

export const PROGRAMS_TAG = "programs";

const SELECT = "slug, code, icon, sort_order, program_translations!inner(*)";

/** Cookie-less client: program content is public, so pages stay statically renderable. */
function publicClient() {
  return createClient(supabaseUrl, supabasePublicKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/**
 * Fallback when the database is unreachable or not migrated yet: the same content
 * that `scripts/seed-programs.mjs` loads, so the site keeps working.
 */
function seedPrograms(locale: Locale): Program[] {
  return seed
    .filter((p) => p.published)
    .map((p) =>
      toProgram({
        ...p,
        program_translations: [p.translations[locale] as Record<string, unknown>],
      }),
    )
    .filter((p): p is Program => p !== null)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

function warnFallback(reason: string) {
  console.warn(`[programs] Supabase unavailable (${reason}); serving bundled seed content.`);
}

/** All published programs for a locale, ordered for display. */
export async function getPrograms(locale: Locale): Promise<Program[]> {
  "use cache";
  cacheTag(PROGRAMS_TAG);
  cacheLife("hours");

  const { data, error } = await publicClient()
    .from("programs")
    .select(SELECT)
    .eq("program_translations.locale", locale)
    .order("sort_order");
  if (error || !data?.length) {
    warnFallback(error?.message ?? "no rows");
    return seedPrograms(locale);
  }
  return data.map(toProgram).filter((p): p is Program => p !== null);
}

/** One published program by slug, or null when it does not exist. */
export async function getProgram(locale: Locale, slug: string): Promise<Program | null> {
  "use cache";
  cacheTag(PROGRAMS_TAG, `${PROGRAMS_TAG}:${slug}`);
  cacheLife("hours");

  const { data, error } = await publicClient()
    .from("programs")
    .select(SELECT)
    .eq("slug", slug)
    .eq("program_translations.locale", locale)
    .maybeSingle();
  if (error) {
    warnFallback(error.message);
    return seedPrograms(locale).find((p) => p.slug === slug) ?? null;
  }
  return data ? toProgram(data) : null;
}

/** Slugs of all published programs (for generateStaticParams). */
export async function getProgramSlugs(): Promise<string[]> {
  "use cache";
  cacheTag(PROGRAMS_TAG);
  cacheLife("hours");

  const { data, error } = await publicClient().from("programs").select("slug").order("sort_order");
  if (error || !data?.length) {
    warnFallback(error?.message ?? "no rows");
    return seedPrograms("en").map((p) => p.slug);
  }
  return data.map((row) => row.slug);
}
