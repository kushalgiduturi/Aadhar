import { describe, expect, it } from "vitest";
import { isPoaId, POA_IDS, POA_TYPES } from "@/data/poa";
import en from "@/messages/en.json";
import hi from "@/messages/hi.json";
import te from "@/messages/te.json";

type Dict = { updateAddress?: { poa?: Record<string, string> } };

describe("proof of address data", () => {
  it("lists the 7 document types in order", () => {
    expect([...POA_IDS]).toEqual([
      "passport",
      "bank-statement",
      "voter-id",
      "ration-card",
      "utility-bill",
      "property-tax",
      "rent-agreement",
    ]);
    expect(POA_TYPES.map((t) => t.id)).toEqual([...POA_IDS]);
  });

  it("requires a recent date only for bank statements and utility bills", () => {
    const required = POA_TYPES.filter((t) => t.recencyRequired).map((t) => t.id);
    expect(required).toEqual(["bank-statement", "utility-bill"]);
  });

  it("recognises ids with isPoaId", () => {
    expect(isPoaId("passport")).toBe(true);
    expect(isPoaId("aadhaar")).toBe(false);
    expect(isPoaId("")).toBe(false);
  });

  it.each([
    ["en", en],
    ["hi", hi],
    ["te", te],
  ])("has a label for every id in %s", (_locale, dict) => {
    const labels = (dict as Dict).updateAddress?.poa ?? {};
    expect(Object.keys(labels).sort()).toEqual([...POA_IDS].sort());
    for (const id of POA_IDS) expect(labels[id], id).toBeTruthy();
  });
});
