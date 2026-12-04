"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Building2, MailCheck, ShieldCheck, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { signUp } from "@/lib/auth/actions";
import { initialAuthState, type AuthMessageKey } from "@/lib/auth/validation";
import type { Locale } from "@/i18n/config";

type Texts = Record<string, string>;

const inputClass =
  "h-10 w-full rounded-sm border border-input bg-background/60 px-3 text-sm outline-none focus-visible:border-brass focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive";

/** Registration with account type: military (with ID card photo) or individual / organization. */
export function RegisterForm({
  lang,
  next,
  t,
  r,
}: {
  lang: Locale;
  next?: string;
  t: Texts;
  r: Texts;
}) {
  const [state, action] = useActionState(signUp, initialAuthState);
  const v = state.values ?? {};
  const [type, setType] = useState<"military" | "general">(
    v.accountType === "general" ? "general" : "military",
  );
  const [kind, setKind] = useState<"individual" | "organization">(
    v.accountKind === "organization" ? "organization" : "individual",
  );
  const err = (field: string) => {
    const key = state.fieldErrors?.[field] as AuthMessageKey | undefined;
    return key ? (r[key] ?? t[key]) : undefined;
  };

  if (state.status === "check-email") {
    return (
      <div role="status" className="rounded-sm border border-brass/40 bg-olive/25 p-6">
        <MailCheck className="size-6 text-brass" aria-hidden="true" />
        <h2 className="mt-4 font-heading text-xl font-semibold">{t.checkEmailTitle}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.checkEmailText}</p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{r.pendingText}</p>
      </div>
    );
  }

  return (
    <form action={action} noValidate className="relative grid gap-4">
      <input type="hidden" name="lang" value={lang} />
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <input type="hidden" name="accountType" value={type} />
      {/* Honeypot: hidden from people and assistive technology; bots fill it in. */}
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
          {t[state.message] ?? r[state.message]}
        </p>
      ) : null}

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">{r.accountType}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <TypeOption
            selected={type === "military"}
            onSelect={() => setType("military")}
            icon={<ShieldCheck className="size-5" aria-hidden="true" />}
            title={r.military}
            hint={r.militaryHint}
          />
          <TypeOption
            selected={type === "general"}
            onSelect={() => setType("general")}
            icon={<UserRound className="size-5" aria-hidden="true" />}
            title={r.general}
            hint={r.generalHint}
          />
        </div>
      </fieldset>

      <Field
        name="name"
        label={t.fullName}
        autoComplete="name"
        defaultValue={v.name}
        error={err("name")}
      />
      <Field
        name="email"
        type="email"
        label={t.email}
        autoComplete="email"
        defaultValue={v.email}
        error={err("email")}
      />

      {type === "military" ? (
        <div className="grid gap-4 rounded-sm border border-brass/30 bg-olive/15 p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="rank" label={r.rank} defaultValue={v.rank} error={err("rank")} />
            <Field
              name="position"
              label={r.position}
              defaultValue={v.position}
              error={err("position")}
            />
          </div>
          <Field name="unit" label={r.unit} defaultValue={v.unit} error={err("unit")} />
          <Field
            name="serviceEmail"
            type="email"
            label={r.serviceEmail}
            defaultValue={v.serviceEmail}
            error={err("serviceEmail")}
            optional
          />
          <div className="grid gap-2">
            <label htmlFor="idCard" className="text-sm font-medium">
              {r.idCard}
            </label>
            <input
              id="idCard"
              name="idCard"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required
              aria-invalid={err("idCard") ? true : undefined}
              aria-describedby="idCard-help"
              className="text-sm file:mr-3 file:rounded-sm file:border-0 file:bg-brass file:px-3 file:py-2 file:text-sm file:font-medium file:text-ink"
            />
            <p
              id="idCard-help"
              className={cn(
                "text-xs",
                err("idCard") ? "text-destructive" : "text-muted-foreground",
              )}
            >
              {err("idCard") ?? r.idCardHint}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 rounded-sm border border-border bg-card/40 p-4">
          <input type="hidden" name="accountKind" value={kind} />
          <div className="flex gap-2" role="radiogroup" aria-label={r.accountType}>
            {(["individual", "organization"] as const).map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={kind === k}
                onClick={() => setKind(k)}
                className={cn(
                  "flex items-center gap-2 rounded-sm border px-3 py-2 text-sm",
                  kind === k
                    ? "border-brass bg-brass/15 text-foreground"
                    : "border-border text-muted-foreground",
                )}
              >
                {k === "organization" ? (
                  <Building2 className="size-4" aria-hidden="true" />
                ) : (
                  <UserRound className="size-4" aria-hidden="true" />
                )}
                {r[k]}
              </button>
            ))}
          </div>
          {kind === "organization" ? (
            <>
              <Field
                name="organizationName"
                label={r.organizationName}
                autoComplete="organization"
                defaultValue={v.organizationName}
                error={err("organizationName")}
              />
              <Field
                name="contactPosition"
                label={r.contactPosition}
                autoComplete="organization-title"
                defaultValue={v.contactPosition}
                error={err("contactPosition")}
              />
            </>
          ) : null}
          <Field
            name="phone"
            type="tel"
            label={r.phone}
            autoComplete="tel"
            defaultValue={v.phone}
            optional
          />
        </div>
      )}

      <Field
        name="password"
        type="password"
        label={t.password}
        autoComplete="new-password"
        hint={t.passwordHint}
        error={err("password")}
      />
      <Field
        name="confirm"
        type="password"
        label={t.passwordConfirm}
        autoComplete="new-password"
        error={err("confirm")}
      />

      <Submit label={t.submitRegister} pending={t.pending} />
    </form>
  );
}

function TypeOption({
  selected,
  onSelect,
  icon,
  title,
  hint,
}: {
  selected: boolean;
  onSelect: () => void;
  icon: React.ReactNode;
  title: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex flex-col items-start gap-1 rounded-sm border p-4 text-left transition-colors",
        selected ? "border-brass bg-brass/10" : "border-border hover:border-brass/50",
      )}
    >
      <span className={cn("flex items-center gap-2 font-medium", selected && "text-brass")}>
        {icon}
        {title}
      </span>
      <span className="text-xs leading-snug text-muted-foreground">{hint}</span>
    </button>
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
  name,
  label,
  type = "text",
  autoComplete,
  defaultValue,
  hint,
  error,
  optional,
}: {
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  defaultValue?: string;
  hint?: string;
  error?: string;
  optional?: boolean;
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
        required={!optional}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={inputClass}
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
