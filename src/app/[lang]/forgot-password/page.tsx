import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { hasLocale } from "@/i18n/config";
import { getSiteSettings } from "@/lib/site/settings";
import { getDictionary } from "../dictionaries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/forgot-password">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const [t, site] = await Promise.all([getDictionary(lang), getSiteSettings(lang)]);
  return { title: `${t.auth.forgotTitle} | ${site.brandName}`, robots: { index: false } };
}

export default async function ForgotPasswordPage({
  params,
  searchParams,
}: PageProps<"/[lang]/forgot-password">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);

  return (
    <AuthShell
      title={t.auth.forgotTitle}
      subtitle={t.auth.forgotSubtitle}
      footer={
        <Link href={`/${lang}/login`} className="font-medium text-brass hover:underline">
          {t.auth.backToLogin}
        </Link>
      }
    >
      <Suspense fallback={null}>
        <ExpiredNotice text={t.auth.resetExpired} searchParams={searchParams} />
      </Suspense>
      <AuthForm mode="forgot" lang={lang} t={t.auth} />
    </AuthShell>
  );
}

async function ExpiredNotice({
  text,
  searchParams,
}: {
  text: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  if (sp.error !== "expired") return null;
  return (
    <p
      role="alert"
      className="mb-4 rounded-sm border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
    >
      {text}
    </p>
  );
}
