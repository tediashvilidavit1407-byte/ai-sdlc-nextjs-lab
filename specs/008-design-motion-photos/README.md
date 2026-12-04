# 008 — Design polish, motion, site photos

Davit approved the ★ options on 2026-12-05:

- **Visual direction:** "tactical journal".
- **Motion:** light, CSS-only.
- **Photos:** his own photos, uploaded through the admin panel.

## Design

- Film-grain texture: an inline SVG noise overlay (`.grain` on `<body>`). It makes no network request.
- Georgian headings are set at weight 700 (`:lang(ka) .font-heading`).
- Program cards lift with a brass glow (`.lift`). Section eyebrows get a brass hairline that draws in.

## Motion (no JavaScript, respects `prefers-reduced-motion`)

- Hero entrance: staggered `.enter`. The h1 only slides (`.enter-lcp`) and never starts invisible, so LCP is not delayed.
- Scroll reveal uses scroll-driven animations (`animation-timeline: view()`). Browsers without support show the content immediately.
- Topographic lines drift slowly (`.drift`), and the hero photo zooms out slowly (`.ken-burns`).
- Page changes cross-fade through React `<ViewTransition>` around the page content (Next 16.4 needs no config flag).

## Photos

- Migration `20261205090000_site_media.sql` adds:
  - tables `media` and `media_translations` (alt text and caption per language);
  - the public bucket `site-media`, which accepts WebP only.
- Access rules (RLS):
  - anyone can read published rows;
  - only admins can write, upload or delete, scoped to `authenticated` because `is_admin()` is not executable by anon.
- Admin page `/[lang]/admin/media`:
  - upload several photos at once, sent one Server Action per file;
  - set placement (hero / gallery / program cover), program, order, alt text in ka/en/ru and visibility;
  - delete a photo, which removes both the row and the file.
- Server processing (`src/lib/media/process.ts`, sharp):
  1. Checks magic bytes.
  2. Applies EXIF orientation.
  3. **Strips all metadata (GPS, device, time).**
  4. Caps the long edge at 2400 px and encodes WebP q80.
  5. Builds a 16 px blur preview.
- Display uses `next/image` (AVIF/WebP, responsive `sizes`, blur placeholder).
  - The hero image is `priority`; the gallery and covers load lazily.
  - Each section is hidden while there are no published photos.
- Caching: `getMedia()` uses `"use cache"` with tag `media`. Admin actions call `updateTag("media")`, so changes appear immediately.

## Verification

- Unit tests:
  - `sniffImage` rejects SVG and HEIC;
  - `processImage` rotates, resizes and strips EXIF;
  - 35 tests pass in total.
- RLS:
  - anon cannot upload (AccessDenied);
  - anon sees 0 unpublished and 4 published photos;
  - anon updates change 0 rows.
- Browser, with a temporary admin:
  - the admin page lists the photos;
  - changing a photo to a program cover shows it on the landing page immediately (runtime invalidation works);
  - deleting through the UI removes the row and the file.
- Test data and the test user were removed afterwards.

## Notes

- An incremental `next build` reused stale cached DB results in prerendered pages. `scripts/start-site.ps1` now deletes `.next` before rebuilding.
- HEIC is not accepted, because prebuilt sharp cannot decode it. Phones should share as JPEG ("most compatible").
