"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { MessageCircle, RotateCcw, Send, X } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { CHAT_LIMITS } from "@/lib/chat/config";
import { cn } from "@/lib/utils";
import { splitSiteLinks } from "./links";

type Msg = { role: "user" | "assistant"; content: string };
type Strings = Record<string, string>;

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, options: Record<string, unknown>) => string;
      reset: (id: string) => void;
      remove: (id: string) => void;
    };
  }
}

const TURNSTILE_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

function loadTurnstile(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SRC}"]`);
    const s = existing ?? document.createElement("script");
    s.addEventListener("load", () => resolve(), { once: true });
    s.addEventListener("error", () => reject(new Error("turnstile")), { once: true });
    if (!existing) {
      s.src = TURNSTILE_SRC;
      s.async = true;
      document.head.appendChild(s);
    }
  });
}

const errorKey: Record<string, string> = {
  invalid: "errorInvalid",
  too_large: "errorInvalid",
  rate_limited: "errorRateLimited",
  bot_check: "errorBotCheck",
  region: "errorRegion",
  unavailable: "errorUnavailable",
};

/** History sent with a question: the newest messages only, within the server's caps. */
export function historyForRequest(messages: Msg[]): Msg[] {
  return messages
    .filter((m) => m.content.trim() !== "")
    .map((m) =>
      m.role === "assistant"
        ? { ...m, content: m.content.slice(0, CHAT_LIMITS.maxAssistantChars) }
        : m,
    )
    .slice(-CHAT_LIMITS.maxMessages);
}

/**
 * Site assistant window (specs/009-site-chatbot). The conversation lives only in this
 * component's state: nothing is saved, and it is gone after a reload.
 */
