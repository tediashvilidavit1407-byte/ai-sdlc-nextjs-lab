import { z } from "zod";

export const pageSlugs = [
  "home",
  "programs",
  "principles",
  "approach",
  "formats",
  "contact",
] as const;
export type PageSlug = (typeof pageSlugs)[number];

export const pageItemSchema = z.object({
  key: z.string(),
  kind: z.string(),
  icon: z.string().nullable(),
  sortOrder: z.number().int(),
  title: z.string(),
  shortInfo: z.string(),
});

/** A static page: same model as programs (short_info / long_info) plus its item rows. */
export const pageSchema = z.object({
  slug: z.string(),
  eyebrow: z.string(),
  title: z.string().min(1),
  shortInfo: z.string(),
  longInfo: z.string(),
  seoTitle: z.string(),
  seoDescription: z.string(),
  items: z.array(pageItemSchema),
});

export type PageItem = z.infer<typeof pageItemSchema>;
export type PageContent = z.infer<typeof pageSchema>;

type ItemRow = {
  key: string;
  kind: string;
  icon: string | null;
  sort_order: number;
  page_item_translations: Array<Record<string, unknown>>;
};

export function toPage(row: {
  slug: string;
  page_translations: Array<Record<string, unknown>>;
  page_items?: ItemRow[] | null;
}): PageContent | null {
  const t = row.page_translations[0];
  if (!t) return null;
  const items = (row.page_items ?? [])
    .map((i) => {
      const it = i.page_item_translations[0];
      return it
        ? {
            key: i.key,
            kind: i.kind,
            icon: i.icon ?? null,
            sortOrder: i.sort_order,
            title: it.title,
            shortInfo: it.short_info ?? "",
          }
        : null;
    })
    .filter((i) => i !== null)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const parsed = pageSchema.safeParse({
    slug: row.slug,
    eyebrow: t.eyebrow ?? "",
    title: t.title,
    shortInfo: t.short_info ?? "",
    longInfo: t.long_info ?? "",
    seoTitle: t.seo_title || t.title,
    seoDescription: t.seo_description || t.short_info || "",
    items,
  });
  return parsed.success ? parsed.data : null;
}

/** Items of one kind, e.g. `itemsOf(page, "step")`. */
export function itemsOf(page: PageContent, kind: string): PageItem[] {
  return page.items.filter((i) => i.kind === kind);
}
