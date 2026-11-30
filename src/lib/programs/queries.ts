import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import type { Locale } from "@/i18n/config";
import { supabasePublicKey, supabaseUrl } from "@/lib/supabase/env";
import { toProgram, type Program } from "./schema";

export const PROGRAMS_TAG = "programs";

const SELECT = "slug, code, icon, sort_order, program_translations!inner(*)";

/** Cookie-less client: program content is public, so pages stay statically renderable. */
function publicClient() {
  return createClient(supabaseUrl, supabasePublicKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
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
  if (error) throw new Error(`Failed to load programs: ${error.message}`);

  return (data ?? []).map(toProgram).filter((p): p is Program => p !== null);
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
  if (error) throw new Error(`Failed to load program "${slug}": ${error.message}`);

  return data ? toProgram(data) : null;
}

/** Slugs of all published programs (for generateStaticParams). */
export async function getProgramSlugs(): Promise<string[]> {
  "use cache";
  cacheTag(PROGRAMS_TAG);
  cacheLife("hours");

  const { data, error } = await publicClient().from("programs").select("slug").order("sort_order");
  if (error) throw new Error(`Failed to load program slugs: ${error.message}`);
  return (data ?? []).map((row) => row.slug);
}
