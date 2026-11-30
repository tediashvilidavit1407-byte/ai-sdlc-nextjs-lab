"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  readLocale,
  safeNextPath,
  signInSchema,
  signUpSchema,
  toFieldErrors,
  type AuthFormState,
} from "./validation";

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
    const message =
      error.code === "email_not_confirmed" ? "errorEmailNotConfirmed" : "errorInvalid";
    return { status: "error", message, values: { email } };
  }

  redirect(safeNextPath(formData.get("next"), `/${lang}/account`));
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const lang = readLocale(formData.get("lang"));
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

  const h = await headers();
  const origin = h.get("origin") ?? `http://${h.get("host") ?? "localhost:3000"}`;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.name, locale: lang },
      emailRedirectTo: `${origin}/auth/confirm?next=/${lang}/account`,
    },
  });

  if (error) {
    const message = error.code === "user_already_exists" ? "errorExists" : "errorGeneric";
    return { status: "error", message, values };
  }
  // With email confirmation on, an existing address comes back as a user without identities.
  if (data.user && data.user.identities?.length === 0) {
    return { status: "error", message: "errorExists", values };
  }
  if (data.session) redirect(`/${lang}/account`);

  return { status: "check-email" };
}

export async function signOut(formData: FormData) {
  const lang = readLocale(formData.get("lang"));
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(`/${lang}`);
}
