import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CalendarClock, MonitorSmartphone, Users } from "lucide-react";
import { Suspense } from "react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { TopoBackground } from "@/components/landing/topo-background";
import { ProgramCard } from "@/components/programs/program-card";
import { ProgramIcon } from "@/components/programs/program-icon";
import { JsonLd } from "@/components/site/json-ld";
import { Breadcrumbs } from "@/components/site/page-hero";
import { hasLocale } from "@/i18n/config";
import { breadcrumbJsonLd, pageMetadata, SITE_URL } from "@/lib/seo";
import {
  SessionsBlock,
  TestimonialsBlock,
  TrainersBlock,
} from "@/components/sections/people-blocks";
import { getProgramTrainers, getTestimonials, getUpcomingSessions } from "@/lib/people/queries";
import { formatRows as describeFormat } from "@/lib/programs/format";
import {
  MembersContentSkeleton,
  ProgramMembersContent,
} from "@/components/programs/program-members";
import {
  getModuleParams,
  getProgramCards,
  getProgramSlugs,
  getProgramTeaser,
} from "@/lib/programs/queries";
import { getSiteSettings } from "@/lib/site/settings";
import { getDictionary } from "../../dictionaries";

/** Pre-render every published program for each locale (the [lang] layout supplies `lang`). */
export async function generateStaticParams() {
  const slugs = await getProgramSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/programs/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) return {};
  const program = await getProgramTeaser(lang, slug);
  if (!program) return {};
  return pageMetadata({
    lang,
    path: `/programs/${slug}`,
    title: program.seoTitle,
    description: program.seoDescription,
    type: "article",
  });
}

export default async function ProgramPage({ params }: PageProps<"/[lang]/programs/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();

  const [t, program, all, site, trainers, sessions, testimonials] = await Promise.all([
    getDictionary(lang),
    getProgramTeaser(lang, slug),
    getProgramCards(lang),
    getSiteSettings(lang),
    getProgramTrainers(lang, slug),
    getUpcomingSessions(lang, slug),
    getTestimonials(lang, slug),
  ]);
  if (!program) notFound();

  const others = all.filter((p) => p.slug !== program.slug);
  const path = `/${lang}/programs/${slug}`;
  const crumbs = [
    { label: t.nav.home, href: `/${lang}` },
    { label: t.programPage.breadcrumb, href: `/${lang}/programs` },
    { label: program.title },
  ];
  // Public format columns (programs.duration_days, group_size_*, course_mode).
  const f = describeFormat(lang, { ...program.format, delivery: "" }, t.format);
  const firstModule = getModuleParams().find((m) => m.slug === slug)?.module;
  const formatRows = [
    { icon: CalendarClock, label: t.programPage.duration, value: f.duration },
    { icon: Users, label: t.programPage.groupSize, value: f.groupSize },
    { icon: MonitorSmartphone, label: t.programPage.format, value: f.mode },
  ];

  return (
    <main id="main" className="flex-1">
      <JsonLd
        data={[
          breadcrumbJsonLd(crumbs, path),
          {
            "@context": "https://schema.org",
            "@type": "Course",
            name: program.title,
            description: program.seoDescription,
            inLanguage: lang,
            url: `${SITE_URL}${path}`,
            ...(program.format.durationDays
              ? { timeRequired: `P${program.format.durationDays}D` }
              : {}),
            // Google Course info: one CourseInstance per published session (table `sessions`).
            ...(sessions.length > 0
              ? {
                  hasCourseInstance: sessions.map((s) => ({
                    "@type": "CourseInstance",
                    courseMode:
                      s.courseMode === "online"
                        ? "Online"
                        : s.courseMode === "blended"
                          ? "Blended"
                          : "Onsite",
                    location: s.city,
                    startDate: s.startsOn,
                    ...(s.endsOn ? { endDate: s.endsOn } : {}),
                  })),
                }
              : {}),
            provider: {
              "@type": "EducationalOrganization",
              name: site.brandName,
              url: `${SITE_URL}/${lang}`,
            },
          },
        ]}
      />
      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b border-border">
        <div aria-hidden="true" className="bg-grid absolute inset-0 -z-20" />
        <TopoBackground className="absolute inset-0 -z-10 h-full w-full text-olive" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,oklch(0.8_0.105_82/0.14),transparent_55%)]"
        />
        <div className="mx-auto max-w-6xl px-5 pt-10 pb-20">
          <Breadcrumbs crumbs={crumbs} />

          <div className="mt-12 flex items-center gap-4">
            <span className="grid size-14 place-items-center rounded-sm border border-brass/50 bg-olive/60 text-brass">
              <ProgramIcon name={program.icon} className="size-7" />
            </span>
            <span className="font-mono text-sm text-brass">
              {t.programPage.breadcrumb} {program.code}
            </span>
          </div>
          <h1 className="mt-6 max-w-4xl font-heading text-3xl leading-[1.1] font-semibold text-balance break-words sm:text-5xl lg:text-6xl">
            {program.title}
          </h1>
          <p className="mt-4 text-xl font-medium text-brass">{program.lead}</p>
          <p className="mt-6 max-w-3xl text-lg leading-relaxed text-pretty text-muted-foreground">
            {program.shortInfo}
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              href={`/${lang}/contact`}
              className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-md px-5 text-base")}
            >
              {t.nav.cta}
              <ArrowRight data-icon="inline-end" />
            </Link>
            <Link
              href={firstModule ? `${path}/modules/${firstModule}` : `${path}#modules`}
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-11 rounded-md px-5 text-base",
              )}
            >
              {t.programPage.modules}
            </Link>
          </div>
        </div>
      </section>

      {/* Public format summary */}
      <section className="border-b border-border">
        <dl className="mx-auto grid max-w-6xl gap-6 px-5 py-8 sm:grid-cols-3">
          {formatRows.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex gap-3">
              <Icon className="mt-0.5 size-4 shrink-0 text-brass" aria-hidden="true" />
              <div>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="mt-0.5 text-sm font-medium">{value}</dd>
              </div>
            </div>
          ))}
        </dl>
      </section>

      {/* Members only: long info, outcomes, audience, modules (session + database RLS) */}
      <Suspense fallback={<MembersContentSkeleton />}>
        <ProgramMembersContent lang={lang} slug={slug} t={t} />
      </Suspense>

      {/* CTA */}
      <section className="py-20">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <h2 className="font-heading text-2xl font-semibold sm:text-3xl">
              {t.programPage.ctaTitle}
            </h2>
            <p className="mt-3 text-muted-foreground">{t.programPage.ctaText}</p>
          </div>
          <Link
            href={`/${lang}/contact`}
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-11 shrink-0 rounded-md px-5 text-base",
            )}
          >
            {t.nav.cta}
            <ArrowRight data-icon="inline-end" />
          </Link>
        </div>
      </section>

      <TrainersBlock title={t.blocks.trainers} trainers={trainers} />
      <SessionsBlock
        lang={lang}
        texts={{ ...t.blocks, modes: t.format.modes }}
        sessions={sessions}
      />
      <TestimonialsBlock title={t.blocks.testimonials} items={testimonials} />

      {/* Other programs */}
      {others.length > 0 ? (
        <section className="border-t border-border bg-card/40 py-20">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="font-heading text-2xl font-semibold">{t.programPage.otherPrograms}</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {others.map((p) => (
                <ProgramCard key={p.slug} lang={lang} program={p} cta={t.programPage.viewProgram} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </main>
  );
}
