import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { getPrincipleSlugs } from "@/lib/principles/queries";
import { getProgramSlugs } from "@/lib/programs/queries";
import { SITE_URL } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Members-only module pages are intentionally not listed.
  const [programs, principles] = await Promise.all([getProgramSlugs(), getPrincipleSlugs()]);
  const paths = [
    "",
    "/programs",
    ...programs.map((slug) => `/programs/${slug}`),
    "/principles",
    ...principles.map((slug) => `/principles/${slug}`),
    "/approach",
    "/formats",
    "/contact",
    "/privacy",
  ];

  return paths.flatMap((path) =>
    locales.map((lang) => ({
      url: `${SITE_URL}/${lang}${path}`,
      alternates: {
        languages: Object.fromEntries(locales.map((l) => [l, `${SITE_URL}/${l}${path}`])),
      },
    })),
  );
}
