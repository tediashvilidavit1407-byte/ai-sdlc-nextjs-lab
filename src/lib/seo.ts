import type { Metadata } from "next";
import { locales, type Locale } from "@/i18n/config";
import type { Crumb } from "@/components/site/page-hero";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);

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
    },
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
