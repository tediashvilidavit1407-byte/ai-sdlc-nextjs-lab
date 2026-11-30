import { describe, expect, it } from "vitest";
import seed from "../../../supabase/seed/principles.json";
import { toPrinciple } from "./schema";

describe("principle schema", () => {
  it("maps all seven principles in every locale", () => {
    expect(seed).toHaveLength(7);
    for (const p of seed) {
      for (const locale of ["ka", "en", "ru"] as const) {
        const principle = toPrinciple({ ...p, principle_translations: [p.translations[locale]] });
        expect(principle, `${p.slug}/${locale}`).not.toBeNull();
      }
    }
  });

  it("keeps lists the same length across languages", () => {
    for (const p of seed) {
      const t = Object.values(p.translations);
      expect(new Set(t.map((x) => x.behaviours.length)).size, p.slug).toBe(1);
      expect(new Set(t.map((x) => x.training.length)).size, p.slug).toBe(1);
    }
  });

  it("has unique slugs and sort orders", () => {
    expect(new Set(seed.map((p) => p.slug)).size).toBe(seed.length);
    expect(new Set(seed.map((p) => p.sort_order)).size).toBe(seed.length);
  });
});
