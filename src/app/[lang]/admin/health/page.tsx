import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { PageLoading } from "@/components/site/page-loading";
import { hasLocale, type Locale } from "@/i18n/config";
import { requireAdmin } from "@/lib/auth/profile";
import { getAdminNavCounts } from "@/lib/admin/nav";
import { getHealthData, type HealthData } from "@/lib/observability/queries";
import { getDictionary, type Dictionary } from "../../dictionaries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/admin/health">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = await getDictionary(lang);
  return { title: t.admin.healthTitle, robots: { index: false, follow: false } };
}

/** Errors, CSP violations and bot anomalies of the last days. Admins only (also enforced by RLS). */
export default async function AdminHealthPage({ params }: PageProps<"/[lang]/admin/health">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);
  return (
    <Suspense fallback={<PageLoading />}>
      <HealthContent lang={lang} t={t} />
    </Suspense>
  );
}

const UPTIMEROBOT_URL = "https://dashboard.uptimerobot.com";
// The exact team and project slug are not stored in the repository, so link to the dashboard.
const VERCEL_URL = "https://vercel.com/dashboard";

async function HealthContent({ lang, t }: { lang: Locale; t: Dictionary }) {
  await requireAdmin(lang);
  const [health, { openContacts, recentErrors }] = await Promise.all([
    getHealthData(),
    getAdminNavCounts(),
  ]);
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" });
  const percent = new Intl.NumberFormat(lang, { style: "percent", maximumFractionDigits: 0 });

  return (
    <main id="main" className="flex-1">
      <div className="mx-auto max-w-6xl px-5 py-12">
        <h1 className="font-heading text-3xl font-semibold">{t.admin.title}</h1>
        <AdminNav
          lang={lang}
          current="health"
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
        <h2 className="mt-8 font-heading text-xl font-semibold">{t.admin.healthTitle}</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">{t.admin.healthIntro}</p>

        <div className="mt-6 grid gap-6">
          {health.logAvailable ? (
            <>
              <ErrorsSection t={t} health={health} date={date} />
              <CspSection t={t} health={health} date={date} />
            </>
          ) : (
            <p
              role="status"
              className="rounded-sm border border-border bg-card p-6 text-muted-foreground"
            >
              {t.admin.healthUnavailable}
            </p>
          )}
          <BotSection t={t} health={health} percent={percent} />
          <section className="rounded-sm border border-border bg-card p-5">
            <h3 className="font-heading text-lg font-semibold">{t.admin.healthLinksTitle}</h3>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm">
              <li>
                <a
                  href={UPTIMEROBOT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-brass"
                >
                  {t.admin.healthUptime}
                </a>
              </li>
              <li>
                <a
                  href={VERCEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-brass"
                >
                  {t.admin.healthSpeed}
                </a>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}

const th = "px-3 py-1.5 font-medium first:pl-0 last:pr-0";
const td = "px-3 py-1.5 first:pl-0 last:pr-0 align-top";

function ErrorsSection({
  t,
  health,
  date,
}: {
  t: Dictionary;
  health: HealthData;
  date: Intl.DateTimeFormat;
}) {
  const kind = { server: t.admin.healthKindServer, client: t.admin.healthKindClient };
  return (
    <section className="rounded-sm border border-border bg-card p-5">
      <h3 className="font-heading text-lg font-semibold">{t.admin.healthErrorsTitle}</h3>
      {health.errors.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{t.admin.healthErrorsEmpty}</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="text-muted-foreground">
              <tr>
                <th scope="col" className={th}>
                  {t.admin.healthColLast}
                </th>
                <th scope="col" className={th}>
                  {t.admin.healthColKind}
                </th>
                <th scope="col" className={th}>
                  {t.admin.healthColRoute}
                </th>
                <th scope="col" className={th}>
                  {t.admin.healthColName}
                </th>
                <th scope="col" className={th}>
                  {t.admin.healthColMessage}
                </th>
                <th scope="col" className={`${th} text-right`}>
                  {t.admin.healthColCount}
                </th>
              </tr>
            </thead>
            <tbody>
              {health.errors.map((e) => (
                <tr
                  key={`${e.day}|${e.kind}|${e.route}|${e.name}|${e.digest}`}
                  className="border-t border-border"
                >
                  <td className={`${td} whitespace-nowrap`}>{date.format(new Date(e.lastSeen))}</td>
                  <td className={td}>{kind[e.kind]}</td>
                  <td className={`${td} font-mono text-xs break-all`}>{e.route}</td>
                  <td className={td}>{e.name}</td>
                  <td className={`${td} break-words`}>{e.message}</td>
                  <td className={`${td} text-right tabular-nums`}>{e.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function CspSection({
  t,
  health,
  date,
}: {
  t: Dictionary;
  health: HealthData;
  date: Intl.DateTimeFormat;
}) {
  return (
    <section className="rounded-sm border border-border bg-card p-5">
      <h3 className="font-heading text-lg font-semibold">{t.admin.healthCspTitle}</h3>
      {health.csp.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{t.admin.healthCspEmpty}</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead className="text-muted-foreground">
              <tr>
                <th scope="col" className={th}>
                  {t.admin.healthColLast}
                </th>
                <th scope="col" className={th}>
                  {t.admin.healthColDirective}
                </th>
                <th scope="col" className={th}>
                  {t.admin.healthColHost}
                </th>
                <th scope="col" className={th}>
                  {t.admin.healthColRoute}
                </th>
                <th scope="col" className={`${th} text-right`}>
                  {t.admin.healthColCount}
                </th>
              </tr>
            </thead>
            <tbody>
              {health.csp.map((v) => (
                <tr
                  key={`${v.directive}|${v.blockedHost}|${v.pagePath}|${v.lastSeen}`}
                  className="border-t border-border"
                >
                  <td className={`${td} whitespace-nowrap`}>{date.format(new Date(v.lastSeen))}</td>
                  <td className={td}>{v.directive}</td>
                  <td className={`${td} font-mono text-xs break-all`}>{v.blockedHost || "—"}</td>
                  <td className={`${td} font-mono text-xs break-all`}>{v.pagePath}</td>
                  <td className={`${td} text-right tabular-nums`}>{v.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function BotSection({
  t,
  health,
  percent,
}: {
  t: Dictionary;
  health: HealthData;
  percent: Intl.NumberFormat;
}) {
  const bot = health.bot;
  const peak = bot ? Math.max(1, ...bot.hours.map((h) => h.total + h.rateLimited)) : 1;
  const hourLabel = (iso: string) => `${iso.slice(5, 10)} ${iso.slice(11, 13)}:00`;
  return (
    <section className="rounded-sm border border-border bg-card p-5">
      <h3 className="font-heading text-lg font-semibold">{t.admin.healthBotTitle}</h3>
      {!bot || (bot.total === 0 && bot.rateLimited === 0) ? (
        <p className="mt-3 text-sm text-muted-foreground">{t.admin.healthBotEmpty}</p>
      ) : (
        <>
          <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              [t.admin.healthColMessages, String(bot.total)],
              [t.admin.healthHandoffRate, percent.format(bot.handoffRate)],
              [t.admin.healthInjectionTotal, String(bot.injection)],
              [t.admin.healthRateLimitedTotal, String(bot.rateLimited)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="mt-1 font-heading text-2xl font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          {health.botTruncated ? (
            <p className="mt-3 text-xs text-muted-foreground">{t.admin.healthBotTruncated}</p>
          ) : null}
          <div
            role="region"
            aria-label={t.admin.healthBotTitle}
            tabIndex={0}
            className="mt-4 max-h-96 overflow-auto rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
          >
            <table className="w-full text-left text-sm">
              <caption className="sr-only">{t.admin.healthBotTitle}</caption>
              <thead className="sticky top-0 bg-card text-muted-foreground">
                <tr>
                  <th scope="col" className={th}>
                    {t.admin.healthColHour}
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    {t.admin.healthColMessages}
                  </th>
                  <th scope="col" className={`${th} w-1/3`}>
                    <span className="sr-only">{t.admin.healthColMessages}</span>
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    {t.admin.healthColHandoff}
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    {t.admin.healthColInjection}
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    {t.admin.healthColRateLimited}
                  </th>
                </tr>
              </thead>
              <tbody>
                {[...bot.hours].reverse().map((h) => (
                  <tr key={h.hour} className="border-t border-border">
                    <th scope="row" className={`${td} font-mono text-xs font-normal`}>
                      {hourLabel(h.hour)}
                    </th>
                    <td className={`${td} text-right tabular-nums`}>{h.total}</td>
                    <td className={td} aria-hidden="true">
                      <div
                        className="h-2 rounded-sm bg-brass"
                        style={{
                          width: `${Math.round(((h.total + h.rateLimited) / peak) * 100)}%`,
                        }}
                      />
                    </td>
                    <td className={`${td} text-right tabular-nums`}>{h.handoff}</td>
                    <td className={`${td} text-right tabular-nums`}>{h.injection}</td>
                    <td className={`${td} text-right tabular-nums`}>{h.rateLimited}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
