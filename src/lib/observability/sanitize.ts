/**
 * Sanitizers for everything that may reach the error and CSP logs (ADR-0005). Pure functions, no
 * dependencies, so the browser error boundary may import them too.
 * Removes e-mail addresses, phone numbers, JWTs, Supabase keys, long hex/base64 tokens, UUIDs,
 * query strings and file paths; replaces ids in URL paths by [id]; truncates to 200 characters.
 */

export const MAX_FIELD = 200;
const MAX_NAME = 60;

const JWT = /\beyJ[\w-]{5,}\.[\w-]{5,}\.[\w-]*/g;
const SUPABASE_KEY = /\b(?:sb_(?:secret|publishable)_|sbp_|sbs_)[\w-]{8,}/gi;
const BEARER = /\bbearer\s+[\w.~+/=-]{8,}/gi;
const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/gu;
const URL_WITH_TAIL = /(\bhttps?:\/\/[^\s?#"'<>)]+)[?#][^\s"'<>)]*/gi;
const QUERY_PAIRS = /[?&][\w%.[\]-]{1,40}=[^\s&"'<>]*/g;
const UUID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
const FILE_URL = /\bfile:\/\/\S+/gi;
const WINDOWS_PATH = /\b[A-Za-z]:[\\/][^\s"'<>|]*/g;
const UNIX_PATH = /(?<![\w.:/-])(?:\/[\w.@()[\]~-]+){3,}(?:\.\w{1,5})?(?::\d+){0,2}/g;
// International numbers and Georgian mobile numbers (5xx xx xx xx), with the usual separators.
const PHONE_LIKE = /(?<![\w.])\+?\d[\d\s().-]{5,}\d(?![\w])/g;
const LONG_HEX = /\b[0-9a-f]{24,}\b/gi;
const LONG_TOKEN = /\b(?=[A-Za-z0-9_+/=-]*\d)(?=[A-Za-z0-9_+/=-]*[A-Za-z])[A-Za-z0-9_+/=-]{32,}/g;

const digitCount = (s: string) => s.replace(/\D/g, "").length;

/** Removes personal data and secrets from free text and cuts it to its first line, 200 characters. */
export function sanitizeText(input: unknown, max = MAX_FIELD): string {
  if (typeof input !== "string") return "";
  // Only the first non-empty line: later lines of an error are usually stack frames with paths.
  const firstLine = input.split(/\r?\n/).find((l) => l.trim() !== "") ?? "";
  let text = firstLine
    .normalize("NFKC")
    .replace(/[\u0000-\u001f\u007f​-‏‪-‮⁠-⁤﻿]/g, "")
    .replace(JWT, "[token]")
    .replace(SUPABASE_KEY, "[token]")
    .replace(BEARER, "[token]")
    .replace(EMAIL, "[email]")
    .replace(URL_WITH_TAIL, "$1")
    .replace(QUERY_PAIRS, "")
    .replace(UUID, "[id]")
    .replace(FILE_URL, "[path]")
    .replace(WINDOWS_PATH, "[path]")
    .replace(UNIX_PATH, "[path]")
    .replace(PHONE_LIKE, (m) => (digitCount(m) >= 7 ? "[phone]" : m))
    .replace(LONG_HEX, "[token]")
    .replace(LONG_TOKEN, "[token]")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length > max) text = `${text.slice(0, max - 1)}…`;
  return text;
}

const ID_SEGMENT = [
  /^\d+$/,
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  /^[0-9a-f]{16,}$/i,
  /^(?=.*\d)(?=.*[A-Za-z])[A-Za-z0-9_-]{20,}$/,
  /@/,
];

/**
 * Route path for the logs: no query or fragment, ids and UUIDs replaced by [id], at most 200
 * characters. Slugs (words with hyphens) and Next.js route patterns such as /[lang]/programs/[slug]
 * are kept. Anything that is not a path becomes "/".
 */
export function sanitizePath(input: unknown): string {
  if (typeof input !== "string") return "/";
  let path = input.trim();
  // Absolute URL: keep the path only (the host is the site's own, or irrelevant).
  const absolute = /^[a-z][a-z0-9+.-]*:\/\/[^/?#]*/i.exec(path);
  if (absolute) path = path.slice(absolute[0].length) || "/";
  path = path.split(/[?#]/)[0];
  if (!path.startsWith("/")) return "/";
  const segments = path
    .split("/")
    .slice(1)
    .map((raw) => {
      let segment = raw;
      try {
        segment = decodeURIComponent(raw);
      } catch {
        return "[id]";
      }
      if (segment.startsWith("[") && segment.endsWith("]")) return segment;
      return ID_SEGMENT.some((re) => re.test(segment)) ? "[id]" : sanitizeSegment(segment);
    });
  const result = `/${segments.join("/")}`;
  return result.length > MAX_FIELD ? result.slice(0, MAX_FIELD) : result;
}

function sanitizeSegment(segment: string): string {
  // Keep letters of any script, digits and hyphens, underscores, dots; drop everything else.
  const cleaned = segment.replace(/[^\p{L}\p{N}._-]/gu, "");
  return cleaned.slice(0, 80);
}

/** Error class name: identifier characters only, otherwise "Error". */
export function sanitizeName(input: unknown): string {
  if (typeof input !== "string") return "Error";
  const name = input.trim();
  return /^[A-Za-z][\w$.]{0,59}$/.test(name) && name.length <= MAX_NAME ? name : "Error";
}

/** Next.js error digest: a short hash. Anything else is dropped (a numeric digest is not a phone number). */
export function sanitizeDigest(input: unknown): string {
  if (typeof input !== "string") return "";
  return /^[\w-]{1,60}$/.test(input.trim()) ? input.trim() : "";
}

/** Host of a blocked CSP resource, or the keyword (inline, eval, data, blob...). Never a full URL. */
export function sanitizeBlockedHost(input: unknown): string {
  if (typeof input !== "string") return "";
  const value = input.trim();
  if (value === "") return "";
  if (/^[a-z-]{1,20}$/i.test(value)) return value.toLowerCase(); // inline, eval, data, blob, self
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(value)?.[1]?.toLowerCase();
  if (scheme && !["http", "https", "ws", "wss"].includes(scheme)) return scheme;
  try {
    const host = new URL(value).host.toLowerCase();
    return /^[a-z0-9.:[\]-]{1,100}$/.test(host) ? host : "";
  } catch {
    return "";
  }
}

const SECRET_PATTERNS = [JWT, SUPABASE_KEY, BEARER, LONG_HEX, LONG_TOKEN].map(
  (re) => new RegExp(re.source, re.flags.replace("g", "")),
);

/** True when the text contains something shaped like a JWT, a Supabase key or a long token. */
export function hasSecretLike(text: string): boolean {
  return SECRET_PATTERNS.some((re) => re.test(text));
}
