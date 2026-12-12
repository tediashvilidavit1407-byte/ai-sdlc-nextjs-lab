import { getSiteSettings } from "@/lib/site/settings";
import { CHAT_LIMITS, freeTierAllowed, providerOrder, turnstileRequired } from "@/lib/chat/config";
import { loadKnowledge } from "@/lib/chat/knowledge";
import { buildSystemPrompt } from "@/lib/chat/prompt";
import { buildAttempts } from "@/lib/chat/providers";
import { describeError, streamWithFallback } from "@/lib/chat/providers/fallback";
import { clientIp, createRateLimiter } from "@/lib/chat/rate-limit";
import { chatRequestSchema, MAX_BODY_BYTES } from "@/lib/chat/schema";
import { verifyTurnstile } from "@/lib/chat/turnstile";

/**
 * POST /api/chat: the site assistant (specs/009-site-chatbot).
 * - Answers only from public site content (publishable key); never uses the service role key.
 * - Nothing is stored and message text is never logged; logs carry only error kinds.
 * - Protection: Turnstile (required on Vercel), size caps, a best-effort per-IP limit here,
 *   plus the Vercel WAF rate-limit rule on this path (configured in the dashboard).
 * Errors are JSON `{ error: code }`; a successful answer streams as plain text.
 */
export const maxDuration = 30;

const allow = createRateLimiter(CHAT_LIMITS.rateLimitPerMinute, 60_000);

type ErrorCode = "invalid" | "too_large" | "rate_limited" | "bot_check" | "region" | "unavailable";

function fail(code: ErrorCode, status: number) {
  return Response.json({ error: code }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  let order = providerOrder();
  if (order.length === 0) return fail("unavailable", 503);

  // Google's free tier may not be offered in the EEA, Switzerland or the UK.
  if (!freeTierAllowed(request.headers.get("x-vercel-ip-country"))) {
    order = order.filter((p) => p !== "gemini");
    if (order.length === 0) return fail("region", 403);
  }

  const ip = clientIp(request.headers);
  if (!allow(ip ?? "unknown")) return fail("rate_limited", 429);

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return fail("too_large", 413);
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return fail("too_large", 413);

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return fail("invalid", 400);
  }
  const parsed = chatRequestSchema.safeParse(json);
  if (!parsed.success) return fail("invalid", 400);
  const { locale, messages, turnstileToken } = parsed.data;

  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (turnstileRequired() && !secret) return fail("unavailable", 503);
  if (secret && !(await verifyTurnstile(turnstileToken, secret, ip))) {
    return fail("bot_check", 403);
  }

  const controller = new AbortController();
  request.signal.addEventListener("abort", () => controller.abort(), { once: true });

  let answer: AsyncGenerator<string>;
  let first: IteratorResult<string>;
  try {
    const [knowledge, site] = await Promise.all([loadKnowledge(locale), getSiteSettings(locale)]);
    const attempts = buildAttempts(order, {
      system: buildSystemPrompt(locale, knowledge, site.brandName),
      messages,
      maxOutputTokens: CHAT_LIMITS.maxOutputTokens,
      signal: controller.signal,
    });
    answer = streamWithFallback(attempts);
    first = await answer.next();
  } catch (e) {
    console.error(`[chat] no answer (${describeError(e)})`);
    return fail("unavailable", 503);
  }

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      if (!first.done) c.enqueue(encoder.encode(first.value));
    },
    async pull(c) {
      try {
        const { value, done } = await answer.next();
        if (done) c.close();
        else c.enqueue(encoder.encode(value));
      } catch (e) {
        if (!controller.signal.aborted) console.error(`[chat] stream broke (${describeError(e)})`);
        c.close();
      }
    },
    cancel() {
      controller.abort();
      void answer.return(undefined);
    },
  });

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
