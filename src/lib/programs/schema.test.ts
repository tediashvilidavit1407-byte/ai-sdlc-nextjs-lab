import { describe, expect, it } from "vitest";
import seedJson from "../../../supabase/seed/programs.json";
import { seedToRow, toProgram, toProgramCard, type ProgramSeed } from "./schema";

const seed = seedJson as unknown as ProgramSeed[];
const locales = ["ka", "en", "ru"] as const;

describe("program schema (normalized rows: modules, outcomes, audiences)", () => {
  it("maps every seeded program and locale to a valid card and detail", () => {
    for (const p of seed) {
      for (const locale of locales) {
        const row = seedToRow(p, locale);
        const card = toProgramCard(row);
        const detail = toProgram(row);
        expect(card, `${p.slug}/${locale} card`).not.toBeNull();
        expect(detail, `${p.slug}/${locale} detail`).not.toBeNull();
        expect(detail!.longInfo.length).toBeGreaterThan(card!.shortInfo.length);
        expect(detail!.modules).toHaveLength(5);
        expect(detail!.outcomes.length).toBeGreaterThan(0);
        expect(detail!.audience.length).toBeGreaterThan(0);
      }
    }
  });

  it("orders child rows by sort_order, not by array position", () => {
    const p = seed[0];
    const shuffled = {
      ...p,
      modules: [...p.modules].reverse(),
      outcomes: [...p.outcomes].reverse(),
    };
    const program = toProgram(seedToRow(shuffled, "en"))!;
    expect(program.modules.map((m) => m.sortOrder)).toEqual([1, 2, 3, 4, 5]);
    expect(program.outcomes[0]).toBe(p.outcomes[0].translations.en.text);
  });

  it("has unique module slugs per program and the same rows in every language", () => {
    for (const p of seed) {
      expect(new Set(p.modules.map((m) => m.slug)).size, p.slug).toBe(p.modules.length);
      for (const m of p.modules)
        expect(Object.keys(m.translations).sort()).toEqual(["en", "ka", "ru"]);
    }
  });

  it("treats empty format columns as 'by arrangement' (null)", () => {
    const program = toProgram(seedToRow(seed[2], "ka"))!;
    expect(program.format).toMatchObject({
      durationDays: null,
      groupSizeMin: null,
      courseMode: "onsite",
    });
    expect(program.format.delivery.length).toBeGreaterThan(0);
  });

  it("builds a card from the short columns only", () => {
    const t = seed[0].translations.en;
    const card = toProgramCard({
      id: "1",
      slug: seed[0].slug,
      code: seed[0].code,
      icon: seed[0].icon,
      sort_order: seed[0].sort_order,
      program_translations: [{ title: t.title, lead: t.lead, short_info: t.short_info }],
    });
    expect(card).toMatchObject({ id: "1", slug: "military-psychology" });
    expect(card).not.toHaveProperty("longInfo");
  });
});
