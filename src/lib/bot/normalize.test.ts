import { describe, expect, it } from "vitest";
import { normalize, tokens } from "./normalize";

describe("normalize", () => {
  it("lowercases, strips punctuation and collapses spaces", () => {
    expect(normalize("  Hello,   WORLD!!  ")).toBe("hello world");
    expect(normalize("E-mail?")).toBe("e mail");
  });

  it("keeps Georgian, Cyrillic, Latin and digits", () => {
    expect(normalize("გამარჯობა, ПРИВЕТ! Hi 2026")).toBe("გამარჯობა привет hi 2026");
  });

  it("drops apostrophes so possessives stay one word", () => {
    expect(normalize("Commander's intent")).toBe("commanders intent");
    expect(normalize("Commander’s")).toBe("commanders");
  });

  it("applies NFKC (full-width letters)", () => {
    expect(normalize("ＨＥＬＬＯ")).toBe("hello");
  });

  it("returns an empty string for garbage", () => {
    expect(normalize("?!…  ---")).toBe("");
  });

  it("tokens are distinct and respect the minimum length", () => {
    expect(tokens("a bb ccc ccc", 3)).toEqual(["ccc"]);
  });
});
