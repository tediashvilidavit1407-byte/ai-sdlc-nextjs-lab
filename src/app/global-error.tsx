"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { reportClientError } from "@/lib/observability/report-client";

/**
 * Last-resort boundary: replaces the root layout, so it has its own <html> and <body> and no
 * global styles or fonts. Language is taken from the URL (first path segment). Reports once.
 */
const TEXTS = {
  ka: {
    title: "რაღაც არასწორად წავიდა",
    text: "საიტზე მოულოდნელი შეცდომა მოხდა. სცადეთ ხელახლა.",
    retry: "ხელახლა ცდა",
  },
  en: {
    title: "Something went wrong",
    text: "An unexpected error occurred. Please try again.",
    retry: "Try again",
  },
  ru: {
    title: "Что-то пошло не так",
    text: "На сайте произошла непредвиденная ошибка. Попробуйте ещё раз.",
    retry: "Попробовать снова",
  },
} as const;

function langFromPath(pathname: string): keyof typeof TEXTS {
  const first = pathname.split("/")[1];
  return first === "en" || first === "ru" ? first : "ka";
}

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const reported = useRef(false);
  // Georgian on the server (the default language); the URL decides in the browser.
  const lang = useSyncExternalStore(
    () => () => {},
    () => langFromPath(window.location.pathname),
    () => "ka" as const,
  );
  const t = TEXTS[lang];

  useEffect(() => {
    if (reported.current) return;
    reported.current = true;
    reportClientError(error, window.location.pathname);
  }, [error]);

  return (
    <html lang={lang}>
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
          background: "#14170f",
          color: "#f1efe6",
          textAlign: "center",
          padding: "1.5rem",
        }}
      >
        <main>
          <h1 style={{ fontSize: "1.75rem", margin: "0 0 1rem" }}>{t.title}</h1>
          <p role="alert" style={{ margin: "0 0 2rem", color: "#c9c6b6" }}>
            {t.text}
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              background: "#c8a24a",
              color: "#14170f",
              border: 0,
              borderRadius: 2,
              padding: "0.7rem 1.4rem",
              fontSize: "1rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {t.retry}
          </button>
        </main>
      </body>
    </html>
  );
}
