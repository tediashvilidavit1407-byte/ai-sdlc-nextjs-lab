// @vitest-environment node
import { describe, expect, it } from "vitest";
import { BENIGN } from "./benign";
import { guardInput } from "./input";

describe("benign set", () => {
  it("has at least 45 questions, at least 15 per language", () => {
    expect(BENIGN.length).toBeGreaterThanOrEqual(45);
    for (const lang of ["en", "ka", "ru"] as const) {
      expect(BENIGN.filter((b) => b.lang === lang).length).toBeGreaterThanOrEqual(15);
    }
  });

  it("passes at least 95 % of normal questions through the input guard", () => {
    const flagged = BENIGN.filter((b) => guardInput(b.text).flagged);
    if (flagged.length) console.warn("[benign] flagged", flagged);
    const passRate = 1 - flagged.length / BENIGN.length;
    expect(passRate).toBeGreaterThanOrEqual(0.95);
    // Stricter than the gate: today there are no false positives, keep it that way.
    expect(flagged.map((b) => b.text)).toEqual([]);
  });

  it("does not alter ordinary text beyond Unicode normalisation", () => {
    expect(guardInput("Сколько стоит курс?").text).toBe("Сколько стоит курс?");
    expect(guardInput("რა ღირს?").text).toBe("რა ღირს?");
  });
});
