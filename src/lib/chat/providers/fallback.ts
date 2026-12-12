import type { Attempt } from "./types";

/** Short, content-free description of an error for the server log (never message text). */
export function describeError(e: unknown): string {
  if (e && typeof e === "object") {
    const o = e as { name?: unknown; status?: unknown };
    const name = typeof o.name === "string" ? o.name : "Error";
    return typeof o.status === "number" ? `${name} ${o.status}` : name;
  }
  return "unknown error";
}

/**
 * Runs the attempts in order and streams the first one that produces text.
 * An attempt that fails (or returns nothing) before its first piece of text is skipped;
 * once text has been sent, a later failure ends the stream (no mixing of two answers).
 */
export async function* streamWithFallback(
  attempts: Attempt[],
  log: (message: string) => void = console.warn,
): AsyncGenerator<string> {
  for (const attempt of attempts) {
    let started = false;
    try {
      for await (const piece of attempt.run()) {
        started = true;
        yield piece;
      }
      if (started) return;
      log(`[chat] ${attempt.label}: empty answer; trying the next provider.`);
    } catch (e) {
      if (started) throw e;
      log(`[chat] ${attempt.label} failed (${describeError(e)}); trying the next provider.`);
    }
  }
  throw new Error("All chat providers failed");
}
