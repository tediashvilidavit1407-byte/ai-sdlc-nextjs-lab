import { describe, expect, it } from "vitest";
import {
  hasSecretLike,
  sanitizeBlockedHost,
  sanitizeDigest,
  sanitizeName,
  sanitizePath,
  sanitizeText,
} from "./sanitize";

const JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwicm9sZSI6InNlcnZpY2Vfcm9sZSJ9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";

describe("sanitizeText", () => {
  it("removes e-mail addresses", () => {
    for (const email of [
      "a@b.co",
      "davit.t+test@example.com",
      "ელფოსტა@საიტი.ge",
      "x_y-z@sub.domain.org",
    ]) {
      const out = sanitizeText(`Failed for ${email} while saving`);
      expect(out).not.toContain("@");
      expect(out).toContain("[email]");
    }
  });

  it("removes phone numbers in international and Georgian forms", () => {
    const phones = [
      "+995 599 12 34 56",
      "599123456",
      "599 12 34 56",
      "(+995) 32 2 12 34 56",
      "+1 (415) 555-0132",
      "0044 20 7946 0958",
      "+7 999 123-45-67",
      "995599123456",
    ];
    for (const phone of phones) {
      const out = sanitizeText(`call ${phone} failed`);
      expect(out, phone).not.toMatch(/\d{4}/);
      expect(out, phone).toContain("[phone]");
    }
  });

  it("removes JWTs, Supabase keys and bearer tokens", () => {
    const text = `Invalid token ${JWT}; key sb_secret_AbCdEf1234567890xyz and Bearer abcdef1234567890ABCDEF`;
    const out = sanitizeText(text);
    expect(out).not.toContain("eyJ");
    expect(out).not.toContain("sb_secret");
    expect(out).not.toContain("abcdef1234567890ABCDEF");
    expect(out).toContain("[token]");
  });

  it("removes long hex and base64-like tokens", () => {
    const out = sanitizeText(
      "hash 9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08 and 4fJ9sK2lQw8Zx0Pq7Rt3Vb6Nm1Yc5Hd2Ga9Ue4Io8",
    );
    expect(out).not.toMatch(/[0-9a-f]{24}/);
    expect(out).not.toContain("4fJ9sK2lQw8Zx0Pq7Rt3Vb6Nm1Yc5Hd2Ga9Ue4Io8");
  });

  it("removes UUIDs", () => {
    const out = sanitizeText("Row 3f2b8c1e-9a4d-4c7e-8b21-5d6e7f8a9b0c not found");
    expect(out).toBe("Row [id] not found");
  });

  it("removes query strings and fragments from URLs and bare queries", () => {
    expect(
      sanitizeText("GET https://site.example/ka/programs?token=abc&email=a@b.co#top failed"),
    ).toBe("GET https://site.example/ka/programs failed");
    expect(sanitizeText("bad request /api/x?user=5&secret=zzz")).not.toMatch(/secret|user=5/);
  });

  it("removes file paths and keeps only the first line", () => {
    const out = sanitizeText(
      "Cannot read properties of undefined (reading 'x') at C:\\Users\\Davit\\proj\\src\\a.ts:10:5\n    at /app/node_modules/next/dist/server/a.js:1:1",
    );
    expect(out).not.toMatch(/Users|Davit|node_modules|a\.ts/);
    expect(out).not.toContain("\n");
    expect(sanitizeText("see file:///home/u/app/src/x.ts:3:4 now")).not.toContain("home");
    expect(sanitizeText("at /var/task/.next/server/chunks/ssr/page.js:1:2")).not.toContain(
      "/var/task",
    );
  });

  it("truncates to 200 characters and drops control and zero-width characters", () => {
    const out = sanitizeText("x".repeat(500));
    expect(out.length).toBeLessThanOrEqual(200);
    expect(sanitizeText("a\u0000b\u200bc\u202ed")).toBe("abcd");
  });

  it("keeps ordinary messages readable", () => {
    expect(sanitizeText("Cannot read properties of undefined (reading 'map')")).toBe(
      "Cannot read properties of undefined (reading 'map')",
    );
    expect(sanitizeText("Failed to fetch")).toBe("Failed to fetch");
    expect(sanitizeText(undefined)).toBe("");
  });

  it("leaves nothing sensitive in a combined worst case", () => {
    const worst = `User a@b.co (+995 599 12 34 56, id 3f2b8c1e-9a4d-4c7e-8b21-5d6e7f8a9b0c) token ${JWT} at https://x.example/p?q=secret#frag in C:\\secret\\app.ts:1`;
    const out = sanitizeText(worst, 1000);
    for (const bad of ["a@b.co", "599", "3f2b8c1e", "eyJ", "q=secret", "frag", "C:\\"]) {
      expect(out, bad).not.toContain(bad);
    }
  });
});

