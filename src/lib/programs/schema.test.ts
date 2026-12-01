import { describe, expect, it } from "vitest";
import seed from "../../../supabase/seed/programs.json";
import { toProgram, toProgramCard } from "./schema";

function row(slug: string, locale: string) {
  const p = seed.find((s) => s.slug === slug)!;
  const t = p.translations[locale as keyof typeof p.translations];
  return { ...p, program_translations: [t as Record<string, unknown>] };
}

describe("program schema (short_info / long_info model)", () => {
  it("maps every seeded program and locale to a valid card and detail", () => {
    for (const p of seed) {
      for (const locale of ["ka", "en", "ru"]) {
        const card = toProgramCard(row(p.slug, locale));
        const detail = toProgram(row(p.slug, locale));
        expect(card, `${p.slug}/${locale} card`).not.toBeNull();
        expect(detail, `${p.slug}/${locale} detail`).not.toBeNull();
        expect(card!.shortInfo.length).toBeGreaterThan(0);
        expect(detail!.longInfo.length).toBeGreaterThan(card!.shortInfo.length);
      }
    }
  });

  it("builds a card from the short columns only (what the list query selects)", () => {
    const t = seed[0].translations.en;
    const card = toProgramCard({
      id: "1",
      slug: seed[0].slug,
      code: seed[0].code,
      icon: seed[0].icon,
      sort_order: seed[0].sort_order,
      program_translations: [{ title: t.title, lead: t.lead, short_info: t.short_info }],
    });
    expect(card).toMatchObject({ id: "1", slug: "military-psychology", shortInfo: t.short_info });
    expect(card).not.toHaveProperty("longInfo");
  });

  it("has unique slugs and the same number of modules in every language", () => {
    expect(new Set(seed.map((p) => p.slug)).size).toBe(seed.length);
    for (const p of seed) {
      const counts = Object.values(p.translations).map((t) => t.modules.length);
      expect(new Set(counts).size, p.slug).toBe(1);
    }
  });

  it("still reads rows with the old column names (before the rename migration)", () => {
    const { short_info, long_info, ...rest } = seed[2].translations.en;
    const legacy = {
      ...seed[2],
      program_translations: [{ ...rest, summary: short_info, overview: long_info }],
    };
    const program = toProgram(legacy);
    expect(program?.shortInfo).toBe(short_info);
    expect(program?.longInfo).toBe(long_info);
  });

  it("returns null when the translation is missing", () => {
    expect(toProgram({ ...row("mission-command", "en"), program_translations: [] })).toBeNull();
  });
});
