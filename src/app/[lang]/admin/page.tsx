import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Building2, IdCard, ShieldCheck, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { AdminNav } from "@/components/admin/admin-nav";
import { IdConsentForm } from "@/components/admin/id-consent-form";
import { ReviewForm } from "@/components/admin/review-form";
import { PageLoading } from "@/components/site/page-loading";
import { hasLocale, type Locale } from "@/i18n/config";
import { after } from "next/server";
import { purgeIdCards } from "@/lib/admin/id-card-retention";
import { listAccounts, recentAudit, STATUS_FILTERS, type StatusFilter } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth/profile";
import { getAdminNavCounts } from "@/lib/admin/nav";
import { getDictionary, type Dictionary } from "../dictionaries";

export async function generateMetadata({ params }: PageProps<"/[lang]/admin">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = await getDictionary(lang);
  return { title: t.admin.title, robots: { index: false, follow: false } };
}

/** Administration (spec 007): review registrations. Admins only (also enforced by RLS). */
export default async function AdminPage({ params, searchParams }: PageProps<"/[lang]/admin">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);

  return (
    <Suspense fallback={<PageLoading />}>
      <AdminContent lang={lang} t={t} searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminContent({
  lang,
  t,
  searchParams,
}: {
  lang: Locale;
  t: Dictionary;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin(lang);
  // PII-001: delete ID photos past retention after the page is sent. A daily cron is planned
  // before registration reopens (needs CRON_SECRET in Vercel).
  after(() =>
    purgeIdCards().catch((e) => console.error(`[admin] id-card purge failed: ${e.message}`)),
  );
  const sp = await searchParams;
  const filter = (STATUS_FILTERS as readonly string[]).includes(String(sp.status))
    ? (sp.status as StatusFilter)
    : "pending";
  const [accounts, audit, { openContacts, recentErrors }] = await Promise.all([
    listAccounts(filter),
    recentAudit(),
    getAdminNavCounts(),
  ]);
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" });
  const label = (f: StatusFilter) => (f === "all" ? t.admin.filterAll : t.roles.statusNames[f]);

  return (
    <main id="main" className="flex-1">
      <div className="mx-auto max-w-6xl px-5 py-12">
        <h1 className="font-heading text-3xl font-semibold">{t.admin.title}</h1>
        <AdminNav
          lang={lang}
          current="users"
          labels={{
            users: t.admin.users,
            photos: t.admin.photos,
            contacts: t.admin.contacts,
            bot: t.admin.bot,
            health: t.admin.health,
            contactsOpen: t.admin.contactOpenCount,
            healthErrorsNew: t.admin.healthErrorsNew,
          }}
          openContacts={openContacts}
          recentErrors={recentErrors}
        />
        <h2 className="mt-8 font-heading text-xl font-semibold">{t.admin.users}</h2>

        <nav aria-label={t.admin.users} className="mt-4 flex flex-wrap gap-2">
          {STATUS_FILTERS.map((f) => (
            <Link
              key={f}
              href={`/${lang}/admin?status=${f}`}
              aria-current={f === filter ? "page" : undefined}
              className={cn(
                "rounded-sm border px-3 py-1.5 text-sm",
                f === filter
                  ? "border-brass bg-brass/15 text-foreground"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {label(f)}
            </Link>
          ))}
        </nav>

        {accounts.length === 0 ? (
          <p className="mt-8 rounded-sm border border-border bg-card p-6 text-muted-foreground">
            {t.admin.empty}
          </p>
        ) : (
          <ul className="mt-6 grid gap-4 lg:grid-cols-2">
            {accounts.map((a) => (
              <li key={a.id} className="rounded-sm border border-border bg-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-olive/60 text-brass">
                      {a.role === "military" ? (
                        <ShieldCheck className="size-5" aria-hidden="true" />
                      ) : a.accountKind === "organization" ? (
                        <Building2 className="size-5" aria-hidden="true" />
                      ) : (
                        <UserRound className="size-5" aria-hidden="true" />
                      )}
                    </span>
                    <div>
                      <p className="font-medium">{a.fullName || "—"}</p>
                      <p className="text-xs text-muted-foreground">{a.email}</p>
                    </div>
                  </div>
                  <span className="rounded-sm bg-brass/15 px-2 py-0.5 text-xs text-brass">
                    {t.roles.statusNames[a.status]}
                  </span>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  <dt className="text-muted-foreground">{t.roles.role}</dt>
                  <dd>{t.roles.roleNames[a.role]}</dd>
                  <dt className="text-muted-foreground">{t.admin.registered}</dt>
                  <dd>{date.format(new Date(a.createdAt))}</dd>
                  {a.military ? (
                    <>
                      <dt className="text-muted-foreground">{t.roles.rank}</dt>
                      <dd>{a.military.rank}</dd>
                      <dt className="text-muted-foreground">{t.roles.unit}</dt>
                      <dd>{a.military.unit}</dd>
                      <dt className="text-muted-foreground">{t.roles.position}</dt>
                      <dd>{a.military.position}</dd>
                      {a.military.serviceEmail ? (
                        <>
                          <dt className="text-muted-foreground">{t.roles.serviceEmail}</dt>
                          <dd className="break-all">{a.military.serviceEmail}</dd>
                        </>
                      ) : null}
                    </>
                  ) : null}
                  {a.organizationName ? (
                    <>
                      <dt className="text-muted-foreground">{t.roles.organizationName}</dt>
                      <dd>{a.organizationName}</dd>
                      <dt className="text-muted-foreground">{t.roles.contactPosition}</dt>
                      <dd>{a.contactPosition}</dd>
                    </>
                  ) : null}
                  {a.phone ? (
                    <>
                      <dt className="text-muted-foreground">{t.roles.phone}</dt>
                      <dd>{a.phone}</dd>
                    </>
                  ) : null}
                  {a.statusReason ? (
                    <>
                      <dt className="text-muted-foreground">{t.roles.reason}</dt>
                      <dd>{a.statusReason}</dd>
                    </>
                  ) : null}
                </dl>

                {a.role === "military" && !a.military ? (
                  // SEC-004: military role without service details = not registered through the form.
                  <p
                    role="alert"
                    className="mt-4 rounded-sm border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                  >
                    {t.admin.militaryNoProfile}
                  </p>
                ) : a.role === "military" ? (
                  a.military?.hasIdCard ? (
                    <a
                      href={`/api/admin/id-card/${a.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-brass hover:underline"
                    >
                      <IdCard className="size-4" aria-hidden="true" />
                      {t.admin.viewIdCard}
                    </a>
                  ) : a.status === "approved" || a.status === "rejected" ? (
                    <p className="mt-4 text-sm text-muted-foreground">{t.admin.idCardDeleted}</p>
                  ) : (
                    <p className="mt-4 text-sm text-muted-foreground">
                      {t.admin.idCardNotSubmitted}
                    </p>
                  )
                ) : null}

                {a.role === "military" &&
                a.military &&
                (a.military.hasIdCard || a.military.idConsentAt) ? (
                  <IdConsentForm
                    lang={lang}
                    userId={a.id}
                    hasConsent={Boolean(a.military.idConsentAt)}
                    consentLabel={
                      a.military.idConsentAt
                        ? t.admin.idConsentGiven.replace(
                            "{date}",
                            date.format(new Date(a.military.idConsentAt)),
                          )
                        : t.admin.idConsentMissing
                    }
                    t={t.admin as unknown as Record<string, string>}
                  />
                ) : null}

                {a.role !== "admin" ? (
                  <ReviewForm
                    lang={lang}
                    userId={a.id}
                    status={a.status}
                    role={a.role}
                    t={t.admin as unknown as Record<string, string>}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        )}

        {audit.length > 0 ? (
          <section className="mt-12">
            <h2 className="font-heading text-xl font-semibold">{t.admin.audit}</h2>
            <ul className="mt-4 divide-y divide-border rounded-sm border border-border bg-card text-sm">
              {audit.map((e) => (
                <li key={e.id} className="flex flex-wrap gap-x-4 px-4 py-2">
                  <span className="text-muted-foreground">
                    {date.format(new Date(e.createdAt))}
                  </span>
                  <span className="font-mono text-xs text-brass">{e.action}</span>
                  <span>{e.target}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </main>
  );
}
