import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";
import { AdminNav } from "@/components/admin/admin-nav";
import { ContactHandledForm } from "@/components/admin/contact-handled-form";
import { PageLoading } from "@/components/site/page-loading";
import { hasLocale, type Locale } from "@/i18n/config";
import { requireAdmin } from "@/lib/auth/profile";
import {
  CONTACT_FILTERS,
  listContactRequests,
  type ContactFilter,
} from "@/lib/admin/contact-queries";
import { getDictionary, type Dictionary } from "../../dictionaries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/admin/contacts">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = await getDictionary(lang);
  return { title: t.admin.contacts, robots: { index: false, follow: false } };
}

/** Admin inbox: requests sent through the contact form. Admins only (also enforced by RLS). */
export default async function AdminContactsPage({
  params,
  searchParams,
}: PageProps<"/[lang]/admin/contacts">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);
  return (
    <Suspense fallback={<PageLoading />}>
      <ContactsContent lang={lang} t={t} searchParams={searchParams} />
    </Suspense>
  );
}

async function ContactsContent({
  lang,
  t,
  searchParams,
}: {
  lang: Locale;
  t: Dictionary;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin(lang);
  const sp = await searchParams;
  const filter = (CONTACT_FILTERS as readonly string[]).includes(String(sp.status))
    ? (sp.status as ContactFilter)
    : "open";
  const items = await listContactRequests(filter);
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" });
  const label: Record<ContactFilter, string> = {
    open: t.admin.contactOpen,
    handled: t.admin.contactHandled,
    all: t.admin.filterAll,
  };
  const texts = t.admin as unknown as Record<string, string>;

  return (
    <main id="main" className="flex-1">
      <div className="mx-auto max-w-6xl px-5 py-12">
        <h1 className="font-heading text-3xl font-semibold">{t.admin.title}</h1>
        <AdminNav
          lang={lang}
          current="contacts"
          labels={{
            users: t.admin.users,
            photos: t.admin.photos,
            contacts: t.admin.contacts,
            bot: t.admin.bot,
          }}
        />
        <h2 className="mt-8 font-heading text-xl font-semibold">{t.admin.contacts}</h2>

        <nav aria-label={t.admin.contacts} className="mt-4 flex flex-wrap gap-2">
          {CONTACT_FILTERS.map((f) => (
            <Link
              key={f}
              href={`/${lang}/admin/contacts?status=${f}`}
              aria-current={f === filter ? "page" : undefined}
              className={cn(
                "rounded-sm border px-3 py-1.5 text-sm",
                f === filter
                  ? "border-brass bg-brass/15 text-foreground"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {label[f]}
            </Link>
          ))}
        </nav>

        {items.length === 0 ? (
          <p className="mt-8 rounded-sm border border-border bg-card p-6 text-muted-foreground">
            {t.admin.contactEmpty}
          </p>
        ) : (
          <ul className="mt-6 grid gap-4">
            {items.map((c) => (
              <li key={c.id} className="rounded-sm border border-border bg-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{c.fullName}</p>
                    <a
                      href={`mailto:${c.email}`}
                      className="text-sm break-all text-brass hover:underline"
                    >
                      {c.email}
                    </a>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">
                    <p>{date.format(new Date(c.createdAt))}</p>
                    {c.handledAt ? (
                      <p className="text-brass">
                        {t.admin.contactHandled}: {date.format(new Date(c.handledAt))}
                      </p>
                    ) : null}
                  </div>
                </div>
                <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                  {c.organization ? (
                    <>
                      <dt className="text-muted-foreground">{t.roles.organizationName}</dt>
                      <dd>{c.organization}</dd>
                    </>
                  ) : null}
                  {c.programSlug ? (
                    <>
                      <dt className="text-muted-foreground">{t.admin.program}</dt>
                      <dd>{c.programSlug}</dd>
                    </>
                  ) : null}
                  <dt className="text-muted-foreground">{t.admin.contactLanguage}</dt>
                  <dd className="uppercase">{c.locale}</dd>
                </dl>
                <p className="mt-3 text-sm whitespace-pre-wrap">{c.message}</p>
                <div className="mt-4 border-t border-border pt-3">
                  <ContactHandledForm
                    lang={lang}
                    id={c.id}
                    handled={Boolean(c.handledAt)}
                    t={texts}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
