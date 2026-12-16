// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reportClientError, resetClientReports } from "./report-client";

describe("reportClientError", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    resetClientReports();
    fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("sends only name, digest, path and a sanitized first line", () => {
    const error = Object.assign(new TypeError("Boom for ana@mail.example"), { digest: "99" });
    reportClientError(error, "/ka/programs/12?token=x");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/client-error");
    expect(JSON.parse(init.body)).toEqual({
      name: "TypeError",
      digest: "99",
      route: "/ka/programs/[id]",
      message: "Boom for [email]",
    });
    expect(init.credentials).toBeUndefined();
  });

  it("reports each distinct error once and at most three per page load", () => {
    reportClientError(new Error("a"), "/ka");
    reportClientError(new Error("a"), "/ka");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    for (const path of ["/en", "/ru", "/ka/x", "/ka/y"]) reportClientError(new Error("a"), path);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("never throws", () => {
    fetchMock.mockRejectedValue(new Error("offline"));
    expect(() => reportClientError(undefined, "")).not.toThrow();
    vi.stubGlobal("fetch", () => {
      throw new Error("sync");
    });
    expect(() => reportClientError(new Error("z"), "/q")).not.toThrow();
  });
});
