"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Send, X } from "lucide-react";
import type { Dictionary } from "@/app/[lang]/dictionaries/en";
import type { Locale } from "@/i18n/config";
import type { QuickReply, QuickReplyId } from "@/lib/bot/intents";

type BotLink = { href: string; label: string };
type Message =
  | { id: number; from: "user"; text: string }
  | {
      id: number;
      from: "bot";
      text: string;
      links: BotLink[];
      handoff: boolean;
    };
type ApiAnswer = {
  text: string;
  links: BotLink[];
  quickReplies: QuickReply[];
  route: "rule" | "llm" | "handoff";
};

const HANDOFF_KEY = "bot:handoff";
const QUICK_IDS: QuickReplyId[] = [
  "programs",
  "trainer",
  "principles",
  "faq",
  "contact",
  "registration",
];

/** Only same-site paths are rendered as links. */
const safeHref = (href: string) => href.startsWith("/") && !href.startsWith("//");

export default function BotPanel({
  id,
  lang,
  t,
  onClose,
}: {
  id: string;
  lang: Locale;
  t: Dictionary["bot"];
  onClose: (returnFocus?: boolean) => void;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([
    { id: 0, from: "bot", text: t.greeting, links: [], handoff: false },
  ]);
  const [quick, setQuick] = useState<QuickReply[]>(
    QUICK_IDS.map((qid) => ({ id: qid, label: t.quick[qid] })),
  );
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [value, setValue] = useState("");
  const lastQuestion = useRef("");
  const nextId = useRef(1);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      abort.current?.abort();
    };
  }, [onClose]);

  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, pending, failed]);

  async function ask(body: { message: string } | { intent: QuickReplyId }, shown: string) {
    if (pending) return;
    setFailed(false);
    setMessages((m) => [...m, { id: nextId.current++, from: "user", text: shown }]);
    if ("message" in body) lastQuestion.current = body.message;
    setPending(true);
    abort.current = new AbortController();
    try {
      const res = await fetch("/api/bot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: lang, ...body }),
        signal: abort.current.signal,
      });
      const data = (await res.json().catch(() => null)) as ApiAnswer | null;
      if (!data || typeof data.text !== "string" || (!res.ok && res.status !== 429)) {
        throw new Error("bad response");
      }
      setMessages((m) => [
        ...m,
        {
          id: nextId.current++,
          from: "bot",
          text: data.text,
          links: (data.links ?? []).filter((l) => safeHref(l.href)),
          handoff: data.route === "handoff",
        },
      ]);
      if (data.quickReplies?.length) setQuick(data.quickReplies);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setFailed(true);
    } finally {
      setPending(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const message = value.trim();
    if (!message) return;
    setValue("");
    void ask({ message }, message);
  }

  function handoff() {
    try {
      if (lastQuestion.current) sessionStorage.setItem(HANDOFF_KEY, lastQuestion.current);
    } catch {
      // Storage unavailable: the visitor can still use the form.
    }
    onClose(false);
    router.push(`/${lang}/contact`);
  }

  return (
    <div
      id={id}
      role="dialog"
      aria-modal="false"
      aria-labelledby={`${id}-title`}
      className="fixed inset-x-0 bottom-0 z-50 flex max-h-[70vh] flex-col rounded-t-md border border-border bg-card text-card-foreground shadow-2xl motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 sm:inset-x-auto sm:right-4 sm:bottom-20 sm:w-96 sm:rounded-md"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 id={`${id}-title`} className="font-heading text-base font-semibold">
          {t.title}
        </h2>
        <button
          type="button"
          onClick={() => onClose()}
          aria-label={t.close}
          className="rounded-sm p-1 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div
        ref={list}
        role="log"
        aria-live="polite"
        aria-label={t.messagesLabel}
        className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-sm"
      >
        {messages.map((m) =>
          m.from === "user" ? (
            <p
              key={m.id}
              className="ml-8 rounded-sm bg-olive/60 px-3 py-2 break-words whitespace-pre-line"
            >
              {m.text}
            </p>
          ) : (
            <div key={m.id} className="mr-6 space-y-2">
              <p className="rounded-sm bg-muted px-3 py-2 break-words whitespace-pre-line">
                {m.text}
              </p>
              {m.links.length > 0 ? (
                <ul className="flex flex-wrap gap-2">
                  {m.links.map((l) => (
                    <li key={l.href + l.label}>
                      <Link
                        href={l.href}
                        onClick={() => onClose(false)}
                        className="inline-block rounded-sm border border-brass/50 px-2.5 py-1 text-xs text-brass outline-none hover:bg-brass/10 focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
              {m.handoff ? (
                <button
                  type="button"
                  onClick={handoff}
                  className="rounded-sm bg-brass px-3 py-1.5 text-xs font-medium text-ink outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {t.handoffButton}
                </button>
              ) : null}
            </div>
          ),
        )}
        {pending ? <p className="text-xs text-muted-foreground">{t.pending}</p> : null}
        {failed ? (
          <p role="alert" className="text-xs text-destructive">
            {t.error}
          </p>
        ) : null}
      </div>

      <ul
        aria-label={t.quickLabel}
        className="flex flex-wrap gap-2 border-t border-border px-4 py-2"
      >
        {quick.map((q) => (
          <li key={q.id}>
            <button
              type="button"
              disabled={pending}
              onClick={() => void ask({ intent: q.id }, q.label)}
              className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground outline-none hover:border-brass hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              {q.label}
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={submit} className="flex gap-2 border-t border-border p-3">
        <input
          ref={input}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={300}
          placeholder={t.placeholder}
          aria-label={t.placeholder}
          autoComplete="off"
          className="h-10 min-w-0 flex-1 rounded-sm border border-input bg-background/60 px-3 text-sm outline-none focus-visible:border-brass focus-visible:ring-2 focus-visible:ring-ring"
        />
        <button
          type="submit"
          disabled={pending || !value.trim()}
          aria-label={t.send}
          className="flex h-10 w-10 items-center justify-center rounded-sm bg-brass text-ink outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        >
          <Send className="size-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
