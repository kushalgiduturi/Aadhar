import { describe, expect, it } from "vitest";
import { normalizeText, tokens } from "@/lib/validation/normalize";

describe("normalizeText", () => {
  it("lowercases, strips punctuation and collapses spaces", () => {
    expect(normalizeText("  Asha   VERMA.")).toBe("asha verma");
  });
  it("keeps Devanagari letters and matras", () => {
    expect(normalizeText("आशा  वर्मा")).toBe("आशा वर्मा");
  });
  it("keeps Telugu letters and combining marks", () => {
    expect(normalizeText("ఆశా, వర్మ")).toBe("ఆశా వర్మ");
  });
  it("applies NFKC", () => {
    expect(normalizeText("ＡＳＨＡ")).toBe("asha");
  });
});

describe("tokens", () => {
  it("splits on whitespace after normalising", () => {
    expect(tokens(" Asha,  Verma ")).toEqual(["asha", "verma"]);
  });
  it("returns an empty list for blank input", () => {
    expect(tokens("  ...  ")).toEqual([]);
  });
});
