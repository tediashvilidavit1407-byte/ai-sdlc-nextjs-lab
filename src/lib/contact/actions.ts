"use server";

import { readLocale } from "@/lib/auth/validation";
import { createAdminClient } from "@/lib/supabase/admin";
import { classifyContact } from "./classify";
import { isMissingColumnError } from "./triage-columns";
import { contactFieldErrors, contactSchema, type ContactFormState } from "./validation";

/** Stores a contact request after validation and the honeypot, through the server (service role). */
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

  // SEC-002: insert through the server (service role); the public API no longer accepts it.
  const locale = readLocale(formData.get("lang"));
  const triage = classifyContact({
    message: parsed.data.message,
    organization: parsed.data.organization,
    programSlug: parsed.data.program,
    locale,
  });
  const row = {
    full_name: parsed.data.name,
    organization: parsed.data.organization,
    email: parsed.data.email,
    message: parsed.data.message,
    program_slug: parsed.data.program,
    locale,
  };
  const db = createAdminClient();
  let { error } = await db.from("contact_requests").insert({
    ...row,
    category: triage.category,
    priority: triage.priority,
    detected_lang: triage.detectedLang,
  });
  if (error && isMissingColumnError(error)) {
    // The triage migration is not applied yet: keep the form working without the triage fields.
    console.warn("[contact] triage columns missing, storing without triage (apply the migration)");
    ({ error } = await db.from("contact_requests").insert(row));
  }
  if (error) {
    console.error(`[contact] insert failed: ${error.message}`);
    return { status: "error", message: "errorGeneric", values };
  }
  return { status: "success" };
}
