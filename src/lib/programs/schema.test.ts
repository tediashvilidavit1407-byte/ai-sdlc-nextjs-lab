import { describe, expect, it } from "vitest";
import seed from "../../../supabase/seed/programs.json";
import { toProgram } from "./schema";

function row(slug: string, locale: string) {
  const p = seed.find((s) => s.slug === slug)!;
  const t = p.translations[locale as keyof typeof p.translations];
  return { ...p, program_translations: [t as Record<string, unknown>] };
}

describe("program schema", () => {
  it("maps every seeded program and locale to a valid Program", () => {
    for (const p of seed) {
      for (const locale of ["ka", "en", "ru"]) {
        const program = toProgram(row(p.slug, locale));
        expect(program, `${p.slug}/${locale}`).not.toBeNull();
        expect(program!.modules.length).toBeGreaterThan(0);
      }
    }
  });

  it("has unique slugs and the same number of modules in every language", () => {
    expect(new Set(seed.map((p) => p.slug)).size).toBe(seed.length);
    for (const p of seed) {
      const counts = Object.values(p.translations).map((t) => t.modules.length);
      expect(new Set(counts).size, p.slug).toBe(1);
    }
  });

  it("returns null when the translation is missing", () => {
    expect(toProgram({ ...row("mission-command", "en"), program_translations: [] })).toBeNull();
  });
});
