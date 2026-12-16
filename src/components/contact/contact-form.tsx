"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { CircleCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { submitContact } from "@/lib/contact/actions";
import { initialContactState, type ContactMessageKey } from "@/lib/contact/state";
import type { Locale } from "@/i18n/config";

const inputClass =
  "rounded-sm border border-input bg-background/60 px-3 text-sm outline-none focus-visible:border-brass focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive";

export function ContactForm({
  lang,
  t,
  programs,
  defaultProgram,
}: {
  lang: Locale;
  t: Record<string, string>;
  programs: { slug: string; title: string }[];
  defaultProgram?: string;
}) {
  const [state, action] = useActionState(submitContact, initialContactState);
  const msg = (key?: ContactMessageKey) => (key ? t[key] : undefined);
  const messageField = useRef<HTMLTextAreaElement>(null);

  // The site bot hands a question over through sessionStorage (never the URL); the visitor can edit it.
  useEffect(() => {
    try {
      const question = sessionStorage.getItem("bot:handoff");
      if (question === null) return;
      sessionStorage.removeItem("bot:handoff");
      const field = messageField.current;
      if (field && !field.value.trim()) field.value = question.slice(0, 300);
    } catch {
      // Storage unavailable: nothing to prefill.
    }
  }, []);

  if (state.status === "success") {
    return (
      <div role="status" className="rounded-sm border border-brass/40 bg-olive/25 p-8">
        <CircleCheck className="size-7 text-brass" aria-hidden="true" />
        <p className="mt-4 text-base leading-relaxed">{t.success}</p>
      </div>
    );
  }

  const v = state.values ?? {};
  return (
    <form
      action={action}
      noValidate
      className="grid gap-4 rounded-sm border border-border bg-card p-6 sm:p-8"
    >
      <input type="hidden" name="lang" value={lang} />
      {/* Honeypot for bots: hidden from people and assistive technology. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {state.message ? (
        <p
          role="alert"
          className="rounded-sm border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {msg(state.message)}
        </p>
      ) : null}

      <Field label={t.name} name="name" error={msg(state.fieldErrors?.name)}>
        <input
          id="name"
          name="name"
          autoComplete="name"
          required
          defaultValue={v.name}
          aria-invalid={state.fieldErrors?.name ? true : undefined}
          aria-describedby={state.fieldErrors?.name ? "name-error" : undefined}
          className={cn(inputClass, "h-10")}
        />
      </Field>
      <Field label={t.organization} name="organization">
        <input
          id="organization"
          name="organization"
          autoComplete="organization"
          defaultValue={v.organization}
          className={cn(inputClass, "h-10")}
        />
      </Field>
      <Field label={t.email} name="email" error={msg(state.fieldErrors?.email)}>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={v.email}
          aria-invalid={state.fieldErrors?.email ? true : undefined}
          aria-describedby={state.fieldErrors?.email ? "email-error" : undefined}
          className={cn(inputClass, "h-10")}
        />
      </Field>
      <Field label={t.program} name="program">
        <select
          id="program"
          name="program"
          defaultValue={v.program ?? defaultProgram ?? ""}
          className={cn(inputClass, "h-10")}
        >
          <option value="">{t.programAny}</option>
          {programs.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.title}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t.message} name="message" error={msg(state.fieldErrors?.message)}>
        <textarea
          ref={messageField}
          id="message"
          name="message"
          rows={5}
          required
          defaultValue={v.message}
          aria-invalid={state.fieldErrors?.message ? true : undefined}
          aria-describedby={state.fieldErrors?.message ? "message-error" : undefined}
          className={cn(inputClass, "py-2")}
        />
      </Field>
      <Submit label={t.submit} pending={t.sending} />
      <p className="text-xs text-muted-foreground">
        {t.consentText}{" "}
        <Link
          href={`/${lang}/privacy`}
          className="underline underline-offset-4 hover:text-foreground"
        >
          {t.consentLink}
        </Link>
      </p>
    </form>
  );
}

function Submit({ label, pending }: { label: string; pending: string }) {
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
  label,
  name,
  error,
  children,
}: {
  label: string;
  name: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${name}-error`} className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
