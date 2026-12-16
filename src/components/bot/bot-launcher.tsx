"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { MessageCircle } from "lucide-react";
import type { Dictionary } from "@/app/[lang]/dictionaries/en";
import type { Locale } from "@/i18n/config";

// The panel is a separate chunk, fetched only when a visitor first opens the assistant.
const BotPanel = dynamic(() => import("./bot-panel"), { ssr: false });

const PANEL_ID = "site-bot-panel";

/** Floating button that opens the site assistant (spec 009). Hidden in the admin area. */
export function BotLauncher({ lang, t }: { lang: Locale; t: Dictionary["bot"] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    if (returnFocus) button.current?.focus();
  }, []);

  if (pathname?.startsWith(`/${lang}/admin`)) return null;

  return (
    <>
      {open ? <BotPanel id={PANEL_ID} lang={lang} t={t} onClose={close} /> : null}
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={open ? PANEL_ID : undefined}
        onClick={() => (open ? close() : setOpen(true))}
        onPointerEnter={() => void import("./bot-panel")}
        className="fixed right-4 bottom-4 z-40 flex h-12 items-center gap-2 rounded-full bg-brass px-4 text-sm font-medium text-ink shadow-lg outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:transition-[filter]"
        style={{ marginBottom: "env(safe-area-inset-bottom)" }}
      >
        <MessageCircle className="size-5" aria-hidden="true" />
        <span>{t.launcher}</span>
      </button>
    </>
  );
}
