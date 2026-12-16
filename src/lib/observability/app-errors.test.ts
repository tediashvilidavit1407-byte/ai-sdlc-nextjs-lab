// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const rpc = vi.fn();
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc }) }));
const { logAppError, logCspViolation, resetObservabilityState, runObservabilityCleanup } =
  await import("./app-errors");

describe("observability writers", () => {
  beforeEach(() => {
    rpc.mockReset().mockResolvedValue({ data: true, error: null });
    resetObservabilityState();
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  it("logAppError sanitizes every field before the rpc", async () => {
    await logAppError({
      kind: "client",
      route: "/ka/programs/12?token=abc",
      name: "TypeError: boom",
      digest: "a@b.co",
      message: "Failed for ana@mail.example\n    at C:\\x\\y.ts:1:1",
    });
    expect(rpc).toHaveBeenCalledWith("log_app_error", {
      p_kind: "client",
      p_route: "/ka/programs/[id]",
      p_name: "Error",
      p_digest: "",
      p_message: "Failed for [email]",
    });
  });

  it("logCspViolation stores host and path only", async () => {
    await logCspViolation({
      directive: "script-src-elem 'self'",
      blocked: "https://evil.example/x.js?token=s",
      page: "https://site.example/en/programs/mission-command?x=1",
    });
    expect(rpc).toHaveBeenCalledWith("log_csp_violation", {
      p_directive: "script-src-elem",
      p_blocked_host: "evil.example",
      p_page_path: "/en/programs/mission-command",
    });
    await logCspViolation({ directive: "", blocked: "x", page: "/" });
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("fails open when the migration is missing, the call throws or it hangs", async () => {
    rpc.mockResolvedValue({
      data: null,
      error: { message: "function public.log_app_error does not exist" },
    });
    await expect(logAppError({ kind: "server", route: "/", name: "E" })).resolves.toBe(false);
    rpc.mockRejectedValue(new Error("network"));
    await expect(logAppError({ kind: "server", route: "/", name: "E" })).resolves.toBe(false);
    rpc.mockImplementation(() => {
      throw new Error("sync throw");
    });
    await expect(logCspViolation({ directive: "img-src", blocked: "", page: "/" })).resolves.toBe(
      false,
    );
  });

  it("drops writes beyond the in-flight cap instead of piling up", async () => {
    rpc.mockImplementation(() => new Promise(() => {}));
    vi.useFakeTimers();
    const pending = Array.from({ length: 12 }, () =>
      logAppError({ kind: "server", route: "/", name: "E" }),
    );
    expect(rpc).toHaveBeenCalledTimes(10);
    await vi.advanceTimersByTimeAsync(3500);
    expect(await Promise.all(pending)).toEqual(Array(12).fill(false));
    vi.useRealTimers();
  });

  it("runs the cleanup at most once per hour per instance", async () => {
    const base = 1_800_000_000_000;
    await runObservabilityCleanup(base);
    await runObservabilityCleanup(base + 60_000);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("observability_cleanup", {});
    await runObservabilityCleanup(base + 3_700_000);
    expect(rpc).toHaveBeenCalledTimes(2);
  });

  it("cleanup never throws", async () => {
    rpc.mockRejectedValue(new Error("down"));
    await expect(runObservabilityCleanup(1_900_000_000_000)).resolves.toBeUndefined();
  });
});
