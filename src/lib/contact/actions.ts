"use server";

import { readLocale } from "@/lib/auth/validation";
import { publicClient } from "@/lib/supabase/public";
import { contactFieldErrors, contactSchema, type ContactFormState } from "./validation";

/** Stores a contact request. Uses the public key: RLS allows insert only, never read. */
export async function submitContact(
  _prev: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  // Honeypot: real users never fill this hidden field.
  if (String(formData.get("website") ?? "") !== "") return { status: "success" };

  const values = {
    name: String(formData.get("name") ?? ""),
    organization: String(formData.get("organization") ?? ""),
    email: String(formData.get("email") ?? ""),
    message: String(formData.get("message") ?? ""),
    program: String(formData.get("program") ?? ""),
  };
  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) {
    return {
      status: "error",
      message: "errorFields",
      fieldErrors: contactFieldErrors(parsed.error),
      values,
    };
  }

  const { error } = await publicClient()
    .from("contact_requests")
    .insert({
      full_name: parsed.data.name,
      organization: parsed.data.organization,
      email: parsed.data.email,
      message: parsed.data.message,
      program_slug: parsed.data.program,
      locale: readLocale(formData.get("lang")),
    });
  if (error) {
    console.error(`[contact] insert failed: ${error.message}`);
    return { status: "error", message: "errorGeneric", values };
  }
  return { status: "success" };
}
