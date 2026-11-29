import { describe, expect, it, vi } from "vitest";

describe("supabase env", () => {
  it("throws a clear error when the URL is missing", async () => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    await expect(import("./env")).rejects.toThrow("NEXT_PUBLIC_SUPABASE_URL");
    vi.unstubAllEnvs();
  });
});
