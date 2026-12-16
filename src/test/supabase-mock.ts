import { vi } from "vitest";

/** One recorded query: table, the chain of calls and their arguments. */
export type Call = { table: string; ops: Array<[string, unknown[]]> };

/**
 * Minimal chainable Supabase client for unit tests. Every builder method is recorded;
 * awaiting the chain (or calling maybeSingle/single) resolves to `respond(call)`.
 */
export function mockSupabase(
  respond: (call: Call) => { data?: unknown; error?: unknown; count?: number } = () => ({
    data: null,
  }),
) {
  const calls: Call[] = [];
  const from = vi.fn((table: string) => {
    const call: Call = { table, ops: [] };
    calls.push(call);
    const result = () => Promise.resolve({ data: null, error: null, ...respond(call) });
    const builder: Record<string, unknown> = {};
    for (const op of [
      "select",
      "insert",
      "update",
      "upsert",
      "delete",
      "eq",
      "neq",
      "gt",
      "gte",
      "lt",
      "lte",
      "is",
      "not",
      "order",
      "limit",
    ]) {
      builder[op] = (...args: unknown[]) => {
        call.ops.push([op, args]);
        return builder;
      };
    }
    builder.maybeSingle = () => {
      call.ops.push(["maybeSingle", []]);
      return result();
    };
    builder.single = builder.maybeSingle;
    builder.then = (ok: (v: unknown) => unknown, fail?: (e: unknown) => unknown) =>
      result().then(ok, fail);
    return builder;
  });
  return { client: { from }, calls };
}

/** The first argument of the first `op` in a call, e.g. the row passed to insert(). */
export const arg = (call: Call | undefined, op: string) =>
  call?.ops.find(([name]) => name === op)?.[1][0];

export function form(values: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) fd.set(k, v);
  return fd;
}
