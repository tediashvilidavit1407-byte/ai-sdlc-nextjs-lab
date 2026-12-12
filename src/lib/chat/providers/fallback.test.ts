import { describe, expect, it, vi } from "vitest";
import { describeError, streamWithFallback } from "./fallback";
import type { Attempt } from "./types";

const ok = (label: string, ...pieces: string[]): Attempt => ({
  label,
  async *run() {
    for (const p of pieces) yield p;
  },
});
const failing = (label: string, error: unknown, ...before: string[]): Attempt => ({
  label,
  async *run() {
    for (const p of before) yield p;
    throw error;
  },
});

async function collect(it: AsyncIterable<string>) {
  const out: string[] = [];
  for await (const p of it) out.push(p);
  return out;
}

describe("streamWithFallback", () => {
  it("streams the first provider that answers", async () => {
    const log = vi.fn();
    expect(await collect(streamWithFallback([ok("a", "x", "y"), ok("b", "z")], log))).toEqual([
      "x",
      "y",
    ]);
    expect(log).not.toHaveBeenCalled();
  });

  it("skips a provider that fails or stays empty before its first text", async () => {
    const log = vi.fn();
    const out = await collect(
      streamWithFallback(
        [
          failing("a", Object.assign(new Error("secret text"), { status: 429 })),
          ok("b"),
          ok("c", "z"),
        ],
        log,
      ),
    );
    expect(out).toEqual(["z"]);
    expect(log).toHaveBeenCalledTimes(2);
    expect(log.mock.calls.join(" ")).not.toContain("secret text");
  });

  it("never mixes two answers once text has started", async () => {
    const it = streamWithFallback(
      [failing("a", new Error("cut"), "half"), ok("b", "other")],
      vi.fn(),
    );
    await expect(collect(it)).rejects.toThrow("cut");
  });

  it("throws when every provider fails", async () => {
    await expect(
      collect(streamWithFallback([failing("a", new Error("x"))], vi.fn())),
    ).rejects.toThrow("All chat providers failed");
  });

  it("describes errors without their message text", () => {
    expect(describeError(Object.assign(new TypeError("visitor said X"), { status: 500 }))).toBe(
      "TypeError 500",
    );
    expect(describeError("visitor said X")).toBe("unknown error");
  });
});
