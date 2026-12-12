/**
 * Site chatbot (specs/009-site-chatbot): limits and provider settings.
 *
 * Environment variables (names only; values live in Vercel, never in Git):
 * - GOOGLE_GENERATIVE_AI_API_KEY   Gemini API key (primary provider, free tier)
 * - ANTHROPIC_API_KEY              Claude API key (optional fallback; off while unset)
 * - CHAT_PROVIDER                  "gemini" (default), "anthropic" (Claude first) or "off"
 * - NEXT_PUBLIC_TURNSTILE_SITE_KEY Cloudflare Turnstile site key (browser)
 * - TURNSTILE_SECRET_KEY           Cloudflare Turnstile secret (server)
 */

export const CHAT_LIMITS = {
  /** Longest visitor message, in characters. */
  maxUserChars: 500,
  /** Longest assistant message sent back as history, in characters. */
  maxAssistantChars: 2500,
  /** Most messages (visitor + assistant) in one request; the window keeps the last ones. */
  maxMessages: 12,
  /** Whole conversation sent in one request, in characters. */
  maxTotalChars: 10_000,
  /** Longest answer the model may write, in tokens. */
  maxOutputTokens: 700,
  /** Best-effort per-IP limit inside one server instance (the Vercel WAF rule is the real one). */
  rateLimitPerMinute: 8,
} as const;

/** Gemini models, tried in order (both stable on the free tier per Google's model list, 2026-10). */
export const GEMINI_MODELS = ["gemini-3.6-flash", "gemini-3.5-flash-lite"] as const;
/** Claude fallback model (used only when ANTHROPIC_API_KEY is set). */
export const CLAUDE_MODEL = "claude-haiku-5-5";

export type ProviderName = "gemini" | "anthropic";

type Env = Record<string, string | undefined>;

/** Providers to try, in order. Empty when the chat is switched off or has no key. */
export function providerOrder(env: Env = process.env): ProviderName[] {
  const mode = (env.CHAT_PROVIDER ?? "gemini").trim().toLowerCase();
  if (mode === "off") return [];
  const available: ProviderName[] = [];
  if (env.GOOGLE_GENERATIVE_AI_API_KEY) available.push("gemini");
  if (env.ANTHROPIC_API_KEY) available.push("anthropic");
  return mode === "anthropic" ? available.reverse() : available;
}

/** On Vercel (production and preview) the bot check is required; locally it is optional. */
export function turnstileRequired(env: Env = process.env): boolean {
  return Boolean(env.VERCEL);
}

/**
 * Whether the chat button is shown. On Vercel it needs a provider key and both Turnstile keys,
 * so the live site never shows a chat that would only answer with errors.
 */
export function chatEnabled(env: Env = process.env): boolean {
  if (providerOrder(env).length === 0) return false;
  if (!turnstileRequired(env)) return true;
  return Boolean(env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY);
}

/**
 * Google's Gemini API terms (effective 2026-03-23, "Use Restrictions"): only Paid Services may be
 * offered to users in the EEA, Switzerland and the UK. The free tier is used here, so the chat
 * is not offered there. Country comes from Vercel's `x-vercel-ip-country` header.
 */
const PAID_ONLY_COUNTRIES = new Set([
  // EU
  "AT",
  "BE",
  "BG",
  "HR",
  "CY",
  "CZ",
  "DK",
  "EE",
  "FI",
  "FR",
  "DE",
  "GR",
  "HU",
  "IE",
  "IT",
  "LV",
  "LT",
  "LU",
  "MT",
  "NL",
  "PL",
  "PT",
  "RO",
  "SK",
  "SI",
  "ES",
  "SE",
  // rest of the EEA, Switzerland, United Kingdom
  "IS",
  "LI",
  "NO",
  "CH",
  "GB",
]);

export function freeTierAllowed(country: string | null | undefined): boolean {
  if (!country) return true;
  return !PAID_ONLY_COUNTRIES.has(country.trim().toUpperCase());
}
