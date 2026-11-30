import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/site/json-ld";
import { PageHero } from "@/components/site/page-hero";
import { PrinciplesGrid } from "@/components/sections/principles-grid";
import { hasLocale } from "@/i18n/config";
import { getPrinciples } from "@/lib/principles/queries";
import { breadcrumbJsonLd, pageMetadata, SITE_URL } from "@/lib/seo";
import { getDictionary } from "../dictionaries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/principles">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = await getDictionary(lang);
  return pageMetadata({
    lang,
    path: "/principles",
    title: `${t.principlesPage.allTitle} | ${t.brand.name}`,
    description: t.principles.subtitle,
  });
}

export default async function PrinciplesPage({ params }: PageProps<"/[lang]/principles">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [t, principles] = await Promise.all([getDictionary(lang), getPrinciples(lang)]);
  const crumbs = [{ label: t.nav.home, href: `/${lang}` }, { label: t.principlesPage.breadcrumb }];

  return (
    <main id="main" className="flex-1">
      <JsonLd
        data={[
          breadcrumbJsonLd(crumbs, `/${lang}/principles`),
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: t.principlesPage.allTitle,
            itemListElement: principles.map((p, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: p.title,
              url: `${SITE_URL}/${lang}/principles/${p.slug}`,
            })),
          },
        ]}
      />
      <PageHero
        crumbs={crumbs}
        eyebrow={<p className="caps font-mono text-xs text-brass">{t.principles.eyebrow}</p>}
        title={t.principlesPage.allTitle}
        lead={t.principles.subtitle}
      />
      <section className="py-16">
        <div className="mx-auto max-w-6xl px-5">
          <PrinciplesGrid
            lang={lang}
            principles={principles}
            readMore={t.principlesPage.readMore}
          />
        </div>
      </section>
    </main>
  );
}
