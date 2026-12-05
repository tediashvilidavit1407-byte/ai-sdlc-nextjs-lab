import type { Metadata } from "next";
import { locales, type Locale } from "@/i18n/config";
import type { Crumb } from "@/components/site/page-hero";

/**
 * Public origin used for canonical URLs, Open Graph, sitemap and JSON-LD.
 * Order: explicit NEXT_PUBLIC_SITE_URL, then Vercel's production domain (set automatically
 * at build time on Vercel), then localhost for local development.
 */
const vercelProductionUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : undefined;

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  vercelProductionUrl ??
  "http://localhost:3000"
).replace(/\/$/, "");

/** Social preview image (1200x630) served from /public; shared by every page. */
export const OG_IMAGE = { url: "/og.jpg", width: 1200, height: 630 } as const;

const ogLocale: Record<Locale, string> = { ka: "ka_GE", en: "en_US", ru: "ru_RU" };

/** Canonical URL, hreflang alternates (incl. x-default) and Open Graph for a localized path. */
export function pageMetadata({
  lang,
  path,
  title,
  description,
  type = "website",
}: {
  lang: Locale;
  /** Path after the locale, starting with "/" or empty for the home page. */
  path: string;
  title: string;
  description: string;
  type?: "website" | "article";
}): Metadata {
  return {
    title,
    description,
    alternates: {
      canonical: `/${lang}${path}`,
      languages: {
        ...Object.fromEntries(locales.map((l) => [l, `/${l}${path}`])),
        "x-default": `/ka${path}`,
      },
    },
    openGraph: {
      title,
      description,
      type,
      url: `/${lang}${path}`,
      locale: ogLocale[lang],
      alternateLocale: locales.filter((l) => l !== lang).map((l) => ogLocale[l]),
      images: [{ ...OG_IMAGE, alt: title }],
    },
    twitter: { card: "summary_large_image", images: [OG_IMAGE.url] },
  };
}

/** schema.org BreadcrumbList for the given crumbs (links resolved against SITE_URL). */
export function breadcrumbJsonLd(crumbs: Crumb[], currentPath: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      item: `${SITE_URL}${c.href ?? currentPath}`,
    })),
  };
}
