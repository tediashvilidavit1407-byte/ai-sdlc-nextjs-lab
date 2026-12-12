/**
 * SEC-005: receives CSP violation reports from browsers (enforced policy, report-uri)
 * and writes a short, bounded summary to the server log. Nothing is stored.
 */
const MAX_BODY = 8 * 1024;

type Report = Record<string, unknown>;

function pick(r: Report, ...keys: string[]): string {
  for (const k of keys) {
    const v = r[k];
    if (typeof v === "string") return v.slice(0, 200);
  }
  return "";
}

function summarize(r: Report) {
  // Strip query strings: they can carry tokens or personal data.
  const strip = (u: string) => u.split(/[?#]/)[0];
  return {
    directive: pick(r, "effective-directive", "effectiveDirective", "violated-directive"),
    blocked: strip(pick(r, "blocked-uri", "blockedURL")),
    page: strip(pick(r, "document-uri", "documentURL")),
  };
}

export async function POST(request: Request) {
  const text = (await request.text()).slice(0, MAX_BODY);
  try {
    const body: unknown = JSON.parse(text);
    // Legacy report-uri: { "csp-report": {...} }; Reporting API: [{ type, body }].
    const reports: Report[] = Array.isArray(body)
      ? body.map((e) => (e as { body?: Report }).body ?? {})
      : [((body as { "csp-report"?: Report })["csp-report"] ?? {}) as Report];
    for (const r of reports.slice(0, 10)) console.warn("[csp] violation", summarize(r));
  } catch {
    // Malformed report: ignore.
  }
  return new Response(null, { status: 204 });
}
