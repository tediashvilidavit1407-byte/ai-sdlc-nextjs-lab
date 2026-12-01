import { describe, expect, it } from "vitest";
import seed from "../../../supabase/seed/pages.json";
import { itemsOf, pageSlugs, toPage } from "./schema";

function row(slug: string, locale: "ka" | "en" | "ru") {
  const p = seed.find((s) => s.slug === slug)!;
  return {
    slug: p.slug,
    page_translations: [p.translations[locale]],
    page_items: p.items.map((i) => ({ ...i, page_item_translations: [i.translations[locale]] })),
  };
}

describe("pages schema", () => {
  it("has seed content for every page slug in every language", () => {
    for (const slug of pageSlugs) {
      for (const locale of ["ka", "en", "ru"] as const) {
        const page = toPage(row(slug, locale));
        expect(page, `${slug}/${locale}`).not.toBeNull();
        expect(page!.title.length).toBeGreaterThan(0);
      }
    }
  });

  it("keeps items ordered and grouped by kind", () => {
    const formats = toPage(row("formats", "ka"))!;
    expect(itemsOf(formats, "format")).toHaveLength(4);
    expect(itemsOf(formats, "audience")).toHaveLength(5);
    const steps = itemsOf(toPage(row("approach", "en"))!, "step");
    expect(steps.map((s) => s.key)).toEqual(["assess", "train", "exercise", "review"]);
  });

  it("has the same item keys in every language", () => {
    for (const p of seed) {
      for (const i of p.items) {
        expect(Object.keys(i.translations).sort(), `${p.slug}/${i.key}`).toEqual([
          "en",
          "ka",
          "ru",
        ]);
      }
    }
  });
});
