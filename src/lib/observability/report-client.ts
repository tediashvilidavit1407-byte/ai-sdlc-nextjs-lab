import { sanitizeDigest, sanitizeName, sanitizePath, sanitizeText } from "./sanitize";

/**
 * Browser side of the error log (spec 010): called from the error boundaries. Sends only the error
 * name, digest, page path and the sanitized first line of the message, once per distinct error and
 * at most three per page load. No cookies are involved and failures are ignored. Must not import
 * zod (client bundle, CSP).
 */
const sent = new Set<string>();
const MAX_REPORTS = 3;

export function reportClientError(error: unknown, pathname: string): void {
  try {
    const e = (typeof error === "object" && error !== null ? error : {}) as {
      name?: unknown;
      message?: unknown;
      digest?: unknown;
    };
    const payload = {
      name: sanitizeName(e.name),
      digest: sanitizeDigest(e.digest),
      route: sanitizePath(pathname),
      message: sanitizeText(typeof e.message === "string" ? e.message : String(error ?? "")),
    };
    const key = `${payload.name}|${payload.digest}|${payload.route}`;
    if (sent.has(key) || sent.size >= MAX_REPORTS) return;
    sent.add(key);
    void fetch("/api/client-error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Reporting must never break the error page.
  }
}

/** Test helper. */
export function resetClientReports() {
  sent.clear();
}
