import { locales } from "@/i18n/config";

export type TextPart = { type: "text"; value: string } | { type: "link"; href: string };

const SITE_PATH = new RegExp(
  `(?<![\\w/])/(?:${locales.join("|")})(?:/[a-z0-9-]+)*(?![\\w/-])`,
  "g",
);

/**
 * Splits an answer into plain text and links to pages of THIS site (paths like /ka/contact).
 * External URLs stay plain text, so the bot can never send visitors to another website.
 */
export function splitSiteLinks(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const m of text.matchAll(SITE_PATH)) {
    const start = m.index ?? 0;
    if (start > last) parts.push({ type: "text", value: text.slice(last, start) });
    parts.push({ type: "link", href: m[0] });
    last = start + m[0].length;
  }
  if (last < text.length) parts.push({ type: "text", value: text.slice(last) });
  return parts;
}
