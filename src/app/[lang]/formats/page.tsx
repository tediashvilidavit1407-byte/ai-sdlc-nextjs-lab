import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { AudienceCard, FormatsGrid } from "@/components/sections/formats-grid";
import { JsonLd } from "@/components/site/json-ld";
import { PageHero } from "@/components/site/page-hero";
import { hasLocale } from "@/i18n/config";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { getDictionary } from "../dictionaries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/formats">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = await getDictionary(lang);
  return pageMetadata({
    lang,
    path: "/formats",
    title: `${t.formats.title} | ${t.brand.name}`,
    description: t.sectionMeta.formatsDescription,
  });
}

export default async function FormatsPage({ params }: PageProps<"/[lang]/formats">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);
  const crumbs = [{ label: t.nav.home, href: `/${lang}` }, { label: t.nav.formats }];

  return (
    <main id="main" className="flex-1">
      <JsonLd data={breadcrumbJsonLd(crumbs, `/${lang}/formats`)} />
      <PageHero
        crumbs={crumbs}
        eyebrow={<p className="caps font-mono text-xs text-brass">{t.formats.eyebrow}</p>}
        title={t.formats.title}
        lead={t.sectionMeta.formatsDescription}
      />
      <section className="py-20">
        <div className="mx-auto grid max-w-6xl gap-14 px-5 lg:grid-cols-[1.4fr_1fr]">
          <FormatsGrid items={t.formats.items} />
          <AudienceCard title={t.formats.audienceTitle} audience={t.formats.audience} />
        </div>
        <div className="mx-auto mt-16 max-w-6xl px-5">
          <Link
            href={`/${lang}/contact`}
            className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-md px-5")}
          >
            {t.nav.cta}
            <ArrowRight data-icon="inline-end" />
          </Link>
        </div>
      </section>
    </main>
  );
}
