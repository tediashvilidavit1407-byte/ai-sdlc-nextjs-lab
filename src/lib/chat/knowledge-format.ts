import type { Locale } from "@/i18n/config";
import type { PageContent } from "@/lib/pages/schema";
import type { Faq, Session, Trainer } from "@/lib/people/queries";
import type { Principle } from "@/lib/principles/schema";
import type { ProgramTeaser } from "@/lib/programs/schema";
import type { SiteSettings } from "@/lib/site/settings";

/**
 * Everything the bot may know. Built ONLY from public content (the same rows guests see,
 * read with the publishable key). Members-only content (long info, modules, outcomes,
 * audiences) is never loaded, so the bot cannot leak it.
 */
export type ChatKnowledge = {
  locale: Locale;
  site: SiteSettings;
  pages: PageContent[];
  programs: Array<{ teaser: ProgramTeaser; trainers: Trainer[]; sessions: Session[] }>;
  principles: Principle[];
  faqs: Faq[];
  registrationOpen: boolean;
};

const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const line = (label: string, value: string | number | null | undefined) =>
  value === null || value === undefined || clean(String(value)) === ""
    ? null
    : `${label}: ${clean(String(value))}`;

/** Plain-text knowledge block for the system prompt, with site paths the bot may link to. */
export function formatKnowledge(k: ChatKnowledge): string {
  const L = `/${k.locale}`;
  const out: string[] = [];

  out.push("## Site");
  out.push(
    ...[
      line("Name", k.site.brandName),
      line("Tagline", k.site.tagline),
      line("Address", k.site.address),
      line("Public email", k.site.email),
      line("Public phone", k.site.phone),
      `Contact form: ${L}/contact`,
      `Privacy policy: ${L}/privacy`,
      `Sign in: ${L}/login`,
      `New registration: ${k.registrationOpen ? `open at ${L}/register` : "temporarily closed"}`,
    ].filter((x): x is string => x !== null),
  );

  out.push("", "## Pages");
  for (const p of k.pages) {
    const path = p.slug === "home" ? L : `${L}/${p.slug}`;
    out.push(`### ${clean(p.title)} (${path})`);
    if (clean(p.shortInfo)) out.push(clean(p.shortInfo));
    if (clean(p.longInfo)) out.push(clean(p.longInfo));
    for (const i of p.items) {
      out.push(`- ${clean(i.title)}${clean(i.shortInfo) ? `: ${clean(i.shortInfo)}` : ""}`);
    }
  }

  out.push("", "## Programs (public overview; full details are for signed-in members)");
  for (const { teaser: t, trainers, sessions } of k.programs) {
    out.push(`### ${clean(t.title)} [${t.code}] (${L}/programs/${t.slug})`);
    out.push(
      ...[
        line("Lead", t.lead),
        line("Summary", t.shortInfo),
        line("Duration (days)", t.format.durationDays),
        t.format.groupSizeMin || t.format.groupSizeMax
          ? `Group size: ${t.format.groupSizeMin ?? "?"}-${t.format.groupSizeMax ?? "?"}`
          : null,
        line("Course mode", t.format.courseMode),
      ].filter((x): x is string => x !== null),
    );
    for (const tr of trainers) out.push(`- Trainer: ${clean(tr.name)}, ${clean(tr.role)}`);
    for (const s of sessions) {
      out.push(
        `- Upcoming session: ${s.startsOn}${s.endsOn ? ` to ${s.endsOn}` : ""}, ${clean(s.city)}, ${clean(s.venue)} (${s.courseMode}, ${s.status})`,
      );
    }
  }

  out.push("", "## Principles");
  for (const p of k.principles) {
    out.push(`### ${clean(p.title)} (${L}/principles/${p.slug})`);
    if (clean(p.summary)) out.push(clean(p.summary));
    if (clean(p.overview)) out.push(clean(p.overview));
    for (const b of p.behaviours) out.push(`- Behaviour: ${clean(b)}`);
    for (const t of p.training) out.push(`- Training: ${clean(t)}`);
  }

  if (k.faqs.length) {
    out.push("", "## FAQ");
    for (const f of k.faqs) out.push(`Q: ${clean(f.question)}`, `A: ${clean(f.answer)}`);
  }

  return out.join("\n");
}
