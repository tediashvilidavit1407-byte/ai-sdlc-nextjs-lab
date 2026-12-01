import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/config";
import { publicClient } from "@/lib/supabase/public";
import seed from "../../../supabase/seed/pages.json";
import { toPage, type PageContent, type PageSlug } from "./schema";

export const PAGES_TAG = "pages";

const SELECT =
  "slug, page_translations!inner(*), page_items(key, kind, icon, sort_order, page_item_translations(title, short_info, locale))";

function seedPage(locale: Locale, slug: PageSlug): PageContent {
  const p = seed.find((s) => s.slug === slug);
  if (!p) throw new Error(`Seed content for page "${slug}" is missing`);
  const page = toPage({
    slug: p.slug,
    page_translations: [p.translations[locale] as Record<string, unknown>],
    page_items: p.items.map((i) => ({
      ...i,
      page_item_translations: [i.translations[locale] as Record<string, unknown>],
    })),
  });
  if (!page) throw new Error(`Seed content for page "${slug}" is invalid`);
  return page;
}

/**
 * Content of one static page (short_info / long_info + items) for a locale.
 * Falls back to the bundled seed if the database is unavailable, so pages never break.
 */
export async function getPage(locale: Locale, slug: PageSlug): Promise<PageContent> {
  "use cache";
  cacheTag(PAGES_TAG, `${PAGES_TAG}:${slug}`);
  cacheLife("hours");

  const { data, error } = await publicClient()
    .from("pages")
    .select(SELECT)
    .eq("slug", slug)
    .eq("page_translations.locale", locale)
    .eq("page_items.page_item_translations.locale", locale)
    .maybeSingle();

  const page = data ? toPage(data) : null;
  if (error || !page) {
    console.warn(
      `[pages] ${slug}: ${error?.message ?? "not found in database"}; serving bundled seed content.`,
    );
    return seedPage(locale, slug);
  }
  return page;
}
