// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const rpc = vi.fn();
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc }) }));
const { onRequestError } = await import("./instrumentation");
const { resetObservabilityState } = await import("@/lib/observability/app-errors");

const request = { path: "/ka/programs/abc?token=secret", method: "GET", headers: {} };
const context = {
  routerKind: "App Router" as const,
  routePath: "/[lang]/programs/[slug]",
  routeType: "render" as const,
  renderSource: "react-server-components" as const,
  revalidateReason: undefined,
};

describe("instrumentation onRequestError", () => {
  beforeEach(() => {
    rpc.mockReset().mockResolvedValue({ data: true, error: null });
    resetObservabilityState();
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  it("logs a sanitized server error with the route pattern", async () => {
    const err = Object.assign(new TypeError("Cannot save for ana@mail.example +995 599 12 34 56"), {
      digest: "2849201384",
    });
    await onRequestError(err, request, context);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("log_app_error", {
      p_kind: "server",
      p_route: "/[lang]/programs/[slug]",
      p_name: "TypeError",
      p_digest: "2849201384",
      p_message: "Cannot save for [email] [phone]",
    });
    expect(JSON.stringify(rpc.mock.calls)).not.toMatch(/ana@|599|secret|token/);
  });

  it("falls back to a sanitized request path when the route pattern is missing", async () => {
    await onRequestError(new Error("x"), request, { ...context, routePath: "" });
    expect(rpc.mock.calls[0][1].p_route).toBe("/ka/programs/abc");
  });

  it("never throws, whatever goes wrong", async () => {
    rpc.mockRejectedValue(new Error("db down"));
    await expect(onRequestError(new Error("x"), request, context)).resolves.toBeUndefined();
    rpc.mockReturnValue({
      then: () => {
        throw new Error("weird");
      },
    });
    await expect(onRequestError(new Error("x"), request, context)).resolves.toBeUndefined();
    await expect(
      onRequestError(undefined, undefined as never, undefined as never),
    ).resolves.toBeUndefined();
    await expect(onRequestError("a string", request, context)).resolves.toBeUndefined();
    await expect(onRequestError(null, request, context)).resolves.toBeUndefined();
  });

  it("does not recurse: a failing logger does not log its own failure", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "function does not exist" } });
    await onRequestError(new Error("x"), request, context);
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("ignores Next.js control-flow errors", async () => {
    await onRequestError(
      Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;replace;/x" }),
      request,
      context,
    );
    await onRequestError(
      Object.assign(new Error("x"), { digest: "NEXT_NOT_FOUND" }),
      request,
      context,
    );
    expect(rpc).not.toHaveBeenCalled();
  });

  it("does nothing in the edge runtime", async () => {
    vi.stubEnv("NEXT_RUNTIME", "edge");
    await onRequestError(new Error("x"), request, context);
    vi.unstubAllEnvs();
    expect(rpc).not.toHaveBeenCalled();
  });
});
