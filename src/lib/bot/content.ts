import "server-only";
import type { Locale } from "@/i18n/config";
import { getFaqs, getTrainers } from "@/lib/people/queries";
import { getPrinciples } from "@/lib/principles/queries";
import { getProgramCards } from "@/lib/programs/queries";
import type { BotContent } from "./answer";

/**
 * Published, public content for the bot. Uses the existing cached queries (anon key, RLS shows
 * published rows only). Members-only program fields are never selected here.
 */
export async function loadBotContent(locale: Locale): Promise<BotContent> {
  const [programs, trainers, principles, faqs] = await Promise.all([
    getProgramCards(locale),
    getTrainers(locale),
    getPrinciples(locale),
    getFaqs(locale),
  ]);
  return {
    programs: programs.map((p) => ({ slug: p.slug, title: p.title, shortInfo: p.shortInfo })),
    trainers: trainers.map((t) => ({
      slug: t.slug,
      name: t.name,
      role: t.role,
      shortInfo: t.shortInfo,
      programSlugs: t.programSlugs,
    })),
    principles: principles.map((p) => ({ slug: p.slug, title: p.title })),
    faqs: faqs.map((f) => ({ slug: f.slug, question: f.question, answer: f.answer })),
  };
}
