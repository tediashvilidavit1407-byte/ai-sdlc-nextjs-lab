import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { getPrincipleSlugs } from "@/lib/principles/queries";
import { getModuleParams, getProgramSlugs } from "@/lib/programs/queries";
import { SITE_URL } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [programs, principles, modules] = await Promise.all([
    getProgramSlugs(),
    getPrincipleSlugs(),
    getModuleParams(),
  ]);
  const paths = [
    "",
    "/programs",
    ...programs.map((slug) => `/programs/${slug}`),
    ...modules.map((m) => `/programs/${m.slug}/modules/${m.module}`),
    "/principles",
    ...principles.map((slug) => `/principles/${slug}`),
    "/approach",
    "/formats",
    "/contact",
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
