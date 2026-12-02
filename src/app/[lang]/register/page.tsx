import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { hasLocale, type Locale } from "@/i18n/config";
import { safeNextPath } from "@/lib/auth/validation";
import { getSiteSettings } from "@/lib/site/settings";
import { getDictionary } from "../dictionaries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/register">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const [t, site] = await Promise.all([getDictionary(lang), getSiteSettings(lang)]);
  return { title: `${t.auth.registerTitle} | ${site.brandName}`, robots: { index: false } };
}

export default async function RegisterPage({
  params,
  searchParams,
}: PageProps<"/[lang]/register">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);

  return (
    <AuthShell
      title={t.auth.registerTitle}
      subtitle={t.auth.registerSubtitle}
      footer={
        <>
          {t.auth.haveAccount}{" "}
          <Link href={`/${lang}/login`} className="font-medium text-brass hover:underline">
            {t.auth.login}
          </Link>
        </>
      }
    >
      <Suspense fallback={<AuthForm mode="register" lang={lang} t={t.auth} />}>
        <RegisterForm lang={lang} t={t.auth} searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

/** Reads ?next= (where to return after confirming the email) inside a Suspense boundary. */
async function RegisterForm({
  lang,
  t,
  searchParams,
}: {
  lang: Locale;
  t: Record<string, string>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const next = safeNextPath(sp.next, `/${lang}/account`);
  return <AuthForm mode="register" lang={lang} next={next} t={t} />;
}
