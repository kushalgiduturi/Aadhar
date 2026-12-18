import { describe, expect, it } from "vitest";
import { POA_IDS } from "@/data/poa";
import { DOC_TYPE_KEYWORDS, hasDocTypeKeyword } from "@/lib/validation/doc-type";

describe("DOC_TYPE_KEYWORDS", () => {
  it("has keywords for every proof-of-address type", () => {
    for (const id of POA_IDS) expect(DOC_TYPE_KEYWORDS[id].length).toBeGreaterThan(0);
  });
});

describe("hasDocTypeKeyword", () => {
  const samples: Record<(typeof POA_IDS)[number], string> = {
    passport: "Republic of India Passport",
    "voter-id": "Election Commission of India elector photo identity",
    "bank-statement": "Account Statement IFSC SBIN0000001",
    "utility-bill": "Electricity bill consumer no 55",
    "ration-card": "Civil Supplies ration card",
    "property-tax": "Municipal property tax assessment",
    "rent-agreement": "Rent agreement registered lease",
  };
  for (const id of POA_IDS) {
    it(`finds ${id} from its keywords`, () => {
      expect(hasDocTypeKeyword(samples[id], id)).toBe(true);
    });
  }
  it("does not let a utility bill satisfy passport", () => {
    expect(hasDocTypeKeyword(samples["utility-bill"], "passport")).toBe(false);
  });
  it("matches whole words only", () => {
    expect(hasDocTypeKeyword("billion", "utility-bill")).toBe(false);
  });
});
