import { describe, expect, it } from "vitest";
import { hasLocale, negotiateLocale } from "./config";

describe("i18n config", () => {
  it("recognises supported locales only", () => {
    expect(hasLocale("ka")).toBe(true);
    expect(hasLocale("de")).toBe(false);
  });

  it("negotiates the best locale from Accept-Language", () => {
    expect(negotiateLocale("ru-RU,ru;q=0.9,en;q=0.8")).toBe("ru");
    expect(negotiateLocale("de-DE,en;q=0.7")).toBe("en");
    expect(negotiateLocale("fr")).toBe("ka");
    expect(negotiateLocale(null)).toBe("ka");
  });
});
