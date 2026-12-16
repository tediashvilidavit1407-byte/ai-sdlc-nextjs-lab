import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries/en";
import { QUICK_REPLY_IDS, type IntentId, type QuickReply } from "./intents";
import { tokens } from "./normalize";
import type { RouteResult } from "./router";

/**
 * Public, published content only. There is deliberately no field for modules, long info or
 * outcomes: members-only program content can only be linked, never quoted (spec 009).
 */
export type BotContent = {
  programs: { slug: string; title: string; shortInfo: string }[];
  trainers: {
    slug: string;
    name: string;
    role: string;
    shortInfo: string;
    programSlugs?: string[];
  }[];
  principles: { slug: string; title: string }[];
  faqs: { slug: string; question: string; answer: string }[];
};

export type BotLink = { href: string; label: string };
export type BotAnswer = {
  text: string;
  links: BotLink[];
  quickReplies: QuickReply[];
  route: "rule" | "handoff";
  /** "injection": the input guard flagged the message (spec 010); it is counted, never stored. */
  intent: IntentId | "injection";
};

export type BotMatch = RouteResult & { query?: string };

export type AnswerContext = {
  locale: Locale;
  content: BotContent;
  t: Dictionary["bot"];
  registrationOpen: boolean;
};

const MIN_FAQ_OVERLAP = 2;

function quickReplies(t: Dictionary["bot"]): QuickReply[] {
  return QUICK_REPLY_IDS.map((id) => ({ id, label: t.quick[id] }));
}

function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  // Georgian and Russian are inflected: words sharing their first five letters count as equal.
  return Math.min(a.length, b.length) >= 5 && a.slice(0, 5) === b.slice(0, 5);
}

/** Best FAQ by shared words (length >= 3) with its question; needs at least two shared words. */
export function findFaq(query: string, faqs: BotContent["faqs"]) {
  const asked = tokens(query, 3);
  let best: { faq: BotContent["faqs"][number]; overlap: number } | null = null;
  for (const faq of faqs) {
    const words = tokens(faq.question, 3);
    const overlap = asked.filter((a) => words.some((b) => sameWord(a, b))).length;
    if (overlap >= MIN_FAQ_OVERLAP && (!best || overlap > best.overlap)) {
      best = { faq, overlap };
    }
  }
  return best?.faq ?? null;
}

/**
 * Hand-off answer for a message the input guard flagged. The wording is neutral on purpose: it
 * does not accuse the visitor and does not say which rule matched.
 */
export function buildGuardedAnswer(ctx: Pick<AnswerContext, "locale" | "t">): BotAnswer {
  const { locale, t } = ctx;
  return {
    text: t.guarded,
    links: [{ href: `/${locale}/contact`, label: t.linkContact }],
    quickReplies: quickReplies(t),
    route: "handoff",
    intent: "injection",
  };
}

/** Builds the reply for a routed question from published content and dictionary texts only. */
export function buildAnswer(match: BotMatch, ctx: AnswerContext): BotAnswer {
  const { locale, content, t } = ctx;
  const base = `/${locale}`;
  const reply = (
    intent: IntentId,
    text: string,
    links: BotLink[] = [],
    route: BotAnswer["route"] = "rule",
  ): BotAnswer => ({ text, links, quickReplies: quickReplies(t), route, intent });
  const handoff = (intent: IntentId, text: string, links: BotLink[] = []) =>
    reply(intent, text, links, "handoff");
  const contactLink: BotLink = { href: `${base}/contact`, label: t.linkContact };

  switch (match.intent) {
    case "greeting":
      return reply("greeting", t.greeting);
    case "help":
      return reply("help", t.help);

    case "programs": {
      const list = content.programs.map(
        (p) => `• ${p.title}${p.shortInfo ? `: ${p.shortInfo}` : ""}`,
      );
      return reply("programs", [t.programsIntro, ...list].join("\n\n"), [
        ...content.programs.map((p) => ({ href: `${base}/programs/${p.slug}`, label: p.title })),
        { href: `${base}/programs`, label: t.linkPrograms },
      ]);
    }

    case "program": {
      const program = content.programs.find((p) => p.slug === match.slug);
      if (!program)
        return reply("programs", t.programsIntro, [
          { href: `${base}/programs`, label: t.linkPrograms },
        ]);
      return reply(
        "program",
        [`${t.programIntro} ${program.title}`, program.shortInfo, t.membersNote]
          .filter(Boolean)
          .join("\n\n"),
        [{ href: `${base}/programs/${program.slug}`, label: program.title }],
      );
    }

    case "trainer": {
      const trainers = content.trainers.slice(0, 3);
      if (trainers.length === 0) return handoff("trainer", t.trainerNone, [contactLink]);
      const first = trainers[0];
      const programSlug = first.programSlugs?.find((s) =>
        content.programs.some((p) => p.slug === s),
      );
      const program = content.programs.find((p) => p.slug === programSlug);
      const text = [
        t.trainerIntro,
        ...trainers.map((tr) =>
          [`${tr.name}${tr.role ? ` — ${tr.role}` : ""}`, tr.shortInfo].filter(Boolean).join("\n"),
        ),
      ].join("\n\n");
      return reply(
        "trainer",
        text,
        program
          ? [{ href: `${base}/programs/${program.slug}`, label: program.title }]
          : [{ href: `${base}/programs`, label: t.linkPrograms }],
      );
    }

    case "principles": {
      const list = content.principles.map((p) => `• ${p.title}`);
      return reply("principles", [t.principlesIntro, ...list].join("\n\n"), [
        { href: `${base}/principles`, label: t.linkPrinciples },
      ]);
    }

    case "principle": {
      const principle = content.principles.find((p) => p.slug === match.slug);
      if (!principle) {
        return reply("principles", t.principlesIntro, [
          { href: `${base}/principles`, label: t.linkPrinciples },
        ]);
      }
      return reply("principle", `${t.principleIntro} ${principle.title}`, [
        { href: `${base}/principles/${principle.slug}`, label: principle.title },
        { href: `${base}/principles`, label: t.linkPrinciples },
      ]);
    }

    case "faq":
    case "unknown": {
      const faq = match.query ? findFaq(match.query, content.faqs) : null;
      if (faq)
        return reply("faq", `${t.faqIntro}\n\n${faq.question}\n${faq.answer}`, [contactLink]);
      if (match.intent === "faq" && !match.query && content.faqs.length > 0) {
        const list = content.faqs.slice(0, 6).map((f) => `• ${f.question}`);
        return reply("faq", [t.faqIntro, ...list].join("\n\n"), [contactLink]);
      }
      return handoff(match.intent, match.intent === "faq" ? t.handoff : t.unknown, [contactLink]);
    }

    case "contact":
      return reply("contact", t.contactText, [contactLink]);

    case "registration":
      return ctx.registrationOpen
        ? reply("registration", t.registrationOpen, [
            { href: `${base}/register`, label: t.linkRegister },
          ])
        : reply("registration", t.registrationClosed, [contactLink]);

    case "privacy":
      return reply("privacy", t.privacyText, [{ href: `${base}/privacy`, label: t.linkPrivacy }]);

    case "pricing":
      return handoff("pricing", t.pricingText, [contactLink]);
    case "schedule":
      return handoff("schedule", t.scheduleText, [contactLink]);
  }
}
