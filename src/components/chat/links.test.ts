import { describe, expect, it } from "vitest";
import { splitSiteLinks } from "./links";

describe("splitSiteLinks", () => {
  it("links paths of this site only", () => {
    expect(splitSiteLinks("See /en/contact or /ka/programs/pfa-basic.")).toEqual([
      { type: "text", value: "See " },
      { type: "link", href: "/en/contact" },
      { type: "text", value: " or " },
      { type: "link", href: "/ka/programs/pfa-basic" },
      { type: "text", value: "." },
    ]);
  });

  it("leaves other websites and unknown paths as plain text", () => {
    for (const text of ["Go to https://evil.example/en/contact", "Try /de/contact", "a/en/b"]) {
      expect(splitSiteLinks(text).every((p) => p.type === "text")).toBe(true);
    }
  });
});
