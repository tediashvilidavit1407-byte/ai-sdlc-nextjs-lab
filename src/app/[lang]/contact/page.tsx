import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContactForm } from "@/components/contact/contact-form";
import { FaqBlock } from "@/components/sections/people-blocks";
import { getFaqs } from "@/lib/people/queries";
import { JsonLd } from "@/components/site/json-ld";
import { PageHero } from "@/components/site/page-hero";
import { hasLocale } from "@/i18n/config";
import { getPage } from "@/lib/pages/queries";
import { getProgramCards } from "@/lib/programs/queries";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { getDictionary } from "../dictionaries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const page = await getPage(lang, "contact");
  return pageMetadata({
    lang,
    path: "/contact",
    title: page.seoTitle,
    description: page.seoDescription,
  });
}

/** Content: `pages` row "contact" (Supabase); form labels stay in the UI dictionary. */
export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [t, page, programs, faqs] = await Promise.all([
    getDictionary(lang),
    getPage(lang, "contact"),
    getProgramCards(lang),
    getFaqs(lang),
  ]);
  const crumbs = [{ label: t.nav.home, href: `/${lang}` }, { label: t.nav.contact }];

  return (
    <main id="main" className="flex-1">
      <JsonLd data={breadcrumbJsonLd(crumbs, `/${lang}/contact`)} />
      <PageHero
        crumbs={crumbs}
        eyebrow={<p className="caps font-mono text-xs text-brass">{page.eyebrow}</p>}
        title={page.title}
        lead={page.shortInfo}
      />
      <section className="py-16">
        <div className="mx-auto max-w-2xl px-5">
          <ContactForm
            lang={lang}
            t={t.contact}
            programs={programs.map((p) => ({ slug: p.slug, title: p.title }))}
          />
        </div>
      </section>
      <FaqBlock title={t.blocks.faq} faqs={faqs} />
    </main>
  );
}
