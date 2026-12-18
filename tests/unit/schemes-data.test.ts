import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import hi from "@/messages/hi.json";
import te from "@/messages/te.json";
import { STATE_SLUGS, metaSchema } from "@/lib/data/schemes-schema";
import { validateDataset } from "@/lib/data/schemes-rules";
import { getAllStates, getCentralSchemes, getSchemeMeta, getStateSchemes } from "@/lib/data/schemes";

const allFiles = () => [...getAllStates(), getCentralSchemes()];

describe("real scheme data", () => {
  it("passes every dataset rule", () => {
    expect(validateDataset(allFiles())).toEqual([]);
  });

  it("lists states in card order", () => {
    expect(getAllStates().map((f) => f.jurisdiction)).toEqual([...STATE_SLUGS]);
  });

  it("has a label for every tag used, in every language", () => {
    const used = new Set(allFiles().flatMap((f) => f.schemes.flatMap((s) => s.tags)));
    for (const dict of [en, hi, te]) {
      const tags = (dict as { schemes?: { tags?: Record<string, string> } }).schemes?.tags ?? {};
      for (const tag of used) expect(tags[tag], tag).toBeTruthy();
    }
  });

  it("borrows exactly the missing Lakshadweep schemes from Andhra Pradesh or Telangana", () => {
    const ld = getStateSchemes("lakshadweep");
    const borrowed = ld.schemes.filter((s) => s.sourceJurisdiction);
    expect(borrowed).toHaveLength(10 - ld.liveCount);
    for (const s of borrowed) expect(["andhra-pradesh", "telangana"]).toContain(s.sourceJurisdiction);
  });

  it("has valid meta counts", () => {
    expect(metaSchema.safeParse(getSchemeMeta()).success).toBe(true);
  });
});
