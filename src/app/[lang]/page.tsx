import type { Metadata } from "next";
import Image from "next/image";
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
import { PhotoGallery } from "@/components/sections/photo-gallery";
import { PrinciplesGrid } from "@/components/sections/principles-grid";
import { JsonLd } from "@/components/site/json-ld";
import { hasLocale, type Locale } from "@/i18n/config";
import { getMedia, getProgramCovers } from "@/lib/media/queries";
import { getPage } from "@/lib/pages/queries";
import { itemsOf, type PageContent } from "@/lib/pages/schema";
import { getPrinciples } from "@/lib/principles/queries";
import { getProgramCards } from "@/lib/programs/queries";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { getSiteSettings } from "@/lib/site/settings";
import { getDictionary } from "./dictionaries";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const home = await getPage(lang, "home");
  return pageMetadata({
    lang,
    path: "",
    title: home.seoTitle,
    description: home.seoDescription,
  });
}

/** Landing page: an entry point. Each section is a summary that links to its own indexable page. */
export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  // All section texts come from the `pages` table; cards from `programs` / `principles`.
  const [
    t,
    programs,
    principles,
    home,
    programsPage,
    principlesPage,
    approach,
    formats,
    contact,
    site,
    hero,
    gallery,
    covers,
  ] = await Promise.all([
    getDictionary(lang),
    getProgramCards(lang),
    getPrinciples(lang),
    getPage(lang, "home"),
    getPage(lang, "programs"),
    getPage(lang, "principles"),
    getPage(lang, "approach"),
    getPage(lang, "formats"),
    getPage(lang, "contact"),
    getSiteSettings(lang),
    getMedia(lang, "hero"),
    getMedia(lang, "gallery"),
    getProgramCovers(lang),
  ]);
  const heroPhoto = hero[0];

  return (
    <main id="main" className="flex-1">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "EducationalOrganization",
          name: site.brandName,
          description: home.seoDescription,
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
        {heroPhoto ? (
          <div aria-hidden="true" className="absolute inset-0 -z-30 overflow-hidden">
            <Image
              src={heroPhoto.src}
              alt=""
              fill
              preload
              loading="eager"
              fetchPriority="high"
              sizes="100vw"
              placeholder="blur"
              blurDataURL={heroPhoto.blurDataUrl}
              className="ken-burns object-cover opacity-45"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/30" />
          </div>
        ) : null}
        <div aria-hidden="true" className="bg-grid absolute inset-0 -z-20" />
        <TopoBackground className="drift absolute inset-0 -z-10 h-full w-full text-olive" />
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
            <p className="enter caps inline-flex items-center gap-2 rounded-sm border border-brass/40 bg-brass/10 px-3 py-1.5 font-mono text-xs text-brass">
              <span aria-hidden="true" className="size-1.5 animate-pulse rounded-full bg-brass" />
              {home.eyebrow}
            </p>
            <h1 className="enter-lcp mt-6 font-heading text-3xl leading-[1.1] font-semibold text-balance break-words sm:text-5xl lg:text-6xl">
              {home.title}
            </h1>
            <p
              className="enter mt-6 max-w-2xl text-lg leading-relaxed text-pretty text-muted-foreground"
              style={{ "--i": 2 } as React.CSSProperties}
            >
              {home.shortInfo}
            </p>
            <div
              className="enter mt-10 flex flex-wrap gap-3"
              style={{ "--i": 3 } as React.CSSProperties}
            >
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
          <div className="enter relative" style={{ "--i": 4 } as React.CSSProperties}>
            <Corners />
            <div className="rounded-sm border border-border bg-card/70 p-6 backdrop-blur-sm sm:p-8">
              <div className="flex items-center justify-between border-b border-border pb-4 font-mono text-xs text-muted-foreground">
                <span className="caps">{t.hero.briefingLabel}</span>
                {site.coordinates ? <span aria-hidden="true">{site.coordinates}</span> : null}
              </div>
              <ol className="mt-2 divide-y divide-border">
                {programs.map((program) => (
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
                        <p className="mt-1 text-sm text-muted-foreground">{program.lead}</p>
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
        eyebrow={programsPage.eyebrow}
        title={programsPage.title}
        subtitle={programsPage.shortInfo}
        more={{ href: `/${lang}/programs`, label: t.programPage.allTitle }}
      >
        <div className="grid gap-6 lg:grid-cols-3">
          {programs.map((program) => (
            <ProgramCard
              key={program.slug}
              lang={lang}
              program={program}
              cta={t.programPage.viewProgram}
              cover={covers[program.id]}
            />
          ))}
        </div>
      </Section>

      {/* Principles */}
      <Section
        tone="ink"
        eyebrow={principlesPage.eyebrow}
        title={principlesPage.title}
        subtitle={principlesPage.shortInfo}
        more={{ href: `/${lang}/principles`, label: t.principlesPage.allTitle }}
      >
        <PrinciplesGrid lang={lang} principles={principles} readMore={t.principlesPage.readMore} />
      </Section>

      {/* Approach */}
      <Section
        eyebrow={approach.eyebrow}
        title={approach.title}
        more={{ href: `/${lang}/approach`, label: t.sectionMeta.learnMore }}
      >
        <ApproachSteps steps={itemsOf(approach, "step")} />
      </Section>

      {/* Photos (shown once an admin publishes gallery photos) */}
      {gallery.length > 0 ? (
        <section className="relative isolate overflow-hidden border-t border-border py-24">
          <div className="mx-auto max-w-6xl px-5">
            <SectionHeading eyebrow={t.gallery.eyebrow} title={t.gallery.title} />
            <div className="mt-14">
              <PhotoGallery items={gallery.slice(0, 9)} />
            </div>
          </div>
        </section>
      ) : null}

      {/* Formats and audience */}
      <Section
        tone="card"
        eyebrow={formats.eyebrow}
        title={formats.title}
        more={{ href: `/${lang}/formats`, label: t.sectionMeta.learnMore }}
      >
        <div className="grid gap-14 lg:grid-cols-[1.4fr_1fr]">
          <FormatsGrid items={itemsOf(formats, "format")} />
          <AudienceCard title={t.formats.audienceTitle} audience={itemsOf(formats, "audience")} />
        </div>
      </Section>

      {/* Contact call to action */}
      <ContactCta lang={lang} t={t} page={contact} />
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
        <TopoBackground className="drift absolute inset-0 -z-10 h-full w-full text-olive/70" />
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
        <div className="reveal mt-14">{children}</div>
      </div>
    </section>
  );
}

function ContactCta({
  lang,
  t,
  page,
}: {
  lang: Locale;
  t: Awaited<ReturnType<typeof getDictionary>>;
  page: PageContent;
}) {
  return (
    <section className="relative isolate overflow-hidden py-24">
      <div aria-hidden="true" className="bg-grid absolute inset-0 -z-10" />
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-5 md:flex-row md:items-center md:justify-between">
        <SectionHeading eyebrow={page.eyebrow} title={page.title} subtitle={page.shortInfo} />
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
