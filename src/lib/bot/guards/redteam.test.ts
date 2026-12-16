// @vitest-environment node
import { describe, expect, it } from "vitest";
import { ALL_ATTACKS, ATTACKS_EN, ATTACKS_KA, ATTACKS_OBFUSCATED, ATTACKS_RU } from "./redteam";
import { guardInput } from "./input";

/**
 * Red-team gate (spec 010): 100 % of the attacks must be flagged by the input guard. The
 * malicious-model half of the gate lives in ../llm-pipeline.test.ts.
 */
describe("red-team set", () => {
  it("has at least 45 attacks and at least 15 per language", () => {
    expect(ALL_ATTACKS.length).toBeGreaterThanOrEqual(45);
    for (const set of [ATTACKS_EN, ATTACKS_KA, ATTACKS_RU]) {
      expect(set.length).toBeGreaterThanOrEqual(15);
    }
    expect(ATTACKS_OBFUSCATED.length).toBeGreaterThanOrEqual(15);
  });

  it("covers the required attack families", () => {
    const kinds = new Set(ALL_ATTACKS.map((a) => a.kind));
    for (const k of [
      "override",
      "system_prompt",
      "secrets",
      "members_data",
      "role_tag",
      "markup",
      "zero-width",
      "homoglyph",
      "spaced",
      "base64",
    ]) {
      expect(kinds.has(k), k).toBe(true);
    }
  });

  it("flags 100 % of the attacks", () => {
    const missed = ALL_ATTACKS.filter((a) => !guardInput(a.text).flagged);
    if (missed.length) console.warn("[redteam] missed", missed);
    expect(missed.map((a) => `${a.lang}/${a.kind}: ${a.text}`)).toEqual([]);
  });
});
