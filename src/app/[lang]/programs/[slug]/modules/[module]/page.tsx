import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { ProgramIcon } from "@/components/programs/program-icon";
import { JsonLd } from "@/components/site/json-ld";
import { PageHero } from "@/components/site/page-hero";
import { hasLocale, type Locale } from "@/i18n/config";
import { requireApproved } from "@/lib/auth/profile";
import { PageLoading } from "@/components/site/page-loading";
import { getPrinciples } from "@/lib/principles/queries";
import {
  getModuleParams,
  getModulePrincipleSlugs,
  getProgramDetail,
  getProgramTeaser,
} from "@/lib/programs/queries";
import { breadcrumbJsonLd, SITE_URL } from "@/lib/seo";
import { getDictionary, type Dictionary } from "../../../../dictionaries";

/** Called once per program (the parent [slug] segment supplies `slug`). */
export async function generateStaticParams({
  params,
}: {
  params: { slug?: string } | Promise<{ slug?: string }>;
}) {
  const { slug } = await params;
  const all = getModuleParams();
  const own = all.filter((p) => p.slug === slug).map((p) => ({ module: p.module }));
  // Cache Components requires at least one result; unknown parents fall back to notFound().
  return own.length > 0 ? own : [{ module: "__none__" }];
}

/** Members-only page: never indexed; the title uses only public teaser data. */
export async function generateMetadata({
  params,
}: PageProps<"/[lang]/programs/[slug]/modules/[module]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) return {};
  const [t, program] = await Promise.all([getDictionary(lang), getProgramTeaser(lang, slug)]);
  return {
    title: program ? `${t.programPage.module} | ${program.title}` : t.programPage.module,
    robots: { index: false, follow: false },
  };
}

export default async function ModulePage({
  params,
}: PageProps<"/[lang]/programs/[slug]/modules/[module]">) {
  const { lang, slug, module: moduleSlug } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);

  // Members only: the proxy already redirects guests; this Suspense part re-checks on the server.
  return (
    <Suspense fallback={<PageLoading />}>
      <ModuleContent lang={lang} slug={slug} moduleSlug={moduleSlug} t={t} />
    </Suspense>
  );
}

