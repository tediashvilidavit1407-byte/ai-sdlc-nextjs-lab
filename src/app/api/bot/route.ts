import { after } from "next/server";
import { z } from "zod";
import { getDictionary } from "@/app/[lang]/dictionaries";
import { locales } from "@/i18n/config";
import { REGISTRATION_OPEN } from "@/lib/auth/registration";
import { buildAnswer } from "@/lib/bot/answer";
import { loadBotContent } from "@/lib/bot/content";
import { logBotEvent } from "@/lib/bot/events";
import { QUICK_REPLY_IDS } from "@/lib/bot/intents";
import { allowBotMessage } from "@/lib/bot/rate-limit";
import { route } from "@/lib/bot/router";

/**
 * POST /api/bot (spec 009): answers a visitor question with the deterministic router.
 * Nothing the visitor typed is logged or stored; only anonymous statistics (intent, route, latency).
 */
const MAX_BODY_BYTES = 2048;

const bodySchema = z
  .object({
    locale: z.enum(locales),
    message: z.string().trim().min(1).max(300).optional(),
    intent: z.enum(QUICK_REPLY_IDS).optional(),
  })
  .refine((b) => (b.message === undefined) !== (b.intent === undefined));

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";
}

/** Same-origin check: a browser-sent Origin must match the host the request was addressed to. */
function foreignOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host") ||
    new URL(request.url).host;
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

export async function POST(request: Request) {
  const started = Date.now();
  if (foreignOrigin(request)) return json({ error: "forbidden" }, 403);

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return json({ error: "too_large" }, 413);
  const raw = await request.text();
  if (Buffer.byteLength(raw) > MAX_BODY_BYTES) return json({ error: "too_large" }, 413);

  let parsed: z.infer<typeof bodySchema>;
  try {
    const result = bodySchema.safeParse(JSON.parse(raw));
    if (!result.success) return json({ error: "invalid" }, 400);
    parsed = result.data;
  } catch {
    return json({ error: "invalid" }, 400);
  }

  const { locale } = parsed;
  try {
    const t = (await getDictionary(locale)).bot;

    if (!(await allowBotMessage(clientIp(request)))) {
      return json({ text: t.rateLimited, links: [], quickReplies: [], route: "handoff" }, 429);
    }

    const content = await loadBotContent(locale);
    const match = parsed.intent
      ? { intent: parsed.intent, score: 1 }
      : {
          ...route(parsed.message ?? "", { principleTitles: content.principles }),
          query: parsed.message,
        };
    const answer = buildAnswer(match, { locale, content, t, registrationOpen: REGISTRATION_OPEN });

    const latencyMs = Date.now() - started;
    after(() => logBotEvent({ locale, intent: answer.intent, route: answer.route, latencyMs }));

    return json({
      text: answer.text,
      links: answer.links,
      quickReplies: answer.quickReplies,
      route: answer.route,
    });
  } catch (e) {
    // Never include the request body here: it holds the visitor's words.
    console.error(`[bot] failed: ${e instanceof Error ? e.name : "error"}`);
    return json({ error: "internal" }, 500);
  }
}
