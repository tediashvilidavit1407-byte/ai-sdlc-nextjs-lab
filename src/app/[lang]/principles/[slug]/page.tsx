import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, Dumbbell } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { JsonLd } from "@/components/site/json-ld";
import { PageHero } from "@/components/site/page-hero";
import { hasLocale } from "@/i18n/config";
import {
  getPrinciple,
  getPrincipleProgramSlugs,
  getPrinciples,
  getPrincipleSlugs,
} from "@/lib/principles/queries";
import { getSiteSettings } from "@/lib/site/settings";
import { getProgramBySlug } from "@/lib/programs/queries";
import { breadcrumbJsonLd, pageMetadata, SITE_URL } from "@/lib/seo";
import { getDictionary } from "../../dictionaries";

export async function generateStaticParams() {
  const slugs = await getPrincipleSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/principles/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) return {};
  const principle = await getPrinciple(lang, slug);
  if (!principle) return {};
  return pageMetadata({
    lang,
    path: `/principles/${slug}`,
    title: principle.seoTitle,
    description: principle.seoDescription,
    type: "article",
  });
}

export default async function PrinciplePage({ params }: PageProps<"/[lang]/principles/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();

  const [t, principle, all, site, programSlugs] = await Promise.all([
    getDictionary(lang),
    getPrinciple(lang, slug),
    getPrinciples(lang),
    getSiteSettings(lang),
    getPrincipleProgramSlugs(slug),
  ]);
  // Related program comes from the `principle_programs` relation table.
  const program = programSlugs[0] ? await getProgramBySlug(lang, programSlugs[0]) : null;
  if (!principle) notFound();

  const index = all.findIndex((p) => p.slug === principle.slug);
  const others = all.filter((p) => p.slug !== principle.slug);
  const path = `/${lang}/principles/${slug}`;
  const crumbs = [
    { label: t.nav.home, href: `/${lang}` },
    { label: t.principlesPage.breadcrumb, href: `/${lang}/principles` },
    { label: principle.title },
  ];

  return (
    <main id="main" className="flex-1">
      <JsonLd
        data={[
          breadcrumbJsonLd(crumbs, path),
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: principle.seoTitle,
            description: principle.seoDescription,
            inLanguage: lang,
            url: `${SITE_URL}${path}`,
            isPartOf: { "@type": "WebSite", name: site.brandName, url: `${SITE_URL}/${lang}` },
          },
        ]}
      />
      <PageHero
        crumbs={crumbs}
        eyebrow={
          <p className="font-mono text-sm text-brass">
            {t.principlesPage.label} {String(index + 1).padStart(2, "0")} / {all.length}
          </p>
        }
        title={principle.title}
        lead={principle.summary}
      />

      <section className="py-20">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <p className="text-lg leading-relaxed text-pretty">{principle.overview}</p>

            <h2 className="mt-14 font-heading text-2xl font-semibold">
              {t.principlesPage.behaviours}
            </h2>
            <ul className="mt-6 space-y-4">
              {principle.behaviours.map((b) => (
                <li key={b} className="flex gap-3 leading-snug">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brass" aria-hidden="true" />
                  {b}
                </li>
              ))}
            </ul>
          </div>

          <aside className="space-y-6 self-start">
            <div className="rounded-sm border border-brass/30 bg-olive/25 p-6">
              <h2 className="caps font-mono text-xs text-brass">{t.principlesPage.training}</h2>
              <ul className="mt-5 space-y-4">
                {principle.training.map((item) => (
                  <li key={item} className="flex gap-3 text-sm leading-snug">
                    <Dumbbell className="mt-0.5 size-4 shrink-0 text-brass" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            {program ? (
              <div className="rounded-sm border border-border bg-card p-6">
                <p className="caps font-mono text-xs text-muted-foreground">
                  {t.principlesPage.relatedProgram}
                </p>
                <p className="mt-3 font-heading text-lg font-semibold">{program.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{program.lead}</p>
                <Link
                  href={`/${lang}/programs/${program.slug}`}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "mt-5 rounded-md px-4",
                  )}
                >
                  {t.programPage.viewProgram}
                  <ArrowRight data-icon="inline-end" />
                </Link>
              </div>
            ) : null}
          </aside>
        </div>
      </section>

      <section className="border-t border-border bg-card/40 py-16">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="font-heading text-2xl font-semibold">
            {t.principlesPage.otherPrinciples}
          </h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/${lang}/principles/${p.slug}`}
                  className="group flex items-center justify-between gap-3 rounded-sm border border-border bg-card px-5 py-4 transition-colors hover:border-brass/50"
                >
                  <span className="font-medium">{p.title}</span>
                  <ArrowRight
                    className="size-4 shrink-0 text-brass transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
