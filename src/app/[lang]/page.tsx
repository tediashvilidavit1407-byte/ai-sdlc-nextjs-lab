import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { SectionHeading } from "@/components/landing/section-heading";
import { TopoBackground } from "@/components/landing/topo-background";
import { ProgramCard } from "@/components/programs/program-card";
import { ApproachSteps } from "@/components/sections/approach-steps";
import { Corners } from "@/components/sections/corners";
import { AudienceCard, FormatsGrid } from "@/components/sections/formats-grid";
import { PrinciplesGrid } from "@/components/sections/principles-grid";
import { JsonLd } from "@/components/site/json-ld";
import { hasLocale, type Locale } from "@/i18n/config";
import { getPrinciples } from "@/lib/principles/queries";
import { getProgramCards } from "@/lib/programs/queries";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { getDictionary } from "./dictionaries";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = await getDictionary(lang);
  return pageMetadata({ lang, path: "", title: t.meta.title, description: t.meta.description });
}

/** Landing page: an entry point. Each section is a summary that links to its own indexable page. */
export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [t, programs, principles] = await Promise.all([
    getDictionary(lang),
    getProgramCards(lang),
    getPrinciples(lang),
  ]);

  return (
    <main id="main" className="flex-1">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "EducationalOrganization",
          name: t.brand.name,
          description: t.meta.description,
          url: `${SITE_URL}/${lang}`,
          inLanguage: lang,
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: t.programPage.allTitle,
            itemListElement: programs.map((p) => ({
              "@type": "Course",
              name: p.title,
              url: `${SITE_URL}/${lang}/programs/${p.slug}`,
            })),
          },
        }}
      />

      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        <div aria-hidden="true" className="bg-grid absolute inset-0 -z-20" />
        <TopoBackground className="absolute inset-0 -z-10 h-full w-full text-olive" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,oklch(0.8_0.105_82/0.14),transparent_55%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-b from-transparent to-background"
        />

        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pt-20 pb-24 lg:grid-cols-[1.15fr_0.85fr] lg:pt-28 lg:pb-32">
          <div>
            <p className="caps inline-flex items-center gap-2 rounded-sm border border-brass/40 bg-brass/10 px-3 py-1.5 font-mono text-xs text-brass">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-brass" />
              {t.hero.eyebrow}
            </p>
            <h1 className="mt-6 font-heading text-3xl leading-[1.1] font-semibold text-balance break-words sm:text-5xl lg:text-6xl">
              {t.hero.title}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-pretty text-muted-foreground">
              {t.hero.subtitle}
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link
                href={`/${lang}/contact`}
                className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-md px-5 text-base")}
              >
                {t.hero.primary}
                <ArrowRight data-icon="inline-end" />
              </Link>
              <Link
                href={`/${lang}/programs`}
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-11 rounded-md px-5 text-base",
                )}
              >
                {t.hero.secondary}
              </Link>
            </div>
          </div>

          {/* Briefing card: each pillar links to its program */}
          <div className="relative">
            <Corners />
            <div className="rounded-sm border border-border bg-card/70 p-6 backdrop-blur-sm sm:p-8">
              <div className="flex items-center justify-between border-b border-border pb-4 font-mono text-xs text-muted-foreground">
                <span className="caps">{t.hero.briefingLabel}</span>
                <span aria-hidden="true">41°43′N 44°47′E</span>
              </div>
              <ol className="mt-2 divide-y divide-border">
                {programs.map((program, i) => (
                  <li key={program.slug}>
                    <Link
                      href={`/${lang}/programs/${program.slug}`}
                      className="group flex gap-5 py-5"
                    >
                      <span className="font-mono text-sm text-brass">{program.code}</span>
                      <div className="flex-1">
                        <p className="font-heading text-lg font-semibold group-hover:text-brass">
                          {program.title}
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {t.hero.pillars[i]?.text ?? program.lead}
                        </p>
                      </div>
                      <ArrowRight
                        className="mt-1.5 size-4 shrink-0 text-brass opacity-0 transition-opacity group-hover:opacity-100"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Programs */}
      <Section
        eyebrow={t.programs.eyebrow}
        title={t.programs.title}
        subtitle={t.programs.subtitle}
        more={{ href: `/${lang}/programs`, label: t.programPage.allTitle }}
      >
        <div className="grid gap-6 lg:grid-cols-3">
          {programs.map((program) => (
            <ProgramCard
              key={program.slug}
              lang={lang}
              program={program}
              cta={t.programPage.viewProgram}
            />
          ))}
        </div>
      </Section>

      {/* Principles */}
      <Section
        tone="ink"
        eyebrow={t.principles.eyebrow}
        title={t.principles.title}
        subtitle={t.principles.subtitle}
        more={{ href: `/${lang}/principles`, label: t.principlesPage.allTitle }}
      >
        <PrinciplesGrid lang={lang} principles={principles} readMore={t.principlesPage.readMore} />
      </Section>

      {/* Approach */}
      <Section
        eyebrow={t.approach.eyebrow}
        title={t.approach.title}
        more={{ href: `/${lang}/approach`, label: t.sectionMeta.learnMore }}
      >
        <ApproachSteps steps={t.approach.steps} />
      </Section>

      {/* Formats and audience */}
      <Section
        tone="card"
        eyebrow={t.formats.eyebrow}
        title={t.formats.title}
        more={{ href: `/${lang}/formats`, label: t.sectionMeta.learnMore }}
      >
        <div className="grid gap-14 lg:grid-cols-[1.4fr_1fr]">
          <FormatsGrid items={t.formats.items} />
          <AudienceCard title={t.formats.audienceTitle} audience={t.formats.audience} />
        </div>
      </Section>

      {/* Contact call to action */}
      <ContactCta lang={lang} t={t} />
    </main>
  );
}

function Section({
  eyebrow,
  title,
  subtitle,
  more,
  tone,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  more: { href: string; label: string };
  tone?: "ink" | "card";
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "relative isolate overflow-hidden py-24",
        tone === "ink" && "border-y border-border bg-ink",
        tone === "card" && "border-t border-border bg-card/40",
      )}
    >
      {tone === "ink" ? (
        <TopoBackground className="absolute inset-0 -z-10 h-full w-full text-olive/70" />
      ) : null}
      <div className="mx-auto max-w-6xl px-5">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading eyebrow={eyebrow} title={title} subtitle={subtitle} />
          <Link
            href={more.href}
            className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-brass hover:underline"
          >
            {more.label}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-14">{children}</div>
      </div>
    </section>
  );
}

function ContactCta({ lang, t }: { lang: Locale; t: Awaited<ReturnType<typeof getDictionary>> }) {
  return (
    <section className="relative isolate overflow-hidden py-24">
      <div aria-hidden="true" className="bg-grid absolute inset-0 -z-10" />
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-5 md:flex-row md:items-center md:justify-between">
        <SectionHeading
          eyebrow={t.contact.eyebrow}
          title={t.contact.title}
          subtitle={t.contact.text}
        />
        <Link
          href={`/${lang}/contact`}
          className={cn(buttonVariants({ size: "lg" }), "h-11 shrink-0 rounded-md px-5 text-base")}
        >
          {t.nav.cta}
          <ArrowRight data-icon="inline-end" />
        </Link>
      </div>
    </section>
  );
}
