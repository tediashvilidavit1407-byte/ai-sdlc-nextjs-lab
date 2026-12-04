import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/config";
import { supabaseUrl } from "@/lib/supabase/env";
import { publicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { toMediaItem, type MediaItem, type MediaRow, type Placement } from "./schema";

const SELECT =
  "id, storage_path, width, height, blur_data_url, program_id, media_translations(locale, alt, caption)";

/** Published photos for one placement (cached; refreshed when an admin changes media). */
export async function getMedia(locale: Locale, placement: Placement): Promise<MediaItem[]> {
  "use cache";
  cacheTag("media");
  cacheLife("hours");
  const { data, error } = await publicClient()
    .from("media")
    .select(SELECT)
    .eq("published", true)
    .eq("placement", placement)
    .order("sort_order")
    .order("created_at", { ascending: false })
    .limit(placement === "hero" ? 1 : 24);
  if (error) {
    // Before the media migration exists the site simply shows no photos.
    console.warn(`[media] not available: ${error.message}`);
    return [];
  }
  return (data as MediaRow[]).map((r) => toMediaItem(r, locale, supabaseUrl));
}

/** Cover photo per program id (first published `program` photo). */
export async function getProgramCovers(locale: Locale): Promise<Record<string, MediaItem>> {
  const items = await getMedia(locale, "program");
  const covers: Record<string, MediaItem> = {};
  for (const m of items) if (m.programId && !covers[m.programId]) covers[m.programId] = m;
  return covers;
}

export type AdminMedia = {
  id: string;
  src: string;
  width: number;
  height: number;
  blurDataUrl: string;
  placement: Placement;
  programId: string | null;
  sortOrder: number;
  published: boolean;
  createdAt: string;
  alt: Record<string, string>;
};

/** Every photo, for the admin media page (RLS: admins only see unpublished ones). */
export async function listAllMedia(): Promise<AdminMedia[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("media")
    .select(
      "id, storage_path, width, height, blur_data_url, placement, program_id, sort_order, published, created_at, media_translations(locale, alt)",
    )
    .order("placement")
    .order("sort_order")
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Failed to load media: ${error.message}`);
  return (data ?? []).map((r) => ({
    id: r.id,
    src: `${supabaseUrl}/storage/v1/object/public/site-media/${r.storage_path}`,
    width: r.width,
    height: r.height,
    blurDataUrl: r.blur_data_url,
    placement: r.placement as Placement,
    programId: r.program_id,
    sortOrder: r.sort_order,
    published: r.published,
    createdAt: r.created_at,
    alt: Object.fromEntries(
      ((r.media_translations ?? []) as { locale: string; alt: string }[]).map((t) => [
        t.locale,
        t.alt,
      ]),
    ),
  }));
}
