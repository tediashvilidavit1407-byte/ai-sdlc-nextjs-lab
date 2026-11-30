import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { getProgramSlugs } from "@/lib/programs/queries";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await getProgramSlugs();
  const paths = ["", "/programs", ...slugs.map((slug) => `/programs/${slug}`)];

  return paths.flatMap((path) =>
    locales.map((lang) => ({
      url: `${BASE_URL}/${lang}${path}`,
      alternates: {
        languages: Object.fromEntries(locales.map((l) => [l, `${BASE_URL}/${l}${path}`])),
      },
    })),
  );
}
