"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { AuthError } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import {
  forgotSchema,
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
  if (isBot(formData)) return { status: "check-email" };

  const values = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
  };
  const parsed = signUpSchema.safeParse({
    ...values,
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "errorFields",
      fieldErrors: toFieldErrors(parsed.error),
      values,
    };
  }

  const next = safeNextPath(formData.get("next"), `/${lang}/account`);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.name, locale: lang },
      emailRedirectTo: `${await siteOrigin()}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    const message =
      error.code === "user_already_exists" ? "errorExists" : authMessage(error, "errorGeneric");
    return { status: "error", message, values };
  }
  // With email confirmation on, an existing address comes back as a user without identities.
  if (data.user && data.user.identities?.length === 0) {
    return { status: "error", message: "errorExists", values };
  }
  if (data.session) redirect(next);

  return { status: "check-email" };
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
