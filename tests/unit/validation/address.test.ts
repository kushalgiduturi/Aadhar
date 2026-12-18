import { describe, expect, it } from "vitest";
import { ADDRESS_KEYWORDS, findPin, hasAddressKeyword } from "@/lib/validation/address";

describe("findPin", () => {
  it("finds a PIN with a space", () => {
    expect(findPin("Hyderabad 500 001")).toBe("500001");
  });
  it("finds a PIN without a space", () => {
    expect(findPin("Hyderabad 500001.")).toBe("500001");
  });
  it("rejects a leading zero and seven digits", () => {
    expect(findPin("012345")).toBeNull();
    expect(findPin("1234567")).toBeNull();
  });
  it("returns null without digits", () => {
    expect(findPin("Hyderabad")).toBeNull();
  });
});

describe("hasAddressKeyword", () => {
  it("finds English keywords", () => {
    expect(hasAddressKeyword("14 Lake View Road")).toBe(true);
    expect(hasAddressKeyword("H.No 4-5")).toBe(true);
  });
  it("finds Hindi keywords", () => {
    expect(hasAddressKeyword("गांधी नगर")).toBe(true);
    expect(hasAddressKeyword("जिला हैदराबाद")).toBe(true);
  });
  it("does not match inside longer words", () => {
    expect(hasAddressKeyword("broadband")).toBe(false);
  });
  it("is false for unrelated text", () => {
    expect(hasAddressKeyword("hello world")).toBe(false);
  });
  it("exports both language lists", () => {
    expect(ADDRESS_KEYWORDS).toContain("road");
    expect(ADDRESS_KEYWORDS).toContain("नगर");
  });
});
