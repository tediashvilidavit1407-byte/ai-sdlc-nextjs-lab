"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { AuthError } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { checkIdCard } from "./id-card";
import { stripIdCardMetadata } from "./id-card-image";
import { REGISTRATION_OPEN } from "./registration";
import {
  forgotSchema,
  generalFieldsSchema,
  militaryFieldsSchema,
  readLocale,
  resetSchema,
  safeNextPath,
  signInSchema,
  signUpSchema,
  toFieldErrors,
  type AuthFormState,
  type AuthMessageKey,
} from "./validation";

/** Base URL for links in auth emails. Supabase only accepts URLs on its redirect allow-list. */
async function siteOrigin(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  return h.get("origin") ?? `http://${h.get("host") ?? "localhost:3000"}`;
}

/** Maps Supabase Auth errors to generic, non-revealing messages. */
function authMessage(error: AuthError, fallback: AuthMessageKey): AuthMessageKey {
  if (error.status === 429 || error.code === "over_request_rate_limit") return "errorRateLimit";
  if (error.code === "weak_password") return "errorWeak";
  return fallback;
}

/** Hidden field that only bots fill in. */
const isBot = (formData: FormData) => String(formData.get("website") ?? "") !== "";

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const lang = readLocale(formData.get("lang"));
  const email = String(formData.get("email") ?? "");
  const parsed = signInSchema.safeParse({ email, password: formData.get("password") });
  if (!parsed.success) {
    return {
      status: "error",
      message: "errorFields",
      fieldErrors: toFieldErrors(parsed.error),
      values: { email },
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    // Same message for unknown email and wrong password: no account enumeration.
    const message =
      error.code === "email_not_confirmed"
        ? "errorEmailNotConfirmed"
        : authMessage(error, "errorInvalid");
    return { status: "error", message, values: { email } };
  }

  redirect(safeNextPath(formData.get("next"), `/${lang}/account`));
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const lang = readLocale(formData.get("lang"));
  if (!REGISTRATION_OPEN) return { status: "error", message: "errorRegistrationClosed" };
  if (isBot(formData)) return { status: "received" };

  const str = (k: string) => String(formData.get(k) ?? "");
  const accountType = str("accountType") === "military" ? "military" : "general";
  const values: Record<string, string> = {
    name: str("name"),
    email: str("email"),
    accountType,
    accountKind: str("accountKind") === "organization" ? "organization" : "individual",
    organizationName: str("organizationName"),
    contactPosition: str("contactPosition"),
    phone: str("phone"),
    rank: str("rank"),
    unit: str("unit"),
    position: str("position"),
    serviceEmail: str("serviceEmail"),
  };

  // 1. Validate everything before creating anything.
  const base = signUpSchema.safeParse({
    name: values.name,
    email: values.email,
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  const extra =
    accountType === "military"
      ? militaryFieldsSchema.safeParse(values)
      : generalFieldsSchema.safeParse(values);
  // The ID photo is optional: an untouched file input arrives as an empty file.
  const upload = formData.get("idCard");
  const hasPhoto = upload !== null && typeof upload !== "string" && upload.size > 0;
  const idCard = accountType === "military" && hasPhoto ? await checkIdCard(upload) : null;
  // PII-002: keep no EXIF/GPS metadata. A file that cannot be decoded counts as invalid.
  const idCardJpeg = idCard?.ok ? await stripIdCardMetadata(idCard.bytes).catch(() => null) : null;
  const idCardBad = idCard !== null && (!idCard.ok || !idCardJpeg);

  const fieldErrors = {
    ...(base.success ? {} : toFieldErrors(base.error)),
    ...(extra.success ? {} : toFieldErrors(extra.error)),
    ...(idCardBad ? { idCard: "errorIdCard" as const } : {}),
  };
  if (!base.success || !extra.success || idCardBad) {
    return { status: "error", message: "errorFields", fieldErrors, values };
  }

  // 2. Create the account. Role metadata is only a request: the database trigger accepts
  //    'general' or 'military' and never 'admin'; every account starts as 'pending'.
  const ext = extra.data as Record<string, string | null>;
  const next = safeNextPath(formData.get("next"), `/${lang}/account`);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: base.data.email,
    password: base.data.password,
    options: {
      data: {
        full_name: base.data.name,
        locale: lang,
        account_type: accountType,
        account_kind: accountType === "general" ? ext.accountKind : null,
        organization_name: ext.organizationName ?? null,
        contact_position: ext.contactPosition ?? null,
        phone: ext.phone ?? null,
      },
      emailRedirectTo: `${await siteOrigin()}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });

  // SEC-003: an existing address gets the same answer as a new one (no account enumeration).
  if (error) {
    if (error.code === "user_already_exists") return { status: "received" };
    const message =
      error.code === "signup_disabled"
        ? "errorRegistrationClosed"
        : authMessage(error, "errorGeneric");
    return { status: "error", message, values };
  }
  // With email confirmation on, an existing address comes back as a user without identities.
  if (!data.user || data.user.identities?.length === 0) return { status: "received" };

  // 3. Military verification: store the service details in military_profiles (server-side,
  //    service role; only admins can read them) and the ID card photo, if the person sent one,
  //    in the private bucket.
  if (accountType === "military") {
    const admin = createAdminClient();
    const userId = data.user.id;
    const path = idCardJpeg ? `${userId}/id-card-${crypto.randomUUID()}.jpg` : null;
    let failure: { message: string } | null =
      path && idCardJpeg
        ? (
            await admin.storage
              .from("military-ids")
              .upload(path, idCardJpeg, { contentType: "image/jpeg", upsert: false })
          ).error
        : null;
    failure ??= (
      await admin.from("military_profiles").insert({
        user_id: userId,
        rank: ext.rank,
        unit: ext.unit,
        position: ext.position,
        service_email: ext.serviceEmail,
        id_card_path: path,
      })
    ).error;
    if (failure) {
      console.error(`[signup] military verification failed: ${failure.message}`);
      if (path) await admin.storage.from("military-ids").remove([path]);
      await admin.auth.admin.deleteUser(userId); // no half-registered accounts
      return { status: "error", message: "errorGeneric", values };
    }
  }

  // SEC-003: no automatic sign-in after registration; every account waits for approval.
  if (data.session) await supabase.auth.signOut();
  return { status: "received" };
}

/** Sends a password-reset link. Always reports success so emails cannot be enumerated. */
export async function requestPasswordReset(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const lang = readLocale(formData.get("lang"));
  if (isBot(formData)) return { status: "sent" };

  const email = String(formData.get("email") ?? "");
  const parsed = forgotSchema.safeParse({ email });
  if (!parsed.success) {
    return {
      status: "error",
      message: "errorFields",
      fieldErrors: toFieldErrors(parsed.error),
      values: { email },
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await siteOrigin()}/auth/confirm?next=/${lang}/reset-password`,
  });
  if (error && authMessage(error, "errorGeneric") === "errorRateLimit") {
    return { status: "error", message: "errorRateLimit", values: { email } };
  }
  return { status: "sent" };
}

/** Sets a new password for the user signed in through the recovery link. */
export async function updatePassword(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const lang = readLocale(formData.get("lang"));
  const parsed = resetSchema.safeParse({
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    return { status: "error", message: "errorFields", fieldErrors: toFieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect(`/${lang}/forgot-password?error=expired`);

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { status: "error", message: authMessage(error, "errorGeneric") };

  redirect(`/${lang}/account?password=changed`);
}

export async function signOut(formData: FormData) {
  const lang = readLocale(formData.get("lang"));
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(`/${lang}`);
}
