import Link from "next/link";
import { ArrowRight, Clock, Lock, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { getCurrentProfile } from "@/lib/auth/profile";
import { getProgramDetail } from "@/lib/programs/queries";

/**
 * Members-only part of a program page. Runs per request with the visitor's session:
 * guests get a login prompt; signed-in users get content the database only releases to them.
 */
export async function ProgramMembersContent({
  lang,
  slug,
  t,
}: {
  lang: Locale;
  slug: string;
  t: Dictionary;
}) {
  const path = `/${lang}/programs/${slug}`;
  const profile = await getCurrentProfile();
  if (!profile) return <LockedNotice lang={lang} path={path} t={t} />;
  // Signed in but not (yet) approved by the administrator: explain the status.
  if (profile.status !== "approved")
    return <StatusNotice lang={lang} status={profile.status} t={t} />;
  const program = await getProgramDetail(lang, slug);
  if (!program) return <LockedNotice lang={lang} path={path} t={t} />;

  return (
    <>
      {/* Overview, outcomes, delivery, audience */}
      <section className="py-20">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <h2 className="caps font-mono text-xs text-brass">{t.programPage.overview}</h2>
            <p className="mt-5 text-lg leading-relaxed text-pretty">{program.longInfo}</p>

            <h2 className="caps mt-14 font-mono text-xs text-brass">{t.programPage.outcomes}</h2>
            <p className="mt-5 text-muted-foreground">{t.programPage.outcomesLead}</p>
            <ul className="mt-5 space-y-4">
              {program.outcomes.map((outcome) => (
                <li key={outcome} className="flex gap-3 leading-snug">
                  <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rotate-45 bg-brass" />
                  {outcome}
                </li>
              ))}
            </ul>
          </div>

          <aside className="space-y-6 self-start">
            {program.format.delivery ? (
              <div className="rounded-sm border border-border bg-card p-6">
                <h2 className="caps font-mono text-xs text-brass">{t.programPage.delivery}</h2>
                <p className="mt-4 flex gap-3 text-sm leading-snug">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-brass" aria-hidden="true" />
                  {program.format.delivery}
                </p>
              </div>
            ) : null}
            <div className="rounded-sm border border-brass/30 bg-olive/25 p-6">
              <h2 className="caps font-mono text-xs text-brass">{t.programPage.audience}</h2>
              <ul className="mt-5 space-y-3">
                {program.audience.map((who) => (
                  <li key={who} className="flex gap-3 text-sm leading-snug">
                    <ArrowRight className="mt-0.5 size-4 shrink-0 text-brass" aria-hidden="true" />
                    {who}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </section>

      {/* Modules */}
      <section id="modules" className="border-y border-border bg-ink py-20">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="font-heading text-3xl font-semibold sm:text-4xl">
            {t.programPage.modules}
          </h2>
          <ol className="mt-10 grid gap-px overflow-hidden rounded-sm border border-border bg-border md:grid-cols-2">
            {program.modules.map((module, i) => (
              <li
                key={module.slug}
                className={cn(
                  "group relative bg-background/95 p-7 transition-colors focus-within:bg-card hover:bg-card",
                  i === program.modules.length - 1 &&
                    program.modules.length % 2 === 1 &&
                    "md:col-span-2",
                )}
              >
                <span className="font-mono text-xs text-brass">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 font-heading text-xl font-semibold">
                  <Link
                    href={`${path}/modules/${module.slug}`}
                    className="outline-none group-hover:text-brass after:absolute after:inset-0 after:content-['']"
                  >
                    {module.title}
                  </Link>
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {module.shortInfo}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-brass">
                  {t.principlesPage.readMore}
                  <ArrowRight
                    className="size-3.5 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}

function LockedNotice({ lang, path, t }: { lang: Locale; path: string; t: Dictionary }) {
  const next = encodeURIComponent(path);
  return (
    <section className="py-20">
      <div className="mx-auto max-w-3xl px-5">
        <div className="relative overflow-hidden rounded-sm border border-brass/40 bg-card p-8 text-center sm:p-10">
          <span className="mx-auto grid size-12 place-items-center rounded-full border border-brass/50 bg-olive/60 text-brass">
            <Lock className="size-5" aria-hidden="true" />
          </span>
          <p className="caps mt-5 font-mono text-xs text-brass">{t.programPage.membersOnly}</p>
          <h2 className="mt-2 font-heading text-2xl font-semibold">{t.programPage.lockedTitle}</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">{t.programPage.lockedText}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href={`/${lang}/login?next=${next}`}
              className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-md px-5 text-base")}
            >
              {t.auth.login}
            </Link>
            <Link
              href={`/${lang}/register?next=${next}`}
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-11 rounded-md px-5 text-base",
              )}
            >
              {t.auth.register}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function StatusNotice({
  lang,
  status,
  t,
}: {
  lang: Locale;
  status: "pending" | "rejected" | "suspended";
  t: Dictionary;
}) {
  const title =
    status === "pending"
      ? t.roles.pendingTitle
      : status === "rejected"
        ? t.roles.rejectedTitle
        : t.roles.suspendedTitle;
  return (
    <section className="py-20">
      <div className="mx-auto max-w-3xl px-5">
        <div
          role="status"
          className="rounded-sm border border-brass/40 bg-card p-8 text-center sm:p-10"
        >
          <span className="mx-auto grid size-12 place-items-center rounded-full border border-brass/50 bg-olive/60 text-brass">
            <Clock className="size-5" aria-hidden="true" />
          </span>
          <p className="caps mt-5 font-mono text-xs text-brass">{t.roles.statusNames[status]}</p>
          <h2 className="mt-2 font-heading text-2xl font-semibold">{title}</h2>
          {status === "pending" ? (
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">{t.roles.pendingText}</p>
          ) : null}
          <Link
            href={`/${lang}/account`}
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "mt-8 h-11 rounded-md px-5",
            )}
          >
            {t.auth.account}
          </Link>
        </div>
      </div>
    </section>
  );
}

export function MembersContentSkeleton() {
  return (
    <section className="py-20" aria-busy="true">
      <div className="mx-auto max-w-6xl animate-pulse space-y-4 px-5">
        <div className="h-4 w-40 rounded bg-card" />
        <div className="h-24 w-full max-w-3xl rounded bg-card" />
        <div className="h-40 w-full rounded bg-card" />
      </div>
    </section>
  );
}
