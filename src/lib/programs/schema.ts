import { z } from "zod";

export const programIconNames = ["brain", "shield", "compass"] as const;
export type ProgramIcon = (typeof programIconNames)[number];

/**
 * Data model (see specs/003-programs-short-long-info):
 * - `programs`: one row per program; unique `id` and unique `slug`.
 * - `program_translations`: one row per program and language with
 *   `short_info` (card) and `long_info` (detail page) columns.
 */

/** What a program card needs: identity + short info only. */
export const programCardSchema = z.object({
  id: z.string(),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  code: z.string(),
  icon: z.enum(programIconNames).catch("compass"),
  sortOrder: z.number().int(),
  title: z.string().min(1),
  lead: z.string(),
  shortInfo: z.string(),
});

/** A module of a program; `slug` is unique within its program (URL: /programs/[slug]/modules/[module]). */
export const moduleSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  title: z.string().min(1),
  text: z.string(),
});
export type ProgramModule = z.infer<typeof moduleSchema>;

/** Everything the detail page needs: card fields + long info. */
export const programSchema = programCardSchema.extend({
  longInfo: z.string(),
  outcomes: z.array(z.string()),
  modules: z.array(moduleSchema),
  format: z.object({
    duration: z.string(),
    group_size: z.string(),
    delivery: z.string(),
  }),
  audience: z.array(z.string()),
  seoTitle: z.string(),
  seoDescription: z.string(),
});

export type ProgramCard = z.infer<typeof programCardSchema>;
export type Program = z.infer<typeof programSchema>;

type Row = {
  id?: string;
  slug: string;
  code: string;
  icon: string;
  sort_order: number;
  program_translations: Array<Record<string, unknown>>;
};

function base(row: Row, t: Record<string, unknown>) {
  return {
    id: row.id ?? row.slug,
    slug: row.slug,
    code: row.code,
    icon: row.icon,
    sortOrder: row.sort_order,
    title: t.title,
    lead: t.lead,
    // `?? t.summary` keeps pages working until the rename migration has run.
    shortInfo: t.short_info ?? t.summary,
  };
}

/** Maps a list row (programs + short translation columns) to a validated card. */
export function toProgramCard(row: Row): ProgramCard | null {
  const t = row.program_translations[0];
  if (!t) return null;
  const parsed = programCardSchema.safeParse(base(row, t));
  return parsed.success ? parsed.data : null;
}

/** Maps a detail row (programs + all translation columns) to a validated program. */
export function toProgram(row: Row): Program | null {
  const t = row.program_translations[0];
  if (!t) return null;
  const parsed = programSchema.safeParse({
    ...base(row, t),
    longInfo: t.long_info ?? t.overview,
    outcomes: t.outcomes,
    modules: Array.isArray(t.modules)
      ? t.modules.map((m: Record<string, unknown>, i: number) => ({
          slug: `module-${i + 1}`,
          ...m,
        }))
      : t.modules,
    format: t.format,
    audience: t.audience,
    seoTitle: t.seo_title,
    seoDescription: t.seo_description,
  });
  return parsed.success ? parsed.data : null;
}
