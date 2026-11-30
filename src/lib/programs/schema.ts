import { z } from "zod";

export const programIconNames = ["brain", "shield", "compass"] as const;

/** One row of `programs` joined with its translation for one locale. */
export const programSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  code: z.string(),
  icon: z.enum(programIconNames).catch("compass"),
  sortOrder: z.number().int(),
  title: z.string().min(1),
  lead: z.string(),
  summary: z.string(),
  overview: z.string(),
  outcomes: z.array(z.string()),
  modules: z.array(z.object({ title: z.string(), text: z.string() })),
  format: z.object({
    duration: z.string(),
    group_size: z.string(),
    delivery: z.string(),
  }),
  audience: z.array(z.string()),
  seoTitle: z.string(),
  seoDescription: z.string(),
});

export type Program = z.infer<typeof programSchema>;
export type ProgramIcon = (typeof programIconNames)[number];

/** Maps a Supabase row (programs + one program_translations row) to a validated Program. */
export function toProgram(row: {
  slug: string;
  code: string;
  icon: string;
  sort_order: number;
  program_translations: Array<Record<string, unknown>>;
}): Program | null {
  const t = row.program_translations[0];
  if (!t) return null;
  const parsed = programSchema.safeParse({
    slug: row.slug,
    code: row.code,
    icon: row.icon,
    sortOrder: row.sort_order,
    title: t.title,
    lead: t.lead,
    summary: t.summary,
    overview: t.overview,
    outcomes: t.outcomes,
    modules: t.modules,
    format: t.format,
    audience: t.audience,
    seoTitle: t.seo_title,
    seoDescription: t.seo_description,
  });
  return parsed.success ? parsed.data : null;
}
