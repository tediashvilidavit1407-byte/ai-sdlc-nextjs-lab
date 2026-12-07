// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { form } from "@/test/supabase-mock";

const createClient = vi.fn();
const createAdminClient = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient }));
const { signUp } = await import("./actions");
const { REGISTRATION_OPEN } = await import("./registration");

describe("registration closed (audit decision D, TEST-001)", () => {
  it("is closed until the launch blockers are fixed", () => {
    expect(REGISTRATION_OPEN).toBe(false);
  });

  it("refuses direct POSTs to the sign-up action without calling Supabase", async () => {
    const res = await signUp(
      { status: "idle" },
      form({ email: "a@example.com", password: "a-long-password-123", lang: "en" }),
    );
    expect(res).toEqual({ status: "error", message: "errorRegistrationClosed" });
    expect(createClient).not.toHaveBeenCalled();
    expect(createAdminClient).not.toHaveBeenCalled();
  });
});
