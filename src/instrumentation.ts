import type { Instrumentation } from "next";

/** Next.js errors that are control flow, not failures. */
const IGNORED = /^(NEXT_REDIRECT|NEXT_NOT_FOUND|NEXT_HTTP_ERROR_FALLBACK|DYNAMIC_SERVER_USAGE)/;

/**
 * Server error capture (spec 010 / ADR-0005): a sanitized summary goes to app_errors. The route is
 * the route pattern Next.js reports (for example /[lang]/programs/[slug]), never the request URL.
 * Request bodies, headers, cookies and stack traces are not read. This must never throw.
 */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  try {
    if (process.env.NEXT_RUNTIME === "edge") return;
    const error = (typeof err === "object" && err !== null ? err : {}) as {
      name?: unknown;
      message?: unknown;
      digest?: unknown;
    };
    const digest = typeof error.digest === "string" ? error.digest : "";
    const message = typeof error.message === "string" ? error.message : String(err ?? "");
    if (IGNORED.test(digest) || IGNORED.test(message)) return;

    const { logAppError } = await import("@/lib/observability/app-errors");
    await logAppError({
      kind: "server",
      route: context?.routePath || request?.path || "/",
      name: error.name,
      digest,
      message,
    });
  } catch {
    // Logging must never break the request that already failed.
  }
};
