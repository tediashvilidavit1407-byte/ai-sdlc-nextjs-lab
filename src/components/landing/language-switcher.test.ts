import { describe, expect, it } from "vitest";
import { localizedPath } from "./language-switcher";

describe("localizedPath", () => {
  it("keeps the current page when switching language", () => {
    expect(localizedPath("/ka/programs/mission-command", "en")).toBe(
      "/en/programs/mission-command",
    );
    expect(localizedPath("/en/principles", "ru")).toBe("/ru/principles");
  });

  it("handles the home page and paths without a locale", () => {
    expect(localizedPath("/ka", "en")).toBe("/en");
    expect(localizedPath("/", "ru")).toBe("/ru");
    expect(localizedPath("/programs", "ka")).toBe("/ka/programs");
  });
});
