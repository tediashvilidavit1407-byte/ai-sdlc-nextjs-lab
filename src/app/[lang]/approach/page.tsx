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
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { getDictionary } from "../dictionaries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/approach">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = await getDictionary(lang);
  return pageMetadata({
    lang,
    path: "/approach",
    title: `${t.approach.title} | ${t.brand.name}`,
    description: t.sectionMeta.approachDescription,
  });
}

export default async function ApproachPage({ params }: PageProps<"/[lang]/approach">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);
  const crumbs = [{ label: t.nav.home, href: `/${lang}` }, { label: t.nav.approach }];

  return (
    <main id="main" className="flex-1">
      <JsonLd data={breadcrumbJsonLd(crumbs, `/${lang}/approach`)} />
      <PageHero
        crumbs={crumbs}
        eyebrow={<p className="caps font-mono text-xs text-brass">{t.approach.eyebrow}</p>}
        title={t.approach.title}
        lead={t.sectionMeta.approachDescription}
      />
      <section className="py-20">
        <div className="mx-auto max-w-6xl px-5">
          <ApproachSteps steps={t.approach.steps} />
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
