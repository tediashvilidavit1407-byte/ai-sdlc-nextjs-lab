"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { MailCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { signIn, signUp } from "@/lib/auth/actions";
import { initialAuthState, type AuthMessageKey } from "@/lib/auth/validation";
import type { Locale } from "@/i18n/config";

type AuthTexts = Record<string, string>;

export function AuthForm({
  mode,
  lang,
  next,
  t,
}: {
  mode: "login" | "register";
  lang: Locale;
  next?: string;
  t: AuthTexts;
}) {
  const [state, action] = useActionState(mode === "login" ? signIn : signUp, initialAuthState);
  const msg = (key?: AuthMessageKey) => (key ? t[key] : undefined);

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
    <form action={action} noValidate className="grid gap-4">
      <input type="hidden" name="lang" value={lang} />
      {next ? <input type="hidden" name="next" value={next} /> : null}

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
      <Field
        name="email"
        type="email"
        label={t.email}
        autoComplete="email"
        defaultValue={state.values?.email}
        error={msg(state.fieldErrors?.email)}
      />
      <Field
        name="password"
        type="password"
        label={t.password}
        autoComplete={mode === "login" ? "current-password" : "new-password"}
        hint={mode === "register" ? t.passwordHint : undefined}
        error={msg(state.fieldErrors?.password)}
      />
      {mode === "register" ? (
        <Field
          name="confirm"
          type="password"
          label={t.passwordConfirm}
          autoComplete="new-password"
          error={msg(state.fieldErrors?.confirm)}
        />
      ) : null}

      <SubmitButton
        label={mode === "login" ? t.submitLogin : t.submitRegister}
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
