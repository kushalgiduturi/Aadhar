import { describe, expect, it } from "vitest";
import { NAME_MIN } from "@/lib/validation/thresholds";
import { jaroWinkler, nameScore, tokenSetRatio } from "@/lib/validation/name-match";

describe("jaroWinkler", () => {
  it("matches the textbook value", () => {
    expect(Math.abs(jaroWinkler("martha", "marhta") - 0.961)).toBeLessThan(0.001);
  });
  it("scores identical strings 1 and empty against non-empty 0", () => {
    expect(jaroWinkler("asha", "asha")).toBe(1);
    expect(jaroWinkler("", "a")).toBe(0);
  });
});

describe("tokenSetRatio", () => {
  it("ignores order", () => {
    expect(tokenSetRatio("verma asha", "asha verma")).toBe(1);
  });
  it("divides by the larger set", () => {
    expect(tokenSetRatio("asha verma", "asha")).toBe(0.5);
  });
  it("is 0 for empty input", () => {
    expect(tokenSetRatio("", "asha")).toBe(0);
  });
});

describe("nameScore", () => {
  it("finds the name inside surrounding text", () => {
    expect(nameScore("Asha Verma", "Bill to: ASHA VERMA, 14 Lake View Road")).toBeGreaterThanOrEqual(0.95);
  });
  it("scores a different name low", () => {
    expect(nameScore("Asha Verma", "Bill to: Ravi Kumar")).toBeLessThan(0.85);
  });
  it("accepts a swapped order via the token set", () => {
    expect(nameScore("Verma Asha", "asha verma")).toBeGreaterThanOrEqual(0.85);
  });
  it("matches a Hindi name in Hindi text", () => {
    expect(nameScore("आशा वर्मा", "नाम: आशा वर्मा, गांधी नगर")).toBeGreaterThanOrEqual(0.95);
  });
  it("does not crash on mixed scripts", () => {
    expect(nameScore("आशा वर्मा", "Asha Verma Road")).toBeLessThan(0.85);
  });
  it("is 0 for an empty name or empty text", () => {
    expect(nameScore("", "asha")).toBe(0);
    expect(nameScore("Asha", "")).toBe(0);
  });
  it("uses the whole text when it is shorter than the name, scored by the token set", () => {
    const score = nameScore("Asha Kumari Verma", "asha verma");
    expect(score).toBeCloseTo(2 / 3, 5);
    expect(score).toBeLessThan(NAME_MIN);
  });
  it.each(["Asha Kumar", "Asha Sharma", "Anil Verma"])("rejects a shared name part: %s", (other) => {
    expect(nameScore("Asha Verma", `Bill to: ${other}, 14 Lake View Road`)).toBeLessThan(NAME_MIN);
  });
  it("still accepts a small OCR slip in one token", () => {
    expect(nameScore("Asha Verma", "Bill to: Asha Vermaa")).toBeGreaterThanOrEqual(NAME_MIN);
  });
});
