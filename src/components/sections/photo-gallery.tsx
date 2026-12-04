import Image from "next/image";
import type { MediaItem } from "@/lib/media/schema";

/** Photo gallery (masonry columns). Images load lazily with a blurred preview. */
export function PhotoGallery({ items }: { items: MediaItem[] }) {
  return (
    <ul className="columns-1 gap-4 sm:columns-2 lg:columns-3 [&>li]:mb-4">
      {items.map((m) => (
        <li key={m.id} className="reveal break-inside-avoid">
          <figure className="group relative overflow-hidden rounded-sm border border-border bg-ink">
            <Image
              src={m.src}
              alt={m.alt}
              width={m.width}
              height={m.height}
              sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
              placeholder="blur"
              blurDataURL={m.blurDataUrl}
              className="h-auto w-full transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
            {m.caption ? (
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/90 to-transparent px-4 pt-10 pb-3 text-sm">
                {m.caption}
              </figcaption>
            ) : null}
          </figure>
        </li>
      ))}
    </ul>
  );
}
