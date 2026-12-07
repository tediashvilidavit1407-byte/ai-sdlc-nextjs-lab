"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentProfile } from "@/lib/auth/profile";
import { readLocale } from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/server";

export type HandledState = { status: "idle" | "done" | "error" };

const schema = z.object({ id: z.string().uuid(), handled: z.enum(["yes", "no"]) });

/** Admin marks a contact request handled (or open again). Checked here AND by RLS. */
export async function setContactHandled(
  _prev: HandledState,
  formData: FormData,
): Promise<HandledState> {
  const lang = readLocale(formData.get("lang"));
  const admin = await getCurrentProfile();
  if (!admin || admin.role !== "admin" || admin.status !== "approved") return { status: "error" };

  const parsed = schema.safeParse({ id: formData.get("id"), handled: formData.get("handled") });
  if (!parsed.success) return { status: "error" };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contact_requests")
    .update({ handled_at: parsed.data.handled === "yes" ? new Date().toISOString() : null })
    .eq("id", parsed.data.id)
    .select("id")
    .maybeSingle();
  if (error || !data) {
    console.error(`[admin] contact update failed: ${error?.message ?? "no row updated"}`);
    return { status: "error" };
  }
  revalidatePath(`/${lang}/admin/contacts`);
  return { status: "done" };
}