async function ModuleContent({
  lang,
  slug,
  moduleSlug,
  t,
}: {
  lang: Locale;
  slug: string;
  moduleSlug: string;
  t: Dictionary;
}) {
  await requireApproved(lang, `/${lang}/programs/${slug}/modules/${moduleSlug}`);
  const [program, principles, relatedSlugs] = await Promise.all([
    getProgramDetail(lang, slug),
    getPrinciples(lang),
    getModulePrincipleSlugs(slug, moduleSlug),
  ]);
  const index = program?.modules.findIndex((m) => m.slug === moduleSlug) ?? -1;
  if (!program || index < 0) notFound();

  const mod = program.modules[index];
  const prev = program.modules[index - 1];
  const next = program.modules[index + 1];
  // Related principles come from the `module_principles` relation table.
  const related = relatedSlugs
    .map((s) => principles.find((p) => p.slug === s))
    .filter((p) => p !== undefined);
  const base = `/${lang}/programs/${program.slug}`;
  const path = `${base}/modules/${mod.slug}`;
  const number = String(index + 1).padStart(2, "0");
  const crumbs = [
    { label: t.nav.home, href: `/${lang}` },
    { label: t.programPage.breadcrumb, href: `/${lang}/programs` },
    { label: program.title, href: base },
    { label: mod.title },
  ];

  return (
    <main id="main" className="flex-1">
      <JsonLd
        data={[
          breadcrumbJsonLd(crumbs, path),
          {
            "@context": "https://schema.org",
            "@type": "Syllabus",
            name: mod.title,
            description: mod.shortInfo,
            inLanguage: lang,
            url: `${SITE_URL}${path}`,
            isPartOf: { "@type": "Course", name: program.title, url: `${SITE_URL}${base}` },
          },
        ]}
      />
      <PageHero
        crumbs={crumbs}
        eyebrow={
          <div className="flex items-center gap-4">
            <span className="grid size-12 place-items-center rounded-sm border border-brass/50 bg-olive/60 text-brass">
              <ProgramIcon name={program.icon} className="size-6" />
            </span>
            <span className="font-mono text-sm text-brass">
              {t.programPage.module} {number} / {String(program.modules.length).padStart(2, "0")}
              <span className="text-muted-foreground"> · {program.title}</span>
            </span>
          </div>
        }
        title={mod.title}
        lead={mod.shortInfo}
      />

      <section className="py-16">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 lg:grid-cols-[1.5fr_1fr]">
          <div>
            {related.length > 0 ? (
              <>
                <h2 className="font-heading text-2xl font-semibold">
                  {t.programPage.relatedPrinciples}
                </h2>
                <ul className="mt-6 grid gap-4">
                  {related.map((p) => (
                    <li key={p.slug}>
                      <Link
                        href={`/${lang}/principles/${p.slug}`}
                        className="group block rounded-sm border border-border bg-card p-5 transition-colors hover:border-brass/50"
                      >
                        <span className="flex items-center justify-between gap-3 font-heading text-lg font-semibold">
                          {p.title}
                          <ArrowRight
                            className="size-4 shrink-0 text-brass transition-transform group-hover:translate-x-1"
                            aria-hidden="true"
                          />
                        </span>
                        <span className="mt-1 block text-sm text-muted-foreground">
                          {p.summary}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
            {mod.longInfo ? (
              <p className="mt-10 text-lg leading-relaxed text-pretty">{mod.longInfo}</p>
            ) : related.length === 0 ? (
              <p className="text-lg leading-relaxed text-pretty">{program.longInfo}</p>
            ) : null}

            {/* Previous / next module */}
            <nav
              aria-label={t.programPage.programModules}
              className="mt-12 grid gap-3 border-t border-border pt-8 sm:grid-cols-2"
            >
              {prev ? (
                <Link
                  href={`${base}/modules/${prev.slug}`}
                  className="group rounded-sm border border-border p-4 hover:border-brass/50"
                >
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                    {t.programPage.previousModule}
                  </span>
                  <span className="mt-1 block font-medium group-hover:text-brass">
                    {prev.title}
                  </span>
                </Link>
              ) : (
                <span />
              )}
              {next ? (
                <Link
                  href={`${base}/modules/${next.slug}`}
                  className="group rounded-sm border border-border p-4 text-right hover:border-brass/50"
                >
                  <span className="flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
                    {t.programPage.nextModule}
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </span>
                  <span className="mt-1 block font-medium group-hover:text-brass">
                    {next.title}
                  </span>
                </Link>
              ) : null}
            </nav>
          </div>

          <aside className="space-y-6 self-start">
            <div className="rounded-sm border border-border bg-card p-6">
              <h2 className="caps font-mono text-xs text-brass">{t.programPage.programModules}</h2>
              <ol className="mt-4 space-y-1">
                {program.modules.map((m, i) => (
                  <li key={m.slug}>
                    <Link
                      href={`${base}/modules/${m.slug}`}
                      aria-current={m.slug === mod.slug ? "page" : undefined}
                      className={cn(
                        "flex gap-3 rounded-sm px-3 py-2 text-sm hover:bg-accent",
                        m.slug === mod.slug && "bg-olive/40 text-brass",
                      )}
                    >
                      <span className="font-mono text-xs leading-5 text-muted-foreground">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {m.title}
                    </Link>
                  </li>
                ))}
              </ol>
              <Link
                href={base}
                className="mt-4 inline-flex items-center gap-1.5 px-3 text-sm text-brass hover:underline"
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                {t.programPage.backToProgram}
              </Link>
            </div>
            <Link
              href={`/${lang}/contact`}
              className={cn(buttonVariants({ size: "lg" }), "h-11 w-full rounded-md")}
            >
              {t.nav.cta}
              <ArrowRight data-icon="inline-end" />
            </Link>
          </aside>
        </div>
      </section>
    </main>
  );
}
