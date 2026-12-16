"use client";

import { useParams, usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { reportClientError } from "@/lib/observability/report-client";

/**
 * Error boundary for every localized page (not for the root layout; see global-error.tsx).
 * It is a Client Component and cannot load the server dictionaries, so it carries a minimal
 * static text map for the three languages. The error is reported once, sanitized.
 */
const TEXTS = {
  ka: {
    title: "რაღაც არასწორად წავიდა",
    text: "გვერდის ჩატვირთვისას შეცდომა მოხდა. სცადეთ ხელახლა; თუ პრობლემა არ გაქრა, დაგვიკავშირდით.",
    retry: "ხელახლა ცდა",
    home: "მთავარ გვერდზე",
  },
  en: {
    title: "Something went wrong",
    text: "An error occurred while loading this page. Please try again; if the problem continues, contact us.",
    retry: "Try again",
    home: "Go to the home page",
  },
  ru: {
    title: "Что-то пошло не так",
    text: "При загрузке страницы произошла ошибка. Попробуйте ещё раз; если проблема не исчезнет, свяжитесь с нами.",
    retry: "Попробовать снова",
    home: "На главную",
  },
} as const;

export default function LocalizedError({ error, retry }: { error: unknown; retry: () => void }) {
  const params = useParams<{ lang?: string }>();
  const pathname = usePathname();
  const lang: keyof typeof TEXTS =
    params?.lang === "en" || params?.lang === "ru" ? params.lang : "ka";
  const t = TEXTS[lang];
  const reported = useRef(false);

  useEffect(() => {
    if (reported.current) return;
    reported.current = true;
    reportClientError(error, pathname ?? "/");
  }, [error, pathname]);

  return (
    <main id="main" className="flex-1">
      <div className="mx-auto max-w-2xl px-5 py-24 text-center">
        <h1 className="font-heading text-3xl font-semibold">{t.title}</h1>
        <p role="alert" className="mt-4 text-muted-foreground">
          {t.text}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => retry()}
            className="rounded-sm bg-brass px-5 py-2.5 text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
          >
            {t.retry}
          </button>
          {/* A plain link: a full reload also clears a broken client state. */}
          <a href={`/${lang}`} className="text-sm underline underline-offset-4 hover:text-brass">
            {t.home}
          </a>
        </div>
      </div>
    </main>
  );
}