export function ChatWidget({
  lang,
  t,
  siteKey,
}: {
  lang: Locale;
  t: Strings;
  siteKey: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputId = useId();
  const panelId = useId();

  // Load and render the Turnstile check when the window opens (only if a site key is set).
  useEffect(() => {
    if (!open || !siteKey || widgetId.current || !widgetRef.current) return;
    let cancelled = false;
    loadTurnstile()
      .then(() => {
        if (cancelled || !widgetRef.current || !window.turnstile) return;
        widgetId.current = window.turnstile.render(widgetRef.current, {
          sitekey: siteKey,
          action: "chat",
          appearance: "interaction-only",
          size: "flexible",
          callback: (tok: string) => setToken(tok),
          "expired-callback": () => setToken(null),
          "error-callback": () => setToken(null),
        });
      })
      .catch(() => setError("errorNetwork"));
    return () => {
      cancelled = true;
    };
  }, [open, siteKey]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, busy]);

  const resetCheck = useCallback(() => {
    setToken(null);
    if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
  }, []);

  const needsToken = Boolean(siteKey);
  const canSend = !busy && input.trim() !== "" && (!needsToken || token !== null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const question = input.trim().slice(0, CHAT_LIMITS.maxUserChars);
    if (!question || !canSend) return;
    const history = historyForRequest([...messages, { role: "user", content: question }]);
    setMessages((m) => [
      ...m,
      { role: "user", content: question },
      { role: "assistant", content: "" },
    ]);
    setInput("");
    setBusy(true);
    setError(null);
    const sentToken = token;
    resetCheck(); // Turnstile tokens are single-use.

    const appendToAnswer = (piece: string) =>
      setMessages((m) => {
        const copy = m.slice();
        const lastMsg = copy[copy.length - 1];
        copy[copy.length - 1] = { ...lastMsg, content: lastMsg.content + piece };
        return copy;
      });
    const dropEmptyAnswer = () =>
      setMessages((m) => (m.at(-1)?.content === "" ? m.slice(0, -1) : m));

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale: lang,
          messages: history,
          turnstileToken: sentToken ?? undefined,
        }),
      });
      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(errorKey[data.error ?? ""] ?? "errorUnavailable");
        dropEmptyAnswer();
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        appendToAnswer(decoder.decode(value, { stream: true }));
      }
      appendToAnswer(decoder.decode());
    } catch {
      setError("errorNetwork");
      dropEmptyAnswer();
    } finally {
      setBusy(false);
    }
  }

  function newConversation() {
    setMessages([]);
    setError(null);
    setInput("");
  }

  return (
    <div className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-3 print:hidden">
      {open ? (
        <section
          id={panelId}
          aria-label={t.title}
          className="flex max-h-[min(36rem,calc(100dvh-6rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-sm border border-border bg-card text-card-foreground shadow-2xl"
        >
          <header className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <h2 className="font-heading text-base font-semibold">
              {t.title}{" "}
              <span className="ml-1 rounded-sm border border-brass/50 px-1.5 py-0.5 font-mono text-[10px] text-brass">
                {t.badge}
              </span>
            </h2>
            <div className="flex items-center gap-1">
              {messages.length > 0 ? (
                <button
                  type="button"
                  onClick={newConversation}
                  disabled={busy}
                  title={t.reset}
                  aria-label={t.reset}
                  className="rounded-sm p-1.5 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
                >
                  <RotateCcw className="size-4" aria-hidden="true" />
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t.close}
                className="rounded-sm p-1.5 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-sm">
            <p className="rounded-sm border border-brass/40 bg-olive/20 px-3 py-2 text-xs leading-relaxed">
              {t.warning}{" "}
              <Link href={`/${lang}/privacy`} className="underline underline-offset-2">
                {t.privacy}
              </Link>
            </p>
            <p className="leading-relaxed text-muted-foreground">{t.intro}</p>
            <div aria-live="polite" className="space-y-3">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={cn(
                    "rounded-sm px-3 py-2 leading-relaxed whitespace-pre-wrap",
                    m.role === "user" ? "ml-8 bg-muted" : "mr-4 border border-border",
                  )}
                >
                  <span className="sr-only">{m.role === "user" ? t.you : t.assistant}: </span>
                  {m.role === "assistant"
                    ? splitSiteLinks(m.content).map((p, j) =>
                        p.type === "link" ? (
                          <Link
                            key={j}
                            href={p.href}
                            className="text-brass underline underline-offset-2"
                          >
                            {p.href}
                          </Link>
                        ) : (
                          <span key={j}>{p.value}</span>
                        ),
                      )
                    : m.content}
                  {busy && i === messages.length - 1 && m.content === "" ? t.sending : null}
                </div>
              ))}
            </div>
            {error ? (
              <p role="alert" className="text-xs text-destructive">
                {t[error]}{" "}
                {error === "errorUnavailable" || error === "errorRegion" ? (
                  <Link href={`/${lang}/contact`} className="underline underline-offset-2">
                    {t.contact}
                  </Link>
                ) : null}
              </p>
            ) : null}
          </div>

          <form onSubmit={send} className="space-y-2 border-t border-border px-4 py-3">
            <div ref={widgetRef} />
            <label htmlFor={inputId} className="sr-only">
              {t.label}
            </label>
            <div className="flex items-end gap-2">
              <textarea
                id={inputId}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
                rows={2}
                maxLength={CHAT_LIMITS.maxUserChars}
                placeholder={t.placeholder}
                autoComplete="off"
                className="min-h-10 flex-1 resize-none rounded-sm border border-input bg-background/60 px-3 py-2 text-sm outline-none focus-visible:border-brass focus-visible:ring-2 focus-visible:ring-ring"
              />
              <button
                type="submit"
                disabled={!canSend}
                aria-label={t.send}
                className="rounded-sm bg-brass p-2.5 text-ink hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
              >
                <Send className="size-4" aria-hidden="true" />
              </button>
            </div>
            <p className="flex justify-between text-[11px] text-muted-foreground">
              <span>{needsToken && token === null && !busy ? t.verifying : ""}</span>
              <span>
                {input.length}/{CHAT_LIMITS.maxUserChars}
              </span>
            </p>
          </form>
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={open ? t.close : t.open}
        className="flex size-14 items-center justify-center rounded-full bg-brass text-ink shadow-lg hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        {open ? (
          <X className="size-6" aria-hidden="true" />
        ) : (
          <MessageCircle className="size-6" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
