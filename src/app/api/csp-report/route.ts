import { after } from "next/server";
import { allowCspReport } from "@/lib/bot/rate-limit";
import { clientIp } from "@/lib/http";
import { logCspViolation } from "@/lib/observability/app-errors";

/**
 * SEC-005: receives CSP violation reports from browsers (enforced policy, report-uri), writes a
 * short, bounded summary to the server log and (spec 010) a daily counter per directive, blocked
 * host and page path to csp_violations: host only, no query, no full URLs, no addresses. Reports
 * are rate limited and the database caps new distinct rows per day.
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
    const summaries = reports.slice(0, 10).map(summarize);
    for (const s of summaries) console.warn("[csp] violation", s);
    if (summaries.length > 0 && (await allowCspReport(clientIp(request)))) {
      after(async () => {
        for (const s of summaries)
          await logCspViolation({ directive: s.directive, blocked: s.blocked, page: s.page });
      });
    }
  } catch {
    // Malformed report: ignore.
  }
  return new Response(null, { status: 204 });
}
