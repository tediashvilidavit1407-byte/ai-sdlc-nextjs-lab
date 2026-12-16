import { describe, expect, it } from "vitest";
import { route } from "./router";

const titles = {
  principleTitles: [
    { slug: "mutual-trust", title: "Mutual trust" },
    { slug: "mission-orders", title: "Mission orders" },
    { slug: "competence", title: "Competence" },
  ],
};

describe("route", () => {
  it("is deterministic", () => {
    expect(route("What does it cost?", titles)).toEqual(route("What does it cost?", titles));
  });

  it("returns unknown for empty and garbage input", () => {
    expect(route("").intent).toBe("unknown");
    expect(route("   ").intent).toBe("unknown");
    expect(route("?!?!").intent).toBe("unknown");
    expect(route("qwzx vbnm").intent).toBe("unknown");
  });

  it("specific beats general: program > topic > list > small talk", () => {
    expect(route("hello, tell me about the leadership program")).toMatchObject({
      intent: "program",
      slug: "military-leadership",
    });
    expect(route("hello what programs").intent).toBe("programs");
    expect(route("how much are the programs").intent).toBe("pricing");
    expect(route("hello help").intent).toBe("help");
  });

  it("a fully named multi-word principle beats a program stem", () => {
    const ka = {
      principleTitles: [{ slug: "mission-orders", title: "ამოცანაზე ორიენტირებული ბრძანებები" }],
    };
    expect(route("ამოცანაზე ორიენტირებული ბრძანებები", ka)).toMatchObject({
      intent: "principle",
      slug: "mission-orders",
    });
    expect(route("ამოცანით მართვა", ka).intent).toBe("program");
  });

  it("matches principles by title and needs every word of the title", () => {
    expect(route("what is competence", titles)).toMatchObject({
      intent: "principle",
      slug: "competence",
    });
    expect(route("tell me about trust", titles).intent).toBe("unknown");
    expect(route("mutual trust please", titles)).toMatchObject({ slug: "mutual-trust" });
  });

  it("uses whole-word matching for short stems", () => {
    expect(route("this is a hit").intent).toBe("unknown");
    expect(route("coffee").intent).toBe("unknown");
    expect(route("Hi!").intent).toBe("greeting");
  });

  it("scores by matched stems and breaks ties by declaration order", () => {
    const r = route("price and schedule");
    expect(r.intent).toBe("pricing");
    expect(route("price cost fee and schedule")).toMatchObject({ intent: "pricing", score: 3 });
    expect(route("schedule dates when and price").intent).toBe("schedule");
  });
});
