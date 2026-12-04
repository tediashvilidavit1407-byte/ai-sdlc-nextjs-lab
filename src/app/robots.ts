import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/auth/",
        ...locales.flatMap((l) => [
          `/${l}/account`,
          `/${l}/login`,
          `/${l}/register`,
          `/${l}/forgot-password`,
          `/${l}/reset-password`,
          `/${l}/programs/*/modules/`,
          `/${l}/admin`,
        ]),
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
