import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, ViewTransition } from "react";
import { IBM_Plex_Mono, IBM_Plex_Sans, Noto_Sans_Georgian, Oswald } from "next/font/google";
import { hasLocale, locales } from "@/i18n/config";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { BotLauncher } from "@/components/bot/bot-launcher";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { getPage } from "@/lib/pages/queries";
import { currentYear, getSiteSettings } from "@/lib/site/settings";
import { OG_IMAGE, SITE_URL } from "@/lib/seo";
import { getDictionary } from "./dictionaries";
import "../globals.css";

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600"],
});

const notoGeorgian = Noto_Sans_Georgian({
  variable: "--font-noto-georgian",
  subsets: ["georgian"],
  weight: ["400", "500", "600", "700"],
});

const oswald = Oswald({
  variable: "--font-oswald",
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const [home, site] = await Promise.all([getPage(lang, "home"), getSiteSettings(lang)]);
  // Defaults only; every page sets its own title, description, canonical and hreflang.
  return {
    metadataBase: new URL(SITE_URL),
    title: home.seoTitle,
    description: home.seoDescription,
    applicationName: site.brandName,
    openGraph: { siteName: site.brandName, images: [{ ...OG_IMAGE, alt: site.brandName }] },
    twitter: { card: "summary_large_image", images: [OG_IMAGE.url] },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [t, site, year] = await Promise.all([
    getDictionary(lang),
    getSiteSettings(lang),
    currentYear(),
  ]);

  return (
    <html
      lang={lang}
      data-scroll-behavior="smooth"
      className={`${plexSans.variable} ${notoGeorgian.variable} ${oswald.variable} ${plexMono.variable} h-full scroll-smooth antialiased`}
    >
      <body className="grain flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded focus:bg-brass focus:px-3 focus:py-2 focus:text-ink"
        >
          {t.nav.skip}
        </a>
        <SiteHeader lang={lang} t={t} brandName={site.brandName} />
        <ViewTransition>{children}</ViewTransition>
        <SiteFooter lang={lang} t={t} site={site} year={year} />
        <Suspense fallback={null}>
          <BotLauncher lang={lang} t={t.bot} />
        </Suspense>
        {/* Real-user speed (ADR-0005): same-origin script, no cookies. Only on Vercel: elsewhere
            the script does not exist, and in development it would load from another host. */}
        {process.env.VERCEL === "1" ? <SpeedInsights /> : null}
      </body>
    </html>
  );
}
