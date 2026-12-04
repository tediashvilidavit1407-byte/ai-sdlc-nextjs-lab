"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImageUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { uploadMedia, type MediaActionState } from "@/lib/media/actions";
import type { Locale } from "@/i18n/config";

const MAX = 50 * 1024 * 1024;

/** Picks several photos and uploads them one by one (one Server Action call per file). */
export function MediaUploader({ lang, t }: { lang: Locale; t: Record<string, string> }) {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fmt = (s: string, done: number, total: number) =>
    s.replace("{done}", String(done)).replace("{total}", String(total));

  function onPick(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files);
    setError(null);
    start(async () => {
      let done = 0;
      setProgress({ done, total: list.length });
      for (const file of list) {
        if (file.size > MAX) {
          setError(t.tooLarge);
          continue;
        }
        const fd = new FormData();
        fd.set("lang", lang);
        fd.set("file", file);
        const res: MediaActionState = await uploadMedia({ status: "idle" }, fd);
        if (res.status === "done") done++;
        else setError(t[res.message ?? "error"] ?? t.badType);
        setProgress({ done, total: list.length });
      }
      if (input.current) input.current.value = "";
      router.refresh();
    });
  }

  return (
    <div className="mt-6 rounded-sm border border-dashed border-brass/50 bg-olive/15 p-6">
      <label className={cn(buttonVariants({ size: "lg" }), "h-11 cursor-pointer rounded-md px-5")}>
        <ImageUp data-icon="inline-start" aria-hidden="true" />
        {t.upload}
        <input
          ref={input}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          disabled={pending}
          onChange={(e) => onPick(e.target.files)}
        />
      </label>
      <p className="mt-3 text-xs text-muted-foreground">{t.uploadHint}</p>
      <div aria-live="polite" className="mt-2 text-sm">
        {progress ? (
          <p className="text-brass">
            {fmt(pending ? t.uploading : t.uploadDone, progress.done, progress.total)}
          </p>
        ) : null}
        {error ? <p className="text-destructive">{error}</p> : null}
      </div>
    </div>
  );
}
