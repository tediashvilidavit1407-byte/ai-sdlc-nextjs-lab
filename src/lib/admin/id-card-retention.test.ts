// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));
const { ID_CARD_RETENTION_DAYS, orphanFiles, retentionCutoff } =
  await import("./id-card-retention");

describe("military ID photo retention (audit PII-001)", () => {
  const now = new Date("2026-12-10T12:00:00Z");

  it("keeps photos for 7 days after the decision", () => {
    expect(ID_CARD_RETENTION_DAYS).toBe(7);
    expect(retentionCutoff(now)).toBe("2026-12-03T12:00:00.000Z");
  });

  it("removes only orphan files older than one day", () => {
    const files = [
      { name: "old.jpg", created_at: "2026-12-08T12:00:00Z" },
      { name: "fresh.jpg", created_at: "2026-12-10T06:00:00Z" },
      { name: "unknown.jpg", created_at: null },
    ];
    expect(orphanFiles("user-1", files, now)).toEqual(["user-1/old.jpg"]);
  });
});
