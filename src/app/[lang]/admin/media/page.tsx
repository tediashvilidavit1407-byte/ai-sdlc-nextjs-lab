import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { MediaEditor } from "@/components/admin/media-editor";
import { MediaUploader } from "@/components/admin/media-uploader";
import { PageLoading } from "@/components/site/page-loading";
import { hasLocale, type Locale } from "@/i18n/config";
import { requireAdmin } from "@/lib/auth/profile";
import { getAdminNavCounts } from "@/lib/admin/nav";
import { listAllMedia } from "@/lib/media/queries";
import { getProgramCards } from "@/lib/programs/queries";
import { getDictionary, type Dictionary } from "../../dictionaries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/admin/media">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = await getDictionary(lang);
  return { title: t.admin.mediaTitle, robots: { index: false, follow: false } };
}

/** Admin: upload and manage site photos (spec 008). */
export default async function AdminMediaPage({ params }: PageProps<"/[lang]/admin/media">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);
  return (
    <Suspense fallback={<PageLoading />}>
      <MediaContent lang={lang} t={t} />
    </Suspense>
  );
}

async function MediaContent({ lang, t }: { lang: Locale; t: Dictionary }) {
  await requireAdmin(lang);
  const [items, programs, { openContacts, recentErrors }] = await Promise.all([
    listAllMedia(),
    getProgramCards(lang),
    getAdminNavCounts(),
  ]);
  const texts = t.admin as unknown as Record<string, string>;

  return (
    <main id="main" className="flex-1">
      <div className="mx-auto max-w-6xl px-5 py-12">
        <h1 className="font-heading text-3xl font-semibold">{t.admin.title}</h1>
        <AdminNav
          lang={lang}
          current="media"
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
        <h2 className="mt-8 font-heading text-xl font-semibold">{t.admin.mediaTitle}</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">{t.admin.mediaIntro}</p>
        <MediaUploader lang={lang} t={texts} />

        {items.length === 0 ? (
          <p className="mt-8 rounded-sm border border-border bg-card p-6 text-muted-foreground">
            {t.admin.mediaEmpty}
          </p>
        ) : (
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <MediaEditor
                key={item.id}
                lang={lang}
                item={item}
                programs={programs.map((p) => ({ id: p.id, title: p.title }))}
                t={texts}
                placementNames={t.admin.placementNames}
              />
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
