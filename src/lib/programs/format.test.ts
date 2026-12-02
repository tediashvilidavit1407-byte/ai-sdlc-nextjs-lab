import { describe, expect, it } from "vitest";
import { formatDuration, formatGroupSize } from "./format";

const ru = {
  byArrangement: "По согласованию",
  days: { one: "{n} день", few: "{n} дня", many: "{n} дней", other: "{n} дня" },
  participants: "{min}–{max} участников",
  participantsUpTo: "До {max} участников",
  modes: {},
};
const ka = { ...ru, byArrangement: "შეთანხმებით", days: { other: "{n} დღე" } };

describe("program format", () => {
  it("uses the language's plural rules for durations", () => {
    expect(formatDuration("ru", 1, ru)).toBe("1 день");
    expect(formatDuration("ru", 3, ru)).toBe("3 дня");
    expect(formatDuration("ru", 5, ru)).toBe("5 дней");
    expect(formatDuration("ka", 3, ka)).toBe("3 დღე");
  });

  it("falls back to 'by arrangement' when a value is not set", () => {
    expect(formatDuration("ka", null, ka)).toBe("შეთანხმებით");
    expect(formatGroupSize(null, null, ru)).toBe("По согласованию");
  });

  it("formats group size ranges", () => {
    expect(formatGroupSize(8, 16, ru)).toBe("8–16 участников");
    expect(formatGroupSize(null, 20, ru)).toBe("До 20 участников");
  });
});
