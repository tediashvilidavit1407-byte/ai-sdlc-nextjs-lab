import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { hasLocale, type Locale } from "@/i18n/config";
import { signOut } from "@/lib/auth/actions";
import { createClient } from "@/lib/supabase/server";
import { getSiteSettings } from "@/lib/site/settings";
import { getDictionary, type Dictionary } from "../dictionaries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/account">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const [t, site] = await Promise.all([getDictionary(lang), getSiteSettings(lang)]);
  return { title: `${t.auth.accountTitle} | ${site.brandName}`, robots: { index: false } };
}

export default async function AccountPage({ params }: PageProps<"/[lang]/account">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);

  return (
    <main id="main" className="flex-1">
      <div className="mx-auto max-w-3xl px-5 py-16 sm:py-24">
        <h1 className="font-heading text-3xl font-semibold sm:text-4xl">{t.auth.accountTitle}</h1>
        <Suspense fallback={<div className="mt-8 h-40 animate-pulse rounded-sm bg-card" />}>
          <AccountDetails lang={lang} t={t} />
        </Suspense>
      </div>
    </main>
  );
}

/** Request-time: reads the session cookie and sends guests to the login page. */
async function AccountDetails({ lang, t }: { lang: Locale; t: Dictionary }) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) redirect(`/${lang}/login?next=/${lang}/account`);

  const name = (user.user_metadata?.full_name as string | undefined) ?? user.email;
  const since = new Intl.DateTimeFormat(lang, { dateStyle: "long" }).format(
    new Date(user.created_at),
  );

  return (
    <div className="mt-8 rounded-sm border border-border bg-card p-7">
      <div className="flex items-center gap-4">
        <span className="grid size-12 place-items-center rounded-full border border-brass/50 bg-olive/60 text-brass">
          <UserRound className="size-6" aria-hidden="true" />
        </span>
        <p className="font-heading text-xl font-semibold">
          {t.auth.accountWelcome}, {name}
        </p>
      </div>
      <dl className="mt-6 grid gap-4 border-t border-border pt-6 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">{t.auth.accountEmail}</dt>
          <dd className="mt-1 text-sm font-medium">{user.email}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">{t.auth.accountSince}</dt>
          <dd className="mt-1 text-sm font-medium">{since}</dd>
        </div>
      </dl>
      <form action={signOut} className="mt-8">
        <input type="hidden" name="lang" value={lang} />
        <button
          type="submit"
          className={cn(buttonVariants({ variant: "outline", size: "lg" }), "rounded-md px-4")}
        >
          {t.auth.logout}
        </button>
      </form>
    </div>
  );
}
