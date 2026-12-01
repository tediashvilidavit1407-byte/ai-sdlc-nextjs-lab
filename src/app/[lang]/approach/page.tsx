import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { ApproachSteps } from "@/components/sections/approach-steps";
import { JsonLd } from "@/components/site/json-ld";
import { PageHero } from "@/components/site/page-hero";
import { hasLocale } from "@/i18n/config";
import { getPage } from "@/lib/pages/queries";
import { itemsOf } from "@/lib/pages/schema";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { getDictionary } from "../dictionaries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/approach">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const page = await getPage(lang, "approach");
  return pageMetadata({
    lang,
    path: "/approach",
    title: page.seoTitle,
    description: page.seoDescription,
  });
}

/** Content: `pages` row "approach" + its "step" items (Supabase). */
export default async function ApproachPage({ params }: PageProps<"/[lang]/approach">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [t, page] = await Promise.all([getDictionary(lang), getPage(lang, "approach")]);
  const crumbs = [{ label: t.nav.home, href: `/${lang}` }, { label: t.nav.approach }];

  return (
    <main id="main" className="flex-1">
      <JsonLd data={breadcrumbJsonLd(crumbs, `/${lang}/approach`)} />
      <PageHero
        crumbs={crumbs}
        eyebrow={<p className="caps font-mono text-xs text-brass">{page.eyebrow}</p>}
        title={page.title}
        lead={page.shortInfo}
      />
      <section className="py-20">
        <div className="mx-auto max-w-6xl px-5">
          {page.longInfo ? (
            <p className="mb-14 max-w-3xl text-lg leading-relaxed">{page.longInfo}</p>
          ) : null}
          <ApproachSteps steps={itemsOf(page, "step")} />
          <div className="mt-16 flex flex-wrap gap-3">
            <Link
              href={`/${lang}/programs`}
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-11 rounded-md px-5",
              )}
            >
              {t.hero.secondary}
            </Link>
            <Link
              href={`/${lang}/contact`}
              className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-md px-5")}
            >
              {t.nav.cta}
              <ArrowRight data-icon="inline-end" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
