import { z } from "zod";

/** One row of `principles` joined with its translation for one locale. */
export const principleSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  sortOrder: z.number().int(),
  title: z.string().min(1),
  summary: z.string(),
  overview: z.string(),
  behaviours: z.array(z.string()),
  training: z.array(z.string()),
  seoTitle: z.string(),
  seoDescription: z.string(),
});

export type Principle = z.infer<typeof principleSchema>;

export function toPrinciple(row: {
  slug: string;
  sort_order: number;
  principle_translations: Array<Record<string, unknown>>;
}): Principle | null {
  const t = row.principle_translations[0];
  if (!t) return null;
  const parsed = principleSchema.safeParse({
    slug: row.slug,
    sortOrder: row.sort_order,
    title: t.title,
    summary: t.summary,
    overview: t.overview,
    behaviours: t.behaviours,
    training: t.training,
    seoTitle: t.seo_title,
    seoDescription: t.seo_description,
  });
  return parsed.success ? parsed.data : null;
}
