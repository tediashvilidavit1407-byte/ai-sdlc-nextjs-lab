import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProgramCard } from "@/components/programs/program-card";
import { JsonLd } from "@/components/site/json-ld";
import { PageHero } from "@/components/site/page-hero";
import { hasLocale } from "@/i18n/config";
import { getPage } from "@/lib/pages/queries";
import { getProgramCovers } from "@/lib/media/queries";
import { getProgramCards } from "@/lib/programs/queries";
import { breadcrumbJsonLd, pageMetadata, SITE_URL } from "@/lib/seo";
import { getDictionary } from "../dictionaries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/programs">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const page = await getPage(lang, "programs");
  return pageMetadata({
    lang,
    path: "/programs",
    title: page.seoTitle,
    description: page.seoDescription,
  });
}

/** Content: `pages` row "programs" + program cards (short_info) from Supabase. */
export default async function ProgramsPage({ params }: PageProps<"/[lang]/programs">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [t, page, programs, covers] = await Promise.all([
    getDictionary(lang),
    getPage(lang, "programs"),
    getProgramCards(lang),
    getProgramCovers(lang),
  ]);
  const crumbs = [{ label: t.nav.home, href: `/${lang}` }, { label: t.programPage.breadcrumb }];

  return (
    <main id="main" className="flex-1">
      <JsonLd
        data={[
          breadcrumbJsonLd(crumbs, `/${lang}/programs`),
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: page.title,
            itemListElement: programs.map((p, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: p.title,
              url: `${SITE_URL}/${lang}/programs/${p.slug}`,
            })),
          },
        ]}
      />
      <PageHero
        crumbs={crumbs}
        eyebrow={<p className="caps font-mono text-xs text-brass">{page.eyebrow}</p>}
        title={page.title}
        lead={page.shortInfo}
      />
      <section className="py-16">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 lg:grid-cols-3">
          {programs.map((program) => (
            <ProgramCard
              key={program.slug}
              cover={covers[program.id]}
              lang={lang}
              program={program}
              cta={t.programPage.viewProgram}
              headingLevel="h2"
            />
          ))}
        </div>
      </section>
    </main>
  );
}
