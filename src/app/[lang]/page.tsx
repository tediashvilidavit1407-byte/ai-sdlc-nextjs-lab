import { notFound } from "next/navigation";
import {
  ArrowRight,
  Brain,
  ClipboardCheck,
  Compass,
  Crosshair,
  GraduationCap,
  Map,
  MessagesSquare,
  RefreshCcw,
  Shield,
  Target,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/landing/language-switcher";
import { SectionHeading } from "@/components/landing/section-heading";
import { TopoBackground } from "@/components/landing/topo-background";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "./dictionaries";

const programIcons = [Brain, Shield, Compass];
const approachIcons = [ClipboardCheck, GraduationCap, Map, RefreshCcw];
const formatIcons = [Users, Target, MessagesSquare, Crosshair];

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);
  const year = 2026;

  const navItems = [
    ["programs", t.nav.programs],
    ["principles", t.nav.principles],
    ["approach", t.nav.approach],
    ["formats", t.nav.formats],
    ["contact", t.nav.contact],
  ] as const;

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded focus:bg-brass focus:px-3 focus:py-2 focus:text-ink"
      >
        {t.nav.skip}
      </a>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <a href={`/${lang}`} className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="grid size-8 place-items-center rounded-sm border border-brass/60 text-brass"
            >
              <Crosshair className="size-4" />
            </span>
            <span className="hidden font-heading text-sm leading-tight font-semibold sm:block">
              {t.brand.name}
            </span>
          </a>
          <nav aria-label="Main" className="hidden items-center gap-6 lg:flex">
            {navItems.map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <LanguageSwitcher current={lang} label={t.nav.language} />
            <a
              href="#contact"
              className={cn(
                buttonVariants({ size: "lg" }),
                "hidden rounded-md px-4 md:inline-flex",
              )}
            >
              {t.nav.cta}
            </a>
          </div>
        </div>
      </header>

      <main id="main" className="flex-1">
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
              <h1 className="mt-6 font-heading text-4xl leading-[1.1] font-semibold text-balance sm:text-5xl lg:text-6xl lg:[:lang(ka)_&]:text-[3.4rem]">
                {t.hero.title}
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-pretty text-muted-foreground">
                {t.hero.subtitle}
              </p>
              <div className="mt-10 flex flex-wrap gap-3">
                <a
                  href="#contact"
                  className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-md px-5 text-base")}
                >
                  {t.hero.primary}
                  <ArrowRight data-icon="inline-end" />
                </a>
                <a
                  href="#programs"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "h-11 rounded-md px-5 text-base",
                  )}
                >
                  {t.hero.secondary}
                </a>
              </div>
            </div>

            {/* Briefing card */}
            <div className="relative">
              <Corners />
              <div className="rounded-sm border border-border bg-card/70 p-6 backdrop-blur-sm sm:p-8">
                <div className="flex items-center justify-between border-b border-border pb-4 font-mono text-xs text-muted-foreground">
                  <span className="caps">{t.hero.briefingLabel}</span>
                  <span aria-hidden="true">41°43′N 44°47′E</span>
                </div>
                <ol className="mt-2 divide-y divide-border">
                  {t.hero.pillars.map((pillar) => (
                    <li key={pillar.code} className="flex gap-5 py-5">
                      <span className="font-mono text-sm text-brass">{pillar.code}</span>
                      <div>
                        <p className="font-heading text-lg font-semibold">{pillar.title}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{pillar.text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* Programs */}
        <section id="programs" className="scroll-mt-20 py-24">
          <div className="mx-auto max-w-6xl px-5">
            <SectionHeading
              eyebrow={t.programs.eyebrow}
              title={t.programs.title}
              subtitle={t.programs.subtitle}
            />
            <div className="mt-14 grid gap-6 lg:grid-cols-3">
              {t.programs.items.map((program, i) => {
                const Icon = programIcons[i];
                return (
                  <article
                    key={program.code}
                    className="group relative flex flex-col rounded-sm border border-border bg-card p-7 transition-colors hover:border-brass/50"
                  >
                    <div className="flex items-start justify-between">
                      <span className="grid size-11 place-items-center rounded-sm bg-olive/60 text-brass">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-3xl text-foreground/10">{program.code}</span>
                    </div>
                    <h3 className="mt-6 font-heading text-2xl font-semibold">{program.title}</h3>
                    <p className="mt-1 text-sm font-medium text-brass">{program.lead}</p>
                    <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                      {program.text}
                    </p>
                    <ul className="mt-6 space-y-3 border-t border-border pt-6">
                      {program.points.map((point) => (
                        <li key={point} className="flex gap-3 text-sm leading-snug">
                          <span
                            aria-hidden="true"
                            className="mt-1.5 size-1.5 shrink-0 rotate-45 bg-brass"
                          />
                          {point}
                        </li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Principles */}
        <section
          id="principles"
          className="relative isolate scroll-mt-20 overflow-hidden border-y border-border bg-ink py-24"
        >
          <TopoBackground className="absolute inset-0 -z-10 h-full w-full text-olive/70" />
          <div className="mx-auto max-w-6xl px-5">
            <SectionHeading
              eyebrow={t.principles.eyebrow}
              title={t.principles.title}
              subtitle={t.principles.subtitle}
            />
            <ol className="mt-14 grid gap-px overflow-hidden rounded-sm border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
              {t.principles.items.map((item, i) => (
                <li
                  key={item.title}
                  className={cn(
                    "bg-background/95 p-6",
                    i === t.principles.items.length - 1 && "sm:col-span-2 lg:col-span-1",
                  )}
                >
                  <span className="font-mono text-xs text-brass">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-3 font-heading text-lg font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
                </li>
              ))}
              <li
                aria-hidden="true"
                className="hidden bg-brass/10 p-6 lg:flex lg:items-end lg:justify-end"
              >
                <Crosshair className="size-10 text-brass/50" />
              </li>
            </ol>
          </div>
        </section>

        {/* Approach */}
        <section id="approach" className="scroll-mt-20 py-24">
          <div className="mx-auto max-w-6xl px-5">
            <SectionHeading eyebrow={t.approach.eyebrow} title={t.approach.title} />
            <ol className="relative mt-14 grid gap-10 md:grid-cols-4 md:gap-6">
              <span
                aria-hidden="true"
                className="absolute top-5 right-0 left-0 hidden border-t border-dashed border-brass/40 md:block"
              />
              {t.approach.steps.map((step, i) => {
                const Icon = approachIcons[i];
                return (
                  <li key={step.title} className="relative">
                    <span className="relative grid size-10 place-items-center rounded-full border border-brass/60 bg-background text-brass">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <p className="mt-5 font-mono text-xs text-muted-foreground">
                      {String(i + 1).padStart(2, "0")}
                    </p>
                    <h3 className="mt-1 font-heading text-xl font-semibold">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {step.text}
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Formats and audience */}
        <section id="formats" className="scroll-mt-20 border-t border-border bg-card/40 py-24">
          <div className="mx-auto grid max-w-6xl gap-14 px-5 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <SectionHeading eyebrow={t.formats.eyebrow} title={t.formats.title} />
              <div className="mt-10 grid gap-4 sm:grid-cols-2">
                {t.formats.items.map((item, i) => {
                  const Icon = formatIcons[i];
                  return (
                    <div key={item.title} className="rounded-sm border border-border bg-card p-6">
                      <Icon className="size-5 text-brass" aria-hidden="true" />
                      <h3 className="mt-4 font-heading text-lg font-semibold">{item.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {item.text}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
            <aside className="relative self-start rounded-sm border border-brass/30 bg-olive/25 p-8">
              <Corners />
              <h3 className="caps font-mono text-xs text-brass">{t.formats.audienceTitle}</h3>
              <ul className="mt-6 space-y-4">
                {t.formats.audience.map((who) => (
                  <li key={who} className="flex gap-3 text-base leading-snug">
                    <ArrowRight className="mt-0.5 size-4 shrink-0 text-brass" aria-hidden="true" />
                    {who}
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="relative isolate scroll-mt-20 overflow-hidden py-24">
          <div aria-hidden="true" className="bg-grid absolute inset-0 -z-10" />
          <div className="mx-auto grid max-w-6xl gap-12 px-5 lg:grid-cols-2">
            <SectionHeading
              eyebrow={t.contact.eyebrow}
              title={t.contact.title}
              subtitle={t.contact.text}
            />
            {/* Placeholder form: submission is wired in a later phase (see intent.md). */}
            <form className="grid gap-4 rounded-sm border border-border bg-card p-6 sm:p-8">
              <Field id="name" label={t.contact.name} autoComplete="name" />
              <Field id="organization" label={t.contact.organization} autoComplete="organization" />
              <Field id="email" label={t.contact.email} type="email" autoComplete="email" />
              <div className="grid gap-2">
                <label htmlFor="message" className="text-sm font-medium">
                  {t.contact.message}
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows={4}
                  className="rounded-sm border border-input bg-background/60 px-3 py-2 text-sm outline-none focus-visible:border-brass focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
              <button
                type="button"
                aria-describedby="contact-note"
                className={cn(buttonVariants({ size: "lg" }), "mt-2 h-11 rounded-md text-base")}
              >
                {t.contact.submit}
              </button>
              <p id="contact-note" className="text-xs text-muted-foreground">
                {t.contact.note}
              </p>
            </form>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {t.brand.name}. {t.footer.rights}
          </p>
          <p className="caps font-mono text-xs">{t.brand.tagline}</p>
        </div>
      </footer>
    </>
  );
}

function Field({
  id,
  label,
  type = "text",
  autoComplete,
}: {
  id: string;
  label: string;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        autoComplete={autoComplete}
        className="h-10 rounded-sm border border-input bg-background/60 px-3 text-sm outline-none focus-visible:border-brass focus-visible:ring-2 focus-visible:ring-ring"
      />
    </div>
  );
}

/** Corner brackets, like a targeting reticle frame. */
function Corners() {
  const base = "pointer-events-none absolute size-4 border-brass";
  return (
    <div aria-hidden="true">
      <span className={cn(base, "-top-1.5 -left-1.5 border-t-2 border-l-2")} />
      <span className={cn(base, "-top-1.5 -right-1.5 border-t-2 border-r-2")} />
      <span className={cn(base, "-bottom-1.5 -left-1.5 border-b-2 border-l-2")} />
      <span className={cn(base, "-right-1.5 -bottom-1.5 border-r-2 border-b-2")} />
    </div>
  );
}
