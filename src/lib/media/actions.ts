"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { locales } from "@/i18n/config";
import { getCurrentProfile } from "@/lib/auth/profile";
import { readLocale } from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/server";
import { MEDIA_MAX_BYTES, processImage, sniffImage } from "./process";
import { PLACEMENTS } from "./schema";

export type MediaActionState = {
  status: "idle" | "done" | "error";
  message?: "tooLarge" | "badType" | "error";
};

async function adminOrNull() {
  const p = await getCurrentProfile();
  return p && p.role === "admin" && p.status === "approved" ? p : null;
}

function refresh(lang: string) {
  updateTag("media");
  revalidatePath(`/${lang}/admin/media`);
}

/**
 * Upload ONE photo (the client sends several files one after another).
 * Authorisation: checked here and by RLS / storage policies (public.is_admin()).
 */
export async function uploadMedia(
  _prev: MediaActionState,
  formData: FormData,
): Promise<MediaActionState> {
  const lang = readLocale(formData.get("lang"));
  const admin = await adminOrNull();
  if (!admin) return { status: "error", message: "error" };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { status: "error", message: "badType" };
  if (file.size > MEDIA_MAX_BYTES) return { status: "error", message: "tooLarge" };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!sniffImage(bytes)) return { status: "error", message: "badType" };

  let img;
  try {
    img = await processImage(bytes);
  } catch {
    return { status: "error", message: "badType" };
  }

  const supabase = await createClient();
  const path = `${new Date().getFullYear()}/${randomUUID()}.webp`;
  const up = await supabase.storage
    .from("site-media")
    .upload(path, img.webp, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
  if (up.error) {
    console.error(`[media] upload failed: ${up.error.message}`);
    return { status: "error", message: "error" };
  }

  const { data: row, error } = await supabase
    .from("media")
    .insert({
      storage_path: path,
      width: img.width,
      height: img.height,
      blur_data_url: img.blurDataUrl,
      placement: "gallery",
      published: false,
      uploaded_by: admin.id,
    })
    .select("id")
    .single();
  if (error || !row) {
    console.error(`[media] insert failed: ${error?.message}`);
    await supabase.storage.from("site-media").remove([path]);
    return { status: "error", message: "error" };
  }
  await supabase
    .from("media_translations")
    .insert(locales.map((locale) => ({ media_id: row.id, locale, alt: "" })));

  refresh(lang);
  return { status: "done" };
}

const updateSchema = z.object({
  id: z.string().uuid(),
  placement: z.enum(PLACEMENTS),
  programId: z
    .string()
    .uuid()
    .or(z.literal(""))
    .transform((v) => v || null),
  sortOrder: z.coerce.number().int().min(0).max(9999),
  published: z.boolean(),
  alt_ka: z.string().trim().max(200),
  alt_en: z.string().trim().max(200),
  alt_ru: z.string().trim().max(200),
});

/** Edit placement, order, visibility and the alt text (per language) of one photo. */
export async function updateMedia(
  _prev: MediaActionState,
  formData: FormData,
): Promise<MediaActionState> {
  const lang = readLocale(formData.get("lang"));
  if (!(await adminOrNull())) return { status: "error", message: "error" };
  const parsed = updateSchema.safeParse({
    id: formData.get("id"),
    placement: formData.get("placement"),
    programId: String(formData.get("programId") ?? ""),
    sortOrder: formData.get("sortOrder") ?? 0,
    published: formData.get("published") === "on",
    alt_ka: String(formData.get("alt_ka") ?? ""),
    alt_en: String(formData.get("alt_en") ?? ""),
    alt_ru: String(formData.get("alt_ru") ?? ""),
  });
  if (!parsed.success) return { status: "error", message: "error" };
  const d = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase
    .from("media")
    .update({
      placement: d.placement,
      program_id: d.placement === "program" ? d.programId : null,
      sort_order: d.sortOrder,
      published: d.published,
      updated_at: new Date().toISOString(),
    })
    .eq("id", d.id);
  const tr = await supabase.from("media_translations").upsert(
    locales.map((locale) => ({ media_id: d.id, locale, alt: d[`alt_${locale}`] })),
    { onConflict: "media_id,locale" },
  );
  if (error || tr.error) {
    console.error(`[media] update failed: ${error?.message ?? tr.error?.message}`);
    return { status: "error", message: "error" };
  }
  refresh(lang);
  return { status: "done" };
}

/** Delete a photo: the database row and the file. */
export async function deleteMedia(
  _prev: MediaActionState,
  formData: FormData,
): Promise<MediaActionState> {
  const lang = readLocale(formData.get("lang"));
  if (!(await adminOrNull())) return { status: "error", message: "error" };
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return { status: "error", message: "error" };

  const supabase = await createClient();
  const { data: row } = await supabase
    .from("media")
    .delete()
    .eq("id", id.data)
    .select("storage_path")
    .maybeSingle();
  if (!row) return { status: "error", message: "error" };
  await supabase.storage.from("site-media").remove([row.storage_path]);
  refresh(lang);
  return { status: "done" };
}
