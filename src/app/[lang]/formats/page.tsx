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
import { getPage } from "@/lib/pages/queries";
import { itemsOf } from "@/lib/pages/schema";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { getDictionary } from "../dictionaries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/formats">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const page = await getPage(lang, "formats");
  return pageMetadata({
    lang,
    path: "/formats",
    title: page.seoTitle,
    description: page.seoDescription,
  });
}

/** Content: `pages` row "formats" + its "format" and "audience" items (Supabase). */
export default async function FormatsPage({ params }: PageProps<"/[lang]/formats">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [t, page] = await Promise.all([getDictionary(lang), getPage(lang, "formats")]);
  const crumbs = [{ label: t.nav.home, href: `/${lang}` }, { label: t.nav.formats }];

  return (
    <main id="main" className="flex-1">
      <JsonLd data={breadcrumbJsonLd(crumbs, `/${lang}/formats`)} />
      <PageHero
        crumbs={crumbs}
        eyebrow={<p className="caps font-mono text-xs text-brass">{page.eyebrow}</p>}
        title={page.title}
        lead={page.shortInfo}
      />
      <section className="py-20">
        <div className="mx-auto grid max-w-6xl gap-14 px-5 lg:grid-cols-[1.4fr_1fr]">
          <FormatsGrid items={itemsOf(page, "format")} />
          <AudienceCard title={t.formats.audienceTitle} audience={itemsOf(page, "audience")} />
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
