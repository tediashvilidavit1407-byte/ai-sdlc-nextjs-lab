import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { hasLocale, type Locale } from "@/i18n/config";
import { safeNextPath } from "@/lib/auth/validation";
import { getSiteSettings } from "@/lib/site/settings";
import { getDictionary, type Dictionary } from "../dictionaries";

export async function generateMetadata({ params }: PageProps<"/[lang]/login">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const [t, site] = await Promise.all([getDictionary(lang), getSiteSettings(lang)]);
  return { title: `${t.auth.loginTitle} | ${site.brandName}`, robots: { index: false } };
}

export default async function LoginPage({ params, searchParams }: PageProps<"/[lang]/login">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);

  return (
    <AuthShell
      title={t.auth.loginTitle}
      subtitle={t.auth.loginSubtitle}
      footer={
        <>
          {t.auth.noAccount}{" "}
          <Link href={`/${lang}/register`} className="font-medium text-brass hover:underline">
            {t.auth.register}
          </Link>
        </>
      }
    >
      <Suspense fallback={<AuthForm mode="login" lang={lang} t={t.auth} />}>
        <LoginForm lang={lang} t={t} searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

/** Reads ?next= and ?error= (request-time data) inside a Suspense boundary. */
async function LoginForm({
  lang,
  t,
  searchParams,
}: {
  lang: Locale;
  t: Dictionary;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const next = safeNextPath(sp.next, `/${lang}/account`);
  return (
    <>
      {sp.error === "confirm" ? (
        <p
          role="alert"
          className="mb-4 rounded-sm border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {t.auth.confirmFailed}
        </p>
      ) : null}
      <AuthForm mode="login" lang={lang} next={next} t={t.auth} />
    </>
  );
}
