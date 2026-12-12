import { describe, expect, it } from "vitest";
import { formatKnowledge, type ChatKnowledge } from "./knowledge-format";

const knowledge = {
  locale: "en",
  site: {
    brandName: "Brand",
    tagline: "Tagline",
    address: null,
    email: "info@example.com",
    phone: null,
    coordinates: null,
    socials: {},
  },
  pages: [
    {
      slug: "contact",
      title: "Contact",
      shortInfo: "Write to us.",
      longInfo: "",
      items: [{ kind: "step", title: "Step one", shortInfo: "Fill the form" }],
    },
  ],
  programs: [
    {
      teaser: {
        slug: "pfa-basic",
        code: "PFA-1",
        title: "First aid",
        lead: "Lead text",
        shortInfo: "Public summary",
        format: { durationDays: 3, groupSizeMin: 8, groupSizeMax: 16, courseMode: "in person" },
        // A members-only field that must never reach the bot, even if it slips into the object.
        modules: ["MEMBERS_ONLY_MODULE"],
      },
      trainers: [{ name: "Nino", role: "Trainer" }],
      sessions: [
        {
          startsOn: "2027-01-10",
          endsOn: null,
          city: "Tbilisi",
          venue: "Hall",
          courseMode: "in person",
          status: "open",
        },
      ],
    },
  ],
  principles: [
    {
      slug: "calm",
      title: "Calm",
      summary: "Stay calm",
      overview: "",
      behaviours: ["Breathe"],
      training: [],
    },
  ],
  faqs: [{ slug: "f", category: "c", question: "Is it free?", answer: "Ask us." }],
  registrationOpen: false,
} as unknown as ChatKnowledge;

describe("formatKnowledge", () => {
  const text = formatKnowledge(knowledge);

  it("lists public facts with site paths", () => {
    expect(text).toContain("Contact form: /en/contact");
    expect(text).toContain("### First aid [PFA-1] (/en/programs/pfa-basic)");
    expect(text).toContain("Group size: 8-16");
    expect(text).toContain("Upcoming session: 2027-01-10, Tbilisi, Hall");
    expect(text).toContain("### Calm (/en/principles/calm)");
    expect(text).toContain("Q: Is it free?");
    expect(text).toContain("New registration: temporarily closed");
  });

  it("never includes fields it does not read (members-only content)", () => {
    expect(text).not.toContain("MEMBERS_ONLY_MODULE");
    expect(text).not.toContain("null");
  });
});
