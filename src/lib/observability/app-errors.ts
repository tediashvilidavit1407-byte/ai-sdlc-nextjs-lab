import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  sanitizeBlockedHost,
  sanitizeDigest,
  sanitizeName,
  sanitizePath,
  sanitizeText,
} from "./sanitize";

/**
 * Writes to the observability tables (ADR-0005) through the service role. Everything here fails
 * open: a missing migration, a database error or a timeout never reaches the caller, and logging
 * a failure of the logger is never attempted (no recursion).
 */

const TIMEOUT_MS = 3000;
const CLEANUP_THROTTLE_MS = 60 * 60 * 1000;

let inflight = 0;
const MAX_INFLIGHT = 10;
let lastCleanupAttempt = 0;

async function withTimeout<T>(work: PromiseLike<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), TIMEOUT_MS);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Runs one rpc; swallows everything. Nothing in here calls the loggers again (no recursion), and
 * at most MAX_INFLIGHT writes run at once, so an error storm cannot pile up database calls.
 */
async function safeRpc(fn: string, args: Record<string, unknown>): Promise<boolean> {
  if (inflight >= MAX_INFLIGHT) return false;
  inflight += 1;
  try {
    const { error } = await withTimeout(createAdminClient().rpc(fn, args));
    if (error) {
      console.warn(`[observability] ${fn} unavailable: ${sanitizeText(error.message, 120)}`);
      return false;
    }
    return true;
  } catch (e) {
    console.warn(
      `[observability] ${fn} failed: ${sanitizeText(e instanceof Error ? e.message : "error", 120)}`,
    );
    return false;
  } finally {
    inflight -= 1;
  }
}

export type AppErrorInput = {
  kind: "server" | "client";
  route: string;
  name?: unknown;
  digest?: unknown;
  message?: unknown;
};

/** Records one sanitized error (deduplicated per day in the database). Never throws. */
export async function logAppError(input: AppErrorInput): Promise<boolean> {
  try {
    return await safeRpc("log_app_error", {
      p_kind: input.kind,
      p_route: sanitizePath(input.route),
      p_name: sanitizeName(input.name),
      p_digest: sanitizeDigest(input.digest),
      p_message: sanitizeText(input.message),
    });
  } catch {
    return false;
  }
}

/** Records one CSP violation summary: directive, blocked host and page path, never a full URL. */
export async function logCspViolation(input: {
  directive: unknown;
  blocked: unknown;
  page: unknown;
}): Promise<boolean> {
  try {
    const directive =
      typeof input.directive === "string"
        ? (/^[a-z-]{1,40}/i.exec(input.directive.trim())?.[0].toLowerCase() ?? "")
        : "";
    if (!directive) return false;
    return await safeRpc("log_csp_violation", {
      p_directive: directive,
      p_blocked_host: sanitizeBlockedHost(input.blocked),
      p_page_path: sanitizePath(input.page),
    });
  } catch {
    return false;
  }
}

/**
 * Daily retention. The database function claims the run atomically, so calling this often is safe;
 * the in-memory throttle only avoids a needless round trip on every admin page view.
 */
export async function runObservabilityCleanup(now: number = Date.now()): Promise<void> {
  try {
    if (now - lastCleanupAttempt < CLEANUP_THROTTLE_MS) return;
    lastCleanupAttempt = now;
    await safeRpc("observability_cleanup", {});
  } catch {
    // Housekeeping must never break a page.
  }
}

/** Test helper: forget the throttle. */
export function resetObservabilityState() {
  lastCleanupAttempt = 0;
  inflight = 0;
}
