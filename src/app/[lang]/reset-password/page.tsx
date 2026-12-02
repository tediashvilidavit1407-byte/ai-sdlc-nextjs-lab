import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { hasLocale, type Locale } from "@/i18n/config";
import { getSessionUser } from "@/lib/auth/session";
import { getSiteSettings } from "@/lib/site/settings";
import { getDictionary, type Dictionary } from "../dictionaries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/reset-password">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const [t, site] = await Promise.all([getDictionary(lang), getSiteSettings(lang)]);
  return { title: `${t.auth.resetTitle} | ${site.brandName}`, robots: { index: false } };
}

/** Reached from the recovery email via /auth/confirm, which signs the user in first. */
export default async function ResetPasswordPage({ params }: PageProps<"/[lang]/reset-password">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);

  return (
    <AuthShell title={t.auth.resetTitle} subtitle={t.auth.resetSubtitle} footer={null}>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-sm bg-background/40" />}>
        <ResetForm lang={lang} t={t} />
      </Suspense>
    </AuthShell>
  );
}

async function ResetForm({ lang, t }: { lang: Locale; t: Dictionary }) {
  const user = await getSessionUser();
  if (!user) redirect(`/${lang}/forgot-password?error=expired`);
  return <AuthForm mode="reset" lang={lang} t={t.auth} />;
}
