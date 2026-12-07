"use client";

import { useActionState } from "react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { reviewAccount, type ReviewState } from "@/lib/admin/actions";
import type { Locale } from "@/i18n/config";

const initial: ReviewState = { status: "idle" };

/** Approve / reject / suspend / reinstate / change role for one account. */
export function ReviewForm({
  lang,
  userId,
  status,
  role,
  t,
}: {
  lang: Locale;
  userId: string;
  status: string;
  role: string;
  t: Record<string, string>;
}) {
  const [state, action, pending] = useActionState(reviewAccount, initial);
  const btn = (variant: "default" | "outline" | "destructive") =>
    cn(buttonVariants({ variant, size: "lg" }), "h-9 rounded-md px-3");

  return (
    <form action={action} className="mt-4 grid gap-3 border-t border-border pt-4">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="userId" value={userId} />
      <input
        name="reason"
        maxLength={500}
        placeholder={t.reasonPlaceholder}
        aria-label={t.reasonPlaceholder}
        className="h-9 rounded-sm border border-input bg-background/60 px-3 text-sm outline-none focus-visible:border-brass"
      />
      <div className="flex flex-wrap gap-2">
        {status !== "approved" ? (
          <button
            name="action"
            value={status === "suspended" ? "reinstate" : "approve"}
            disabled={pending}
            className={btn("default")}
          >
            {status === "suspended" ? t.reinstate : t.approve}
          </button>
        ) : null}
        {status === "pending" ? (
          <button name="action" value="reject" disabled={pending} className={btn("destructive")}>
            {t.reject}
          </button>
        ) : null}
        {status === "approved" ? (
          <button name="action" value="suspend" disabled={pending} className={btn("destructive")}>
            {t.suspend}
          </button>
        ) : null}
        <button
          name="action"
          value={role === "military" ? "role_general" : "role_military"}
          disabled={pending}
          className={btn("outline")}
        >
          {role === "military" ? t.makeGeneral : t.makeMilitary}
        </button>
      </div>
      {state.status === "done" ? (
        <p role="status" className="text-xs text-brass">
          {t.done}
        </p>
      ) : state.status === "error" ? (
        <p role="alert" className="text-xs text-destructive">
          {state.message === "selfLock"
            ? t.selfLock
            : state.message === "consentRequired"
              ? t.consentRequired
              : "Error"}
        </p>
      ) : null}
    </form>
  );
}
