import { after } from "next/server";
import { z } from "zod";
import { allowClientError } from "@/lib/bot/rate-limit";
import { clientIp, foreignOrigin } from "@/lib/http";
import { logAppError } from "@/lib/observability/app-errors";

/**
 * POST /api/client-error (spec 010 / ADR-0005): the browser error boundaries report one sanitized
 * summary of a client-side crash: error name, digest, page path and the first line of the message.
 * Same-origin only, 2 KB cap, validated, rate limited (10 per 10 minutes per client). The address
 * is used for the limiter only (as an HMAC) and is never stored.
 */
const MAX_BODY_BYTES = 2048;

const bodySchema = z.object({
  name: z.string().max(120).optional(),
  digest: z.string().max(120).optional(),
  route: z.string().min(1).max(400),
  message: z.string().max(600).optional(),
});

const json = (body: unknown, status: number) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  if (foreignOrigin(request)) return json({ error: "forbidden" }, 403);

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return json({ error: "too_large" }, 413);
  const raw = await request.text();
  if (Buffer.byteLength(raw) > MAX_BODY_BYTES) return json({ error: "too_large" }, 413);

  let body: z.infer<typeof bodySchema>;
  try {
    const result = bodySchema.safeParse(JSON.parse(raw));
    if (!result.success) return json({ error: "invalid" }, 400);
    body = result.data;
  } catch {
    return json({ error: "invalid" }, 400);
  }

  if (!(await allowClientError(clientIp(request)))) return json({ error: "rate_limited" }, 429);

  // logAppError sanitizes every field again and never throws.
  after(() =>
    logAppError({
      kind: "client",
      route: body.route,
      name: body.name,
      digest: body.digest,
      message: body.message,
    }),
  );
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
