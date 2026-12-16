import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { PageLoading } from "@/components/site/page-loading";
import { hasLocale, type Locale } from "@/i18n/config";
import { requireAdmin } from "@/lib/auth/profile";
import { getAdminNavCounts } from "@/lib/admin/nav";
import { getBotStats } from "@/lib/bot/stats";
import type { BotStats } from "@/lib/bot/stats-summary";
import { getDictionary, type Dictionary } from "../../dictionaries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/admin/bot">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = await getDictionary(lang);
  return { title: t.admin.botTitle, robots: { index: false, follow: false } };
}

/** Anonymous site bot statistics, last 30 days. Admins only (also enforced by RLS). */
export default async function AdminBotPage({ params }: PageProps<"/[lang]/admin/bot">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);
  return (
    <Suspense fallback={<PageLoading />}>
      <BotContent lang={lang} t={t} />
    </Suspense>
  );
}

async function BotContent({ lang, t }: { lang: Locale; t: Dictionary }) {
  await requireAdmin(lang);
  const [stats, { openContacts, recentErrors }] = await Promise.all([
    getBotStats(),
    getAdminNavCounts(),
  ]);
  const percent = new Intl.NumberFormat(lang, { style: "percent", maximumFractionDigits: 0 });
  const routeLabel: Record<string, string> = {
    rule: t.admin.botRouteRule,
    llm: t.admin.botRouteLlm,
    handoff: t.admin.botRouteHandoff,
  };

  return (
    <main id="main" className="flex-1">
      <div className="mx-auto max-w-6xl px-5 py-12">
        <h1 className="font-heading text-3xl font-semibold">{t.admin.title}</h1>
        <AdminNav
          lang={lang}
          current="bot"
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
        <h2 className="mt-8 font-heading text-xl font-semibold">{t.admin.botTitle}</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">{t.admin.botIntro}</p>

        {stats.total === 0 ? (
          <p className="mt-8 rounded-sm border border-border bg-card p-6 text-muted-foreground">
            {t.admin.botEmpty}
          </p>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="rounded-sm border border-border bg-card p-5 lg:col-span-2">
              <p className="text-sm text-muted-foreground">{t.admin.botTotal}</p>
              <p className="mt-1 font-heading text-4xl font-semibold">{stats.total}</p>
            </div>
            <StatsTable
              title={t.admin.botByRoute}
              first={t.admin.botByRoute}
              t={t}
              rows={stats.byRoute.map((r) => ({ ...r, label: routeLabel[r.key] ?? r.key }))}
              percent={percent}
            />
            <StatsTable
              title={t.admin.botByLocale}
              first={t.admin.botByLocale}
              t={t}
              rows={stats.byLocale.map((r) => ({ ...r, label: r.key.toUpperCase() }))}
              percent={percent}
            />
            <div className="lg:col-span-2">
              <StatsTable
                title={t.admin.botByIntent}
                first={t.admin.botIntent}
                t={t}
                rows={intentRows(stats)}
                percent={percent}
              />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

const intentRows = (stats: BotStats) => stats.byIntent.map((r) => ({ ...r, label: r.key }));

function StatsTable({
  title,
  first,
  t,
  rows,
  percent,
}: {
  title: string;
  first: string;
  t: Dictionary;
  rows: { key: string; label: string; count: number; share: number }[];
  percent: Intl.NumberFormat;
}) {
  return (
    <section className="rounded-sm border border-border bg-card p-5">
      <h3 className="font-heading text-lg font-semibold">{title}</h3>
      <table className="mt-3 w-full text-left text-sm">
        <thead className="text-muted-foreground">
          <tr>
            <th scope="col" className="py-1.5 pr-3 font-medium">
              {first}
            </th>
            <th scope="col" className="px-3 py-1.5 text-right font-medium">
              {t.admin.botCount}
            </th>
            <th scope="col" className="py-1.5 pl-3 text-right font-medium">
              {t.admin.botShare}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-t border-border">
              <td className="py-1.5 pr-3">{r.label}</td>
              <td className="px-3 py-1.5 text-right tabular-nums">{r.count}</td>
              <td className="py-1.5 pl-3 text-right tabular-nums">{percent.format(r.share)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
