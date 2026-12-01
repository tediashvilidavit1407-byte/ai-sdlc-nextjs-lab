import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContactForm } from "@/components/contact/contact-form";
import { JsonLd } from "@/components/site/json-ld";
import { PageHero } from "@/components/site/page-hero";
import { hasLocale } from "@/i18n/config";
import { getProgramCards } from "@/lib/programs/queries";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { getDictionary } from "../dictionaries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = await getDictionary(lang);
  return pageMetadata({
    lang,
    path: "/contact",
    title: `${t.contact.title} | ${t.brand.name}`,
    description: t.sectionMeta.contactDescription,
  });
}

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [t, programs] = await Promise.all([getDictionary(lang), getProgramCards(lang)]);
  const crumbs = [{ label: t.nav.home, href: `/${lang}` }, { label: t.nav.contact }];

  return (
    <main id="main" className="flex-1">
      <JsonLd data={breadcrumbJsonLd(crumbs, `/${lang}/contact`)} />
      <PageHero
        crumbs={crumbs}
        eyebrow={<p className="caps font-mono text-xs text-brass">{t.contact.eyebrow}</p>}
        title={t.contact.title}
        lead={t.contact.text}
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
    </main>
  );
}
