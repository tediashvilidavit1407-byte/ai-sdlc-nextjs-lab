import { z } from "zod";
import type { Locale } from "@/i18n/config";

export const programIconNames = ["brain", "shield", "compass"] as const;
export type ProgramIcon = (typeof programIconNames)[number];
export const courseModes = ["onsite", "online", "blended"] as const;
export type CourseMode = (typeof courseModes)[number];

/**
 * Data model (specs/003 + specs/005):
 * - `programs`: one row per program; unique id + slug; structured format columns.
 * - `program_translations`: short_info (card) / long_info (detail) per language.
 * - `program_modules`, `program_outcomes`, `program_audiences`: one row each, with translations.
 */

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

/** What a program card needs: identity + short info only. */
export const programCardSchema = z.object({
  id: z.string(),
  slug,
  code: z.string(),
  icon: z.enum(programIconNames).catch("compass"),
  sortOrder: z.number().int(),
  title: z.string().min(1),
  lead: z.string(),
  shortInfo: z.string(),
});

/** A module of a program; `slug` is unique within its program (URL: /programs/[slug]/modules/[module]). */
export const moduleSchema = z.object({
  id: z.string(),
  slug,
  sortOrder: z.number().int(),
  title: z.string().min(1),
  shortInfo: z.string(),
  longInfo: z.string(),
});
export type ProgramModule = z.infer<typeof moduleSchema>;

/** Everything the detail page needs: card fields + long info + rows. */
export const programSchema = programCardSchema.extend({
  longInfo: z.string(),
  outcomes: z.array(z.string()),
  audience: z.array(z.string()),
  modules: z.array(moduleSchema),
  format: z.object({
    durationDays: z.number().int().positive().nullable(),
    groupSizeMin: z.number().int().positive().nullable(),
    groupSizeMax: z.number().int().positive().nullable(),
    courseMode: z.enum(courseModes).catch("onsite"),
    delivery: z.string(),
  }),
  seoTitle: z.string(),
  seoDescription: z.string(),
});

export type ProgramCard = z.infer<typeof programCardSchema>;
export type Program = z.infer<typeof programSchema>;

type Tr = Record<string, unknown>;
type Child = { id?: string; slug?: string; sort_order: number; [k: string]: unknown };

/** Shape returned by Supabase for a program (nested selects, translations filtered to one locale). */
export type ProgramRow = {
  id?: string;
  slug: string;
  code: string;
  icon: string;
  sort_order: number;
  duration_days?: number | null;
  group_size_min?: number | null;
  group_size_max?: number | null;
  course_mode?: string;
  program_translations: Tr[];
  program_private_translations?: Tr[];
  program_modules?: (Child & { program_module_translations: Tr[] })[];
  program_outcomes?: (Child & { program_outcome_translations: Tr[] })[];
  program_audiences?: (Child & { program_audience_translations: Tr[] })[];
};

function cardFields(row: ProgramRow, t: Tr) {
  return {
    id: row.id ?? row.slug,
    slug: row.slug,
    code: row.code,
    icon: row.icon,
    sortOrder: row.sort_order,
    title: t.title,
    lead: t.lead,
    shortInfo: t.short_info,
  };
}

const bySort = <T extends { sort_order: number }>(a: T, b: T) => a.sort_order - b.sort_order;

/** Maps a list row (programs + short translation columns) to a validated card. */
export function toProgramCard(row: ProgramRow): ProgramCard | null {
  const t = row.program_translations[0];
  if (!t) return null;
  const parsed = programCardSchema.safeParse(cardFields(row, t));
  return parsed.success ? parsed.data : null;
}

/** Maps a detail row (program + translations + child rows) to a validated program. */
export function toProgram(row: ProgramRow): Program | null {
  const t = row.program_translations[0];
  if (!t) return null;
  const texts = (rows: (Child & Record<string, unknown>)[] | undefined, key: string) =>
    [...(rows ?? [])]
      .sort(bySort)
      .map((r) => (r[key] as Tr[] | undefined)?.[0]?.text)
      .filter((v): v is string => typeof v === "string");

  const parsed = programSchema.safeParse({
    ...cardFields(row, t),
    longInfo: row.program_private_translations?.[0]?.long_info ?? t.long_info,
    outcomes: texts(row.program_outcomes, "program_outcome_translations"),
    audience: texts(row.program_audiences, "program_audience_translations"),
    modules: [...(row.program_modules ?? [])]
      .sort(bySort)
      .map((m) => {
        const mt = m.program_module_translations[0];
        return mt
          ? {
              id: m.id ?? m.slug,
              slug: m.slug,
              sortOrder: m.sort_order,
              title: mt.title,
              shortInfo: mt.short_info ?? "",
              longInfo: mt.long_info ?? "",
            }
          : null;
      })
      .filter((m) => m !== null),
    format: {
      durationDays: row.duration_days ?? null,
      groupSizeMin: row.group_size_min ?? null,
      groupSizeMax: row.group_size_max ?? null,
      courseMode: row.course_mode ?? "onsite",
      delivery: row.program_private_translations?.[0]?.delivery_info ?? t.delivery_info ?? "",
    },
    seoTitle: t.seo_title,
    seoDescription: t.seo_description,
  });
  return parsed.success ? parsed.data : null;
}

/** Seed file shape (supabase/seed/programs.json): translations keyed by locale. */
type SeedChild = { slug?: string; sort_order: number; translations: Record<string, Tr> };
export type ProgramSeed = Omit<
  ProgramRow,
  "program_translations" | "program_modules" | "program_outcomes" | "program_audiences"
> & {
  published: boolean;
  translations: Record<string, Tr>;
  modules: SeedChild[];
  outcomes: SeedChild[];
  audiences: SeedChild[];
};

/** Converts a seed entry into the same shape Supabase returns for one locale. */
export function seedToRow(p: ProgramSeed, locale: Locale): ProgramRow {
  return {
    ...p,
    program_translations: [p.translations[locale]],
    program_modules: p.modules.map((m) => ({
      ...m,
      program_module_translations: [m.translations[locale]],
    })),
    program_outcomes: p.outcomes.map((o) => ({
      ...o,
      program_outcome_translations: [o.translations[locale]],
    })),
    program_audiences: p.audiences.map((a) => ({
      ...a,
      program_audience_translations: [a.translations[locale]],
    })),
  };
}

/** Public teaser of a program (what guests may see): card fields + SEO + format columns. */
export const programTeaserSchema = programCardSchema.extend({
  seoTitle: z.string(),
  seoDescription: z.string(),
  format: programSchema.shape.format.omit({ delivery: true }),
});
export type ProgramTeaser = z.infer<typeof programTeaserSchema>;

export function toProgramTeaser(row: ProgramRow): ProgramTeaser | null {
  const t = row.program_translations[0];
  if (!t) return null;
  const parsed = programTeaserSchema.safeParse({
    ...cardFields(row, t),
    seoTitle: t.seo_title,
    seoDescription: t.seo_description,
    format: {
      durationDays: row.duration_days ?? null,
      groupSizeMin: row.group_size_min ?? null,
      groupSizeMax: row.group_size_max ?? null,
      courseMode: row.course_mode ?? "onsite",
    },
  });
  return parsed.success ? parsed.data : null;
}
