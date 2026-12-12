import "server-only";
import type { Locale } from "@/i18n/config";
import { REGISTRATION_OPEN } from "@/lib/auth/registration";
import { getPage } from "@/lib/pages/queries";
import { pageSlugs } from "@/lib/pages/schema";
import { getFaqs, getProgramTrainers, getUpcomingSessions } from "@/lib/people/queries";
import { getPrinciples } from "@/lib/principles/queries";
import { getProgramSlugs, getProgramTeaser } from "@/lib/programs/queries";
import { getSiteSettings } from "@/lib/site/settings";
import { formatKnowledge } from "./knowledge-format";

/**
 * Loads the bot's knowledge for one language from PUBLIC queries only (publishable key,
 * shared cache). Never uses the visitor's session or the service role key.
 */
export async function loadKnowledge(locale: Locale): Promise<string> {
  const [site, pages, slugs, principles, faqs] = await Promise.all([
    getSiteSettings(locale),
    Promise.all(pageSlugs.map((slug) => getPage(locale, slug))),
    getProgramSlugs(),
    getPrinciples(locale),
    getFaqs(locale),
  ]);

  const programs = (
    await Promise.all(
      slugs.map(async (slug) => {
        const teaser = await getProgramTeaser(locale, slug);
        if (!teaser) return null;
        const [trainers, sessions] = await Promise.all([
          getProgramTrainers(locale, slug),
          getUpcomingSessions(locale, slug),
        ]);
        return { teaser, trainers, sessions };
      }),
    )
  ).filter((p) => p !== null);

  return formatKnowledge({
    locale,
    site,
    pages,
    programs,
    principles,
    faqs,
    registrationOpen: REGISTRATION_OPEN,
  });
}
