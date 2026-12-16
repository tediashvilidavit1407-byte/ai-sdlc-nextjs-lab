import { describe, expect, it } from "vitest";
import { CONTACT_CATEGORIES, CONTACT_LANGS } from "./classify";
import { replyDraft, replySubject } from "./reply-templates";

describe("reply drafts", () => {
  for (const category of CONTACT_CATEGORIES) {
    for (const lang of CONTACT_LANGS) {
      it(`${category} / ${lang}: non-empty, greets by name, no leftovers`, () => {
        const text = replyDraft({ category, lang, name: "Nino Beridze" });
        expect(text.length).toBeGreaterThan(80);
        expect(text).toContain("Nino Beridze");
        expect(text).not.toMatch(/undefined|null|\{|\}|\[object/);
        // Nothing about prices or dates is promised.
        expect(text).not.toMatch(/\d/);
      });
    }
  }

  it("names the program when one is given", () => {
    for (const lang of CONTACT_LANGS) {
      for (const category of ["program_inquiry", "registration"] as const) {
        expect(
          replyDraft({ category, lang, name: "A B", programTitle: "Mission Command" }),
        ).toContain("Mission Command");
      }
    }
  });

  it("signs off with the brand name in the reader's language", () => {
    expect(replyDraft({ category: "other", lang: "en", name: "A B" })).toContain(
      "Military Psychology Training team",
    );
    expect(replyDraft({ category: "other", lang: "ka", name: "A B" })).toContain(
      "სამხედრო ფსიქოლოგიური ტრენინგები",
    );
    expect(replyDraft({ category: "other", lang: "ru", name: "A B" })).toContain(
      "Военно-психологические тренинги",
    );
  });

  it("has a subject line per language", () => {
    for (const lang of CONTACT_LANGS) expect(replySubject(lang).length).toBeGreaterThan(5);
  });
});
