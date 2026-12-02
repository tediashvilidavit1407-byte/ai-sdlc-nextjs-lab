import type { Locale } from "@/i18n/config";
import type { Program } from "./schema";

type FormatTexts = {
  byArrangement: string;
  days: Record<string, string>;
  participants: string;
  participantsUpTo: string;
  modes: Record<string, string>;
};

const fill = (template: string, values: Record<string, number | string>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));

/** "3 days" / "3 дня" / "3 დღე" using the language's plural rules; null = by arrangement. */
export function formatDuration(lang: Locale, days: number | null, t: FormatTexts): string {
  if (days == null) return t.byArrangement;
  const form = new Intl.PluralRules(lang).select(days);
  return fill(t.days[form] ?? t.days.other, { n: days });
}

export function formatGroupSize(min: number | null, max: number | null, t: FormatTexts): string {
  if (min != null && max != null) return fill(t.participants, { min, max });
  if (max != null) return fill(t.participantsUpTo, { max });
  return t.byArrangement;
}

/** Display rows for the program "Format" box. */
export function formatRows(lang: Locale, format: Program["format"], t: FormatTexts) {
  return {
    duration: formatDuration(lang, format.durationDays, t),
    groupSize: formatGroupSize(format.groupSizeMin, format.groupSizeMax, t),
    mode: t.modes[format.courseMode] ?? format.courseMode,
    delivery: format.delivery,
  };
}
