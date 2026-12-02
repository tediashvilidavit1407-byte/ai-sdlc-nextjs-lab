import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/config";
import { publicClient } from "@/lib/supabase/public";
import seed from "../../../supabase/seed/site_settings.json";

export type SiteSettings = {
  brandName: string;
  tagline: string;
  address: string | null;
  email: string | null;
  phone: string | null;
  coordinates: string | null;
  socials: Record<string, string>;
};

function fromSeed(locale: Locale): SiteSettings {
  const t = seed.translations[locale];
  return {
    brandName: t.brand_name,
    tagline: t.tagline,
    address: t.address,
    email: seed.email,
    phone: seed.phone,
    coordinates: seed.coordinates,
    socials: seed.socials as Record<string, string>,
  };
}

/** Site-wide settings (`site_settings` + per-language `site_settings_translations`). */
export async function getSiteSettings(locale: Locale): Promise<SiteSettings> {
  "use cache";
  cacheTag("site_settings");
  cacheLife("hours");

  const db = publicClient();
  const [settings, translation] = await Promise.all([
    db.from("site_settings").select("email, phone, coordinates, socials").maybeSingle(),
    db
      .from("site_settings_translations")
      .select("brand_name, tagline, address")
      .eq("locale", locale)
      .maybeSingle(),
  ]);
  if (settings.error || translation.error || !settings.data || !translation.data) {
    console.warn("[site_settings] not available; serving bundled seed content.");
    return fromSeed(locale);
  }
  return {
    brandName: translation.data.brand_name,
    tagline: translation.data.tagline,
    address: translation.data.address,
    email: settings.data.email,
    phone: settings.data.phone,
    coordinates: settings.data.coordinates,
    socials: (settings.data.socials ?? {}) as Record<string, string>,
  };
}

/** Current year for the copyright line (cached daily, so pages stay statically renderable). */
export async function currentYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