describe("sanitizePath", () => {
  it("drops query strings and fragments", () => {
    expect(sanitizePath("/ka/programs?token=abc#x")).toBe("/ka/programs");
    expect(sanitizePath("https://site.example/en/contact?email=a@b.co")).toBe("/en/contact");
  });

  it("replaces ids, UUIDs and long tokens by [id] but keeps slugs and route patterns", () => {
    expect(sanitizePath("/ka/programs/military-psychology")).toBe(
      "/ka/programs/military-psychology",
    );
    expect(sanitizePath("/en/programs/mission-command/modules/12")).toBe(
      "/en/programs/mission-command/modules/[id]",
    );
    expect(sanitizePath("/en/admin/3f2b8c1e-9a4d-4c7e-8b21-5d6e7f8a9b0c")).toBe("/en/admin/[id]");
    expect(sanitizePath("/api/admin/id-card/9f86d081884c7d659a2feaa0c55ad015")).toBe(
      "/api/admin/id-card/[id]",
    );
    expect(sanitizePath("/en/x/4fJ9sK2lQw8Zx0Pq7Rt3Vb6Nm1Yc5Hd2Ga9Ue4Io8")).toBe("/en/x/[id]");
    expect(sanitizePath("/en/u/someone@example.com")).toBe("/en/u/[id]");
    expect(sanitizePath("/[lang]/programs/[slug]")).toBe("/[lang]/programs/[slug]");
  });

  it("handles junk and long input", () => {
    expect(sanitizePath("not a path")).toBe("/");
    expect(sanitizePath(undefined)).toBe("/");
    expect(sanitizePath(`/${"a/".repeat(300)}`).length).toBeLessThanOrEqual(200);
    expect(sanitizePath("/ka/%E0%A4%A")).toBe("/ka/[id]");
  });
});

describe("other field sanitizers", () => {
  it("accepts identifier-like error names only", () => {
    expect(sanitizeName("TypeError")).toBe("TypeError");
    expect(sanitizeName("Error: with a@b.co")).toBe("Error");
    expect(sanitizeName(42)).toBe("Error");
  });

  it("keeps a numeric digest (it is not a phone number) and drops anything else", () => {
    expect(sanitizeDigest("2849201384")).toBe("2849201384");
    expect(sanitizeDigest("a@b.co")).toBe("");
    expect(sanitizeDigest("x".repeat(100))).toBe("");
  });

  it("reduces blocked URIs to a host or keyword", () => {
    expect(sanitizeBlockedHost("https://evil.example/x.js?token=secret")).toBe("evil.example");
    expect(sanitizeBlockedHost("inline")).toBe("inline");
    expect(sanitizeBlockedHost("eval")).toBe("eval");
    expect(sanitizeBlockedHost("data:text/html;base64,AAAA")).toBe("data");
    expect(sanitizeBlockedHost("wss://x.example:8443/p")).toBe("x.example:8443");
    expect(sanitizeBlockedHost("%%%")).toBe("");
  });

  it("recognises secret-shaped strings", () => {
    expect(hasSecretLike(`token ${JWT}`)).toBe(true);
    expect(hasSecretLike("sb_secret_AbCdEf1234567890xyz")).toBe(true);
    expect(hasSecretLike("just a normal sentence about programs")).toBe(false);
  });
});
