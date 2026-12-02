"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { MailCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import Link from "next/link";
import { requestPasswordReset, signIn, signUp, updatePassword } from "@/lib/auth/actions";
import { initialAuthState, type AuthMessageKey } from "@/lib/auth/validation";
import type { Locale } from "@/i18n/config";

type AuthTexts = Record<string, string>;

export function AuthForm({
  mode,
  lang,
  next,
  t,
}: {
  mode: "login" | "register" | "forgot" | "reset";
  lang: Locale;
  next?: string;
  t: AuthTexts;
}) {
  const actions = {
    login: signIn,
    register: signUp,
    forgot: requestPasswordReset,
    reset: updatePassword,
  };
  const [state, action] = useActionState(actions[mode], initialAuthState);
  const msg = (key?: AuthMessageKey) => (key ? t[key] : undefined);

  if (state.status === "sent") {
    return (
      <div role="status" className="rounded-sm border border-brass/40 bg-olive/25 p-6">
        <MailCheck className="size-6 text-brass" aria-hidden="true" />
        <p className="mt-4 text-sm leading-relaxed">{t.forgotSent}</p>
        <Link
          href={`/${lang}/login`}
          className="mt-4 inline-block text-sm font-medium text-brass hover:underline"
        >
          {t.backToLogin}
        </Link>
      </div>
    );
  }

  if (state.status === "check-email") {
    return (
      <div role="status" className="rounded-sm border border-brass/40 bg-olive/25 p-6">
        <MailCheck className="size-6 text-brass" aria-hidden="true" />
        <h2 className="mt-4 font-heading text-xl font-semibold">{t.checkEmailTitle}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.checkEmailText}</p>
      </div>
    );
  }

  return (
    <form action={action} noValidate className="relative grid gap-4">
      <input type="hidden" name="lang" value={lang} />
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {mode === "register" || mode === "forgot" ? (
        // Honeypot: hidden from people and assistive technology; bots fill it in.
        <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>
            Website
            <input type="text" name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
      ) : null}

      {state.message ? (
        <p
          role="alert"
          className="rounded-sm border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {msg(state.message)}
        </p>
      ) : null}

      {mode === "register" ? (
        <Field
          name="name"
          label={t.fullName}
          autoComplete="name"
          defaultValue={state.values?.name}
          error={msg(state.fieldErrors?.name)}
        />
      ) : null}
      {mode !== "reset" ? (
        <Field
          name="email"
          type="email"
          label={t.email}
          autoComplete="email"
          defaultValue={state.values?.email}
          error={msg(state.fieldErrors?.email)}
        />
      ) : null}
      {mode !== "forgot" ? (
        <Field
          name="password"
          type="password"
          label={t.password}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          hint={mode === "register" || mode === "reset" ? t.passwordHint : undefined}
          error={msg(state.fieldErrors?.password)}
        />
      ) : null}
      {mode === "login" ? (
        <Link
          href={`/${lang}/forgot-password`}
          className="-mt-2 justify-self-end text-xs text-muted-foreground hover:text-brass"
        >
          {t.forgotLink}
        </Link>
      ) : null}
      {mode === "register" || mode === "reset" ? (
        <Field
          name="confirm"
          type="password"
          label={t.passwordConfirm}
          autoComplete="new-password"
          error={msg(state.fieldErrors?.confirm)}
        />
      ) : null}

      <SubmitButton
        label={
          {
            login: t.submitLogin,
            register: t.submitRegister,
            forgot: t.forgotSubmit,
            reset: t.resetSubmit,
          }[mode]
        }
        pending={t.pending}
      />
    </form>
  );
}

function SubmitButton({ label, pending }: { label: string; pending: string }) {
  const status = useFormStatus();
  return (
    <button
      type="submit"
      disabled={status.pending}
      className={cn(buttonVariants({ size: "lg" }), "mt-2 h-11 rounded-md text-base")}
    >
      {status.pending ? pending : label}
    </button>
  );
}

function Field({
  name,
  label,
  type = "text",
  autoComplete,
  defaultValue,
  hint,
  error,
}: {
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  defaultValue?: string;
  hint?: string;
  error?: string;
}) {
  const describedBy = error ? `${name}-error` : hint ? `${name}-hint` : undefined;
  return (
    <div className="grid gap-2">
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="h-10 rounded-sm border border-input bg-background/60 px-3 text-sm outline-none focus-visible:border-brass focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive"
      />
      {error ? (
        <p id={`${name}-error`} className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${name}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
