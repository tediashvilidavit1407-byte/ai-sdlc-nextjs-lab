"use client";

import { useActionState } from "react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { setIdConsent, type ReviewState } from "@/lib/admin/actions";
import type { Locale } from "@/i18n/config";

const initial: ReviewState = { status: "idle" };

/** Admin records or withdraws a person's consent to use their military ID photo. */
export function IdConsentForm({
  lang,
  userId,
  consentLabel,
  hasConsent,
  t,
}: {
  lang: Locale;
  userId: string;
  /** Already formatted: "Recorded <date>" or the "not recorded" notice. */
  consentLabel: string;
  hasConsent: boolean;
  t: Record<string, string>;
}) {
  const [state, action, pending] = useActionState(setIdConsent, initial);

  return (
    <form
      action={action}
      className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-border bg-background/40 px-3 py-2"
    >
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="userId" value={userId} />
      <p className="text-sm">
        <span className="text-muted-foreground">{t.idConsent}: </span>
        <span className={hasConsent ? "text-brass" : "text-destructive"}>{consentLabel}</span>
      </p>
      <button
        name="consent"
        value={hasConsent ? "withdraw" : "record"}
        disabled={pending}
        className={cn(
          buttonVariants({ variant: hasConsent ? "outline" : "default", size: "lg" }),
          "h-8 rounded-md px-3 text-xs",
        )}
      >
        {hasConsent ? t.withdrawConsent : t.recordConsent}
      </button>
      {state.status === "error" ? (
        <p role="alert" className="w-full text-xs text-destructive">
          {state.message === "selfLock" ? t.selfLock : "Error"}
        </p>
      ) : null}
    </form>
  );
}
