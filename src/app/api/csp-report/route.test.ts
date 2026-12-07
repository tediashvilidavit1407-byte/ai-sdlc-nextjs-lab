// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const post = (body: string) =>
  POST(new Request("http://localhost/api/csp-report", { method: "POST", body }));

describe("POST /api/csp-report", () => {
  afterEach(() => vi.restoreAllMocks());

  it("logs a stripped summary of a legacy report and returns 204", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const res = await post(
      JSON.stringify({
        "csp-report": {
          "violated-directive": "script-src",
          "blocked-uri": "https://evil.example/x.js?token=secret",
          "document-uri": "https://site.example/en?email=a@b.c",
        },
      }),
    );
    expect(res.status).toBe(204);
    expect(warn).toHaveBeenCalledWith("[csp] violation", {
      directive: "script-src",
      blocked: "https://evil.example/x.js",
      page: "https://site.example/en",
    });
  });

  it("ignores malformed bodies", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const res = await post("not json");
    expect(res.status).toBe(204);
    expect(warn).not.toHaveBeenCalled();
  });
});
