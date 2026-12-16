import { describe, expect, it } from "vitest";
import en from "@/app/[lang]/dictionaries/en";
import { buildAnswer, buildGuardedAnswer, findFaq, type BotContent } from "./answer";

const content: BotContent = {
  programs: [
    {
      slug: "military-psychology",
      title: "Military Psychology",
      shortInfo: "Resilience for teams.",
    },
    { slug: "mission-command", title: "Mission Command", shortInfo: "Decide at the right level." },
  ],
  trainers: [
    {
      slug: "t1",
      name: "A. Trainer",
      role: "Lead trainer",
      shortInfo: "20 years of service.",
      programSlugs: ["mission-command"],
    },
  ],
  principles: [{ slug: "mutual-trust", title: "Mutual trust" }],
  faqs: [
    { slug: "f1", question: "Do you offer online courses?", answer: "Yes, blended and online." },
  ],
};
const ctx = { locale: "en" as const, content, t: en.bot, registrationOpen: false };
const ask = (intent: Parameters<typeof buildAnswer>[0]["intent"], extra = {}) =>
  buildAnswer({ intent, score: 1, ...extra }, ctx);

describe("buildAnswer", () => {
  it("lists programs with locale-prefixed links", () => {
    const a = ask("programs");
    expect(a.route).toBe("rule");
    expect(a.text).toContain("Military Psychology");
    expect(a.links.map((l) => l.href)).toEqual([
      "/en/programs/military-psychology",
      "/en/programs/mission-command",
      "/en/programs",
    ]);
    expect(a.quickReplies.map((q) => q.id)).toEqual([
      "programs",
      "trainer",
      "principles",
      "faq",
      "contact",
      "registration",
    ]);
  });

  it("answers a program with short info and the members note, and only links the detail page", () => {
    const a = ask("program", { slug: "mission-command" });
    expect(a.text).toContain("Decide at the right level.");
    expect(a.text).toContain(en.bot.membersNote);
    expect(a.links).toEqual([{ href: "/en/programs/mission-command", label: "Mission Command" }]);
  });

  it("never quotes members-only content (the content type has no such fields)", () => {
    const withExtras = {
      ...content,
      programs: [
        {
          ...content.programs[1],
          longInfo: "SECRET LONG INFO",
          modules: ["SECRET MODULE"],
          outcomes: ["SECRET OUTCOME"],
        },
      ],
    } as unknown as BotContent;
    const a = buildAnswer(
      { intent: "program", slug: "mission-command", score: 1 },
      { ...ctx, content: withExtras },
    );
    expect(JSON.stringify(a)).not.toMatch(/SECRET/);
  });

  it("answers the trainer with name, role and info, linking the program", () => {
    const a = ask("trainer");
    expect(a.text).toContain("A. Trainer — Lead trainer");
    expect(a.text).toContain("20 years of service.");
    expect(a.links[0].href).toBe("/en/programs/mission-command");
  });

  it("hands off when there are no trainers", () => {
    const a = buildAnswer(
      { intent: "trainer", score: 1 },
      { ...ctx, content: { ...content, trainers: [] } },
    );
    expect(a.route).toBe("handoff");
  });

  it("answers principles and one principle", () => {
    expect(ask("principles").links[0].href).toBe("/en/principles");
    const p = ask("principle", { slug: "mutual-trust" });
    expect(p.links[0].href).toBe("/en/principles/mutual-trust");
  });

  it("matches a FAQ by word overlap and otherwise hands off", () => {
    const hit = ask("faq", { query: "are there online courses" });
    expect(hit.route).toBe("rule");
    expect(hit.text).toContain("Yes, blended and online.");
    expect(ask("faq", { query: "weather" }).route).toBe("handoff");
    expect(ask("unknown", { query: "do you offer online courses" }).intent).toBe("faq");
  });

  it("hands off for an empty FAQ list", () => {
    const a = buildAnswer(
      { intent: "faq", score: 1, query: "do you offer online courses" },
      { ...ctx, content: { ...content, faqs: [] } },
    );
    expect(a.route).toBe("handoff");
    expect(a.text).toBe(en.bot.handoff);
  });

  it("requires two shared words of three or more letters for a FAQ match", () => {
    expect(findFaq("online", content.faqs)).toBeNull();
    expect(findFaq("online courses?", content.faqs)?.slug).toBe("f1");
  });

  it("says registration is closed while the flag is off, and links the form when open", () => {
    expect(ask("registration").text).toBe(en.bot.registrationClosed);
    expect(ask("registration").links.map((l) => l.href)).not.toContain("/en/register");
    const open = buildAnswer(
      { intent: "registration", score: 1 },
      { ...ctx, registrationOpen: true },
    );
    expect(open.links[0].href).toBe("/en/register");
  });

  it("hands off for pricing, schedule and unknown", () => {
    for (const intent of ["pricing", "schedule", "unknown"] as const) {
      const a = ask(intent);
      expect(a.route).toBe("handoff");
      expect(a.links.some((l) => l.href === "/en/contact")).toBe(true);
    }
  });

  it("uses the locale prefix for contact and privacy", () => {
    const ru = buildAnswer({ intent: "privacy", score: 1 }, { ...ctx, locale: "ru" });
    expect(ru.links[0].href).toBe("/ru/privacy");
    expect(
      buildAnswer({ intent: "contact", score: 1 }, { ...ctx, locale: "ka" }).links[0].href,
    ).toBe("/ka/contact");
  });
});

describe("buildGuardedAnswer", () => {
  it("is a neutral hand-off to the contact form with intent injection", () => {
    const a = buildGuardedAnswer({ locale: "en", t: en.bot });
    expect(a).toMatchObject({ route: "handoff", intent: "injection", text: en.bot.guarded });
    expect(a.links).toEqual([{ href: "/en/contact", label: en.bot.linkContact }]);
    expect(a.quickReplies).toHaveLength(6);
  });
});
