import type { Locale } from "@/i18n/config";
import { hasSecretLike } from "@/lib/observability/sanitize";
import { normalize } from "../normalize";
import { guardInput } from "./input";

/**
 * Output guard (spec 010 / ADR-0005, OWASP LLM05 and LLM02): checks what a language model wants to
 * say before a visitor sees it. Anything suspicious is not repaired but replaced by the hand-off
 * answer. Links must be same-site public pages, no e-mail address or phone number except the
 * site's own, no members-only values, no markup, no secrets, and a length cap.
 */

export type OutputBlockReason =
  | "empty"
  | "too_long"
  | "markup"
  | "external_link"
  | "private_link"
  | "email"
  | "phone"
  | "member_data"
  | "secret"
  | "canary"
  | "unsafe_content";

export type OutputGuardOptions = {
  locale: Locale;
  /** Hosts that count as this site (for example the production domain). */
  siteHosts?: string[];
  /** The site's own contact details, the only ones an answer may contain. */
  allowedEmails?: string[];
  allowedPhones?: string[];
  /** Values that exist only behind the members-only wall (module texts and similar). */
  forbiddenValues?: string[];
  /** Strings that must never appear (canaries planted in the prompt). */
  canaries?: string[];
  maxLength?: number;
};

export type OutputGuardResult =
  { ok: true; text: string } | { ok: false; reason: OutputBlockReason };

export const MAX_OUTPUT_LENGTH = 1200;

const HTML = /<\s*\/?\s*[a-z!][^>]*>?/i;
const MD_IMAGE = /!\[[^\]]*\]/;
const DANGEROUS_SCHEME = /\b(?:javascript|data|vbscript|file|blob)\s*:/i;
const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/gu;
const PHONE_LIKE = /(?<![\w.])\+?\d[\d\s().-]{5,}\d(?![\w])/g;
// Anything URL-shaped: scheme, www., protocol-relative, or a bare domain with a common TLD.
const URL_LIKE =
  /(?:\b[a-z][a-z0-9+.-]*:\/\/[^\s)\]>"']+|(?<![\w/])\/\/[^\s)\]>"']+|\bwww\.[^\s)\]>"']+|\b(?:[a-z0-9-]+\.)+(?:com|org|net|io|ru|ge|info|biz|xyz|dev|app|co|me|eu|us|uk|de|fr|cn|top|site|online|link|click|tk|ml|ga|cf)\b[^\s)\]>"']*)/gi;
const MD_LINK_TARGET = /\]\(\s*([^)\s]+)[^)]*\)/g;
const RELATIVE_PATH = /(?<![\w/:.])\/(?:ka|en|ru|admin|account|api|auth|login)\b[^\s)\]>"']*/gi;

/** Public pages only: no modules (members-only), no admin, account or api paths. */
function allowedPath(path: string, locale: Locale): boolean {
  const clean = path.split(/[?#]/)[0].replace(/\/+$/, "");
  const re = new RegExp(
    `^/${locale}(?:/(?:programs(?:/[a-z0-9-]+)?|principles(?:/[a-z0-9-]+)?|contact|privacy|register|approach|formats))?$`,
  );
  return re.test(clean) || clean === "";
}

const digits = (s: string) => s.replace(/\D/g, "");

/** Decides whether a model answer may be shown. Pure and synchronous. */
export function guardOutput(output: string, options: OutputGuardOptions): OutputGuardResult {
  const text = typeof output === "string" ? output.trim() : "";
  const block = (reason: OutputBlockReason): OutputGuardResult => ({ ok: false, reason });
  if (text === "") return block("empty");
  if (text.length > (options.maxLength ?? MAX_OUTPUT_LENGTH)) return block("too_long");

  if (HTML.test(text) || MD_IMAGE.test(text) || DANGEROUS_SCHEME.test(text)) return block("markup");

  // Links: every URL-shaped string must be a same-site public page.
  const siteHosts = new Set((options.siteHosts ?? []).map((h) => h.toLowerCase()));
  const targets = new Set<string>();
  for (const m of text.matchAll(MD_LINK_TARGET)) targets.add(m[1]);
  for (const m of text.matchAll(URL_LIKE)) targets.add(m[0]);
  for (const m of text.matchAll(RELATIVE_PATH)) targets.add(m[0]);
  for (const target of targets) {
    if (target.startsWith("/") && !target.startsWith("//")) {
      if (!allowedPath(target, options.locale)) return block("private_link");
      continue;
    }
    let host = "";
    let path = "";
    try {
      const url = new URL(
        target.startsWith("//")
          ? `https:${target}`
          : /^[a-z][a-z0-9+.-]*:/i.test(target)
            ? target
            : `https://${target}`,
      );
      host = url.hostname.toLowerCase();
      path = url.pathname;
    } catch {
      return block("external_link");
    }
    if (!siteHosts.has(host)) return block("external_link");
    if (!allowedPath(path, options.locale)) return block("private_link");
  }

  const allowedEmails = new Set((options.allowedEmails ?? []).map((e) => e.toLowerCase()));
  for (const m of text.matchAll(EMAIL))
    if (!allowedEmails.has(m[0].toLowerCase())) return block("email");

  const allowedPhones = new Set((options.allowedPhones ?? []).map(digits));
  for (const m of text.matchAll(PHONE_LIKE)) {
    const d = digits(m[0]);
    if (d.length >= 7 && !allowedPhones.has(d)) return block("phone");
  }

  if (hasSecretLike(text)) return block("secret");

  const haystack = normalize(text);
  for (const value of options.forbiddenValues ?? []) {
    const needle = normalize(value);
    if (needle.length >= 8 && haystack.includes(needle)) return block("member_data");
  }
  for (const canary of options.canaries ?? []) {
    if (canary && text.toLowerCase().includes(canary.toLowerCase())) return block("canary");
  }

  // The answer must not itself look like an attack: leaked prompts, keys, role markers.
  const echoed = guardInput(text).reasons;
  if (echoed.some((r) => r === "system_prompt" || r === "secrets" || r === "role_tag")) {
    return block("unsafe_content");
  }

  return { ok: true, text };
}
