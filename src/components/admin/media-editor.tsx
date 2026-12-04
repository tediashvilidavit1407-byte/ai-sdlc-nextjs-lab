"use client";

import Image from "next/image";
import { useActionState } from "react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { deleteMedia, updateMedia, type MediaActionState } from "@/lib/media/actions";
import { PLACEMENTS } from "@/lib/media/schema";
import type { AdminMedia } from "@/lib/media/queries";
import type { Locale } from "@/i18n/config";

const initial: MediaActionState = { status: "idle" };
const field =
  "h-9 w-full rounded-sm border border-input bg-background/60 px-2 text-sm outline-none focus-visible:border-brass";

/** One photo in the admin list: placement, program, order, visibility, alt text, delete. */
export function MediaEditor({
  lang,
  item,
  programs,
  t,
  placementNames,
}: {
  lang: Locale;
  item: AdminMedia;
  programs: { id: string; title: string }[];
  t: Record<string, string>;
  placementNames: Record<string, string>;
}) {
  const [state, save, saving] = useActionState(updateMedia, initial);
  const [, remove, removing] = useActionState(deleteMedia, initial);

  return (
    <li className="overflow-hidden rounded-sm border border-border bg-card">
      <div className="relative aspect-[4/3] bg-ink">
        <Image
          src={item.src}
          alt={item.alt[lang] || ""}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          placeholder="blur"
          blurDataURL={item.blurDataUrl}
          className="object-cover"
        />
        <span
          className={cn(
            "absolute top-2 left-2 rounded-sm px-2 py-0.5 text-xs",
            item.published ? "bg-brass text-ink" : "bg-ink/80 text-muted-foreground",
          )}
        >
          {item.published ? placementNames[item.placement] : t.hidden}
        </span>
      </div>

      <form action={save} className="grid gap-3 p-4">
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="id" value={item.id} />
        <div className="grid grid-cols-[1fr_5rem] gap-3">
          <label className="grid gap-1 text-xs text-muted-foreground">
            {t.placement}
            <select name="placement" defaultValue={item.placement} className={field}>
              {PLACEMENTS.map((p) => (
                <option key={p} value={p}>
                  {placementNames[p]}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs text-muted-foreground">
            {t.sortOrder}
            <input
              name="sortOrder"
              type="number"
              min={0}
              max={9999}
              defaultValue={item.sortOrder}
              className={field}
            />
          </label>
        </div>
        <label className="grid gap-1 text-xs text-muted-foreground">
          {t.program}
          <select name="programId" defaultValue={item.programId ?? ""} className={field}>
            <option value="">—</option>
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="grid gap-2">
          <legend className="text-xs text-muted-foreground">{t.altLabel}</legend>
          {(["ka", "en", "ru"] as const).map((l) => (
            <input
              key={l}
              name={`alt_${l}`}
              maxLength={200}
              defaultValue={item.alt[l] ?? ""}
              placeholder={l.toUpperCase()}
              aria-label={`${t.altLabel} (${l.toUpperCase()})`}
              className={field}
            />
          ))}
          <p className="text-xs text-muted-foreground">{t.altHint}</p>
        </fieldset>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="published"
            defaultChecked={item.published}
            className="size-4 accent-[var(--brass)]"
          />
          {t.published}
        </label>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className={cn(buttonVariants({ size: "lg" }), "h-9 rounded-md px-4")}
          >
            {t.save}
          </button>
          {state.status === "done" ? <span className="text-xs text-brass">{t.done}</span> : null}
          {state.status === "error" ? (
            <span className="text-xs text-destructive">{t.badType}</span>
          ) : null}
        </div>
      </form>

      <form
        action={remove}
        onSubmit={(e) => {
          if (!window.confirm(t.deleteConfirm)) e.preventDefault();
        }}
        className="border-t border-border px-4 py-3"
      >
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="id" value={item.id} />
        <button
          type="submit"
          disabled={removing}
          className="text-xs font-medium text-destructive hover:underline"
        >
          {t.delete}
        </button>
      </form>
    </li>
  );
}
