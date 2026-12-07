import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/site/page-hero";
import { PRIVACY_UPDATED, privacyPolicy } from "@/content/privacy";
import { hasLocale } from "@/i18n/config";
import { pageMetadata } from "@/lib/seo";
import { getDictionary } from "../dictionaries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/privacy">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const p = privacyPolicy[lang];
  return pageMetadata({ lang, path: "/privacy", title: p.title, description: p.lead });
}

/** Privacy policy (audit LEG-001). Text lives in code: `src/content/privacy.ts`. */
export default async function PrivacyPage({ params }: PageProps<"/[lang]/privacy">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);
  const p = privacyPolicy[lang];
  const updated = new Intl.DateTimeFormat(lang, { dateStyle: "long" }).format(
    new Date(`${PRIVACY_UPDATED}T00:00:00Z`),
  );

  return (
    <main id="main" className="flex-1">
      <PageHero
        crumbs={[{ label: t.nav.home, href: `/${lang}` }, { label: p.title }]}
        title={p.title}
        lead={p.lead}
      />
      <section className="py-16">
        <div className="mx-auto max-w-3xl space-y-10 px-5 leading-relaxed">
          <p className="caps font-mono text-xs text-muted-foreground">
            {p.updatedLabel}: <time dateTime={PRIVACY_UPDATED}>{updated}</time>
          </p>
          {p.sections.map((s) => (
            <section key={s.heading} className="space-y-3">
              <h2 className="font-heading text-xl font-semibold">{s.heading}</h2>
              {s.paragraphs?.map((text) => (
                <p key={text}>{text}</p>
              ))}
              {s.items ? (
                <ul className="list-disc space-y-2 pl-5">
                  {s.items.map((text) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </div>
      </section>
    </main>
  );
}
