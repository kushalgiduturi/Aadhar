import { describe, expect, it } from "vitest";
import { normalizeTitle, parseFoundCount } from "../../scripts/lib/parse";

describe("parseFoundCount", () => {
  it.each([
    ["We found 234 schemes based on your preferences", 234],
    ["We found 9 schemes", 9],
    ["We found 4,501 schemes", 4501],
    ["Total 5272 schemes available", 5272],
    ["No schemes", null],
  ])("parses %j", (text, expected) => {
    expect(parseFoundCount(text)).toBe(expected);
  });
});

describe("normalizeTitle", () => {
  it("lowercases, collapses whitespace and strips punctuation", () => {
    expect(normalizeTitle("Naan  Mudhalvan Scheme.")).toBe("naan mudhalvan scheme");
  });
});
