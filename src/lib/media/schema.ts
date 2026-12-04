import type { Locale } from "@/i18n/config";

export const PLACEMENTS = ["hero", "gallery", "program"] as const;
export type Placement = (typeof PLACEMENTS)[number];

export type MediaItem = {
  id: string;
  src: string;
  width: number;
  height: number;
  blurDataUrl: string;
  alt: string;
  caption: string | null;
  programId: string | null;
};

export type MediaRow = {
  id: string;
  storage_path: string;
  width: number;
  height: number;
  blur_data_url: string;
  program_id: string | null;
  media_translations: { locale: string; alt: string; caption: string | null }[] | null;
};

export function publicUrl(supabaseUrl: string, path: string) {
  return `${supabaseUrl}/storage/v1/object/public/site-media/${path}`;
}

export function toMediaItem(row: MediaRow, locale: Locale, supabaseUrl: string): MediaItem {
  const tr = row.media_translations ?? [];
  const t = tr.find((x) => x.locale === locale) ?? tr.find((x) => x.alt) ?? null;
  return {
    id: row.id,
    src: publicUrl(supabaseUrl, row.storage_path),
    width: row.width,
    height: row.height,
    blurDataUrl: row.blur_data_url,
    alt: t?.alt ?? "",
    caption: t?.caption ?? null,
    programId: row.program_id,
  };
}
