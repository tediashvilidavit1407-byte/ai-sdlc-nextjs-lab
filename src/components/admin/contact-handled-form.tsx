"use client";

import { useActionState } from "react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { setContactHandled, type HandledState } from "@/lib/admin/contact-actions";
import type { Locale } from "@/i18n/config";

const initial: HandledState = { status: "idle" };

/** Toggle a contact request between open and handled. */
export function ContactHandledForm({
  lang,
  id,
  handled,
  t,
}: {
  lang: Locale;
  id: string;
  handled: boolean;
  t: Record<string, string>;
}) {
  const [state, action, pending] = useActionState(setContactHandled, initial);
  return (
    <form action={action} className="flex items-center gap-3">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="id" value={id} />
      <button
        name="handled"
        value={handled ? "no" : "yes"}
        disabled={pending}
        className={cn(
          buttonVariants({ variant: handled ? "outline" : "default", size: "lg" }),
          "h-8 rounded-md px-3 text-xs",
        )}
      >
        {handled ? t.contactReopen : t.contactMarkHandled}
      </button>
      {state.status === "error" ? (
        <span role="alert" className="text-xs text-destructive">
          Error
        </span>
      ) : null}
    </form>
  );
}
