import { describe, expect, it } from "vitest";
import {
  STATE_SLUGS,
  jurisdictionFileSchema,
  schemeSchema,
  type JurisdictionFile,
  type JurisdictionSlug,
  type Scheme,
} from "@/lib/data/schemes-schema";
import { validateDataset } from "@/lib/data/schemes-rules";

function makeScheme(slug: string, i: number, overrides: Partial<Scheme> = {}): Scheme {
  return {
    title: `${slug} scheme ${i}`,
    ministry: "Department of Testing",
    summary: "Short plain summary of the benefit.",
    tags: ["students"],
    url: `https://www.myscheme.gov.in/schemes/${slug}-${i}`,
    ...overrides,
  };
}

function makeFile(slug: JurisdictionSlug, overrides: Partial<JurisdictionFile> = {}): JurisdictionFile {
  return {
    fetchedAt: "2026-12-18",
    jurisdiction: slug,
    name: slug,
    liveCount: 50,
    countSource: "live",
    schemes: Array.from({ length: 10 }, (_, i) => makeScheme(slug, i)),
    ...overrides,
  };
}

function makeDataset(): JurisdictionFile[] {
  return [...STATE_SLUGS.map((s) => makeFile(s)), makeFile("central")];
}

function replace(files: JurisdictionFile[], file: JurisdictionFile): JurisdictionFile[] {
  return files.map((f) => (f.jurisdiction === file.jurisdiction ? file : f));
}

describe("schemeSchema", () => {
  const valid = makeScheme("kerala", 1);

  it("accepts a valid scheme", () => {
    expect(schemeSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ["http url", { url: "http://www.myscheme.gov.in/schemes/abc" }],
    ["non-myscheme host", { url: "https://example.com/schemes/abc" }],
    ["wrong path", { url: "https://www.myscheme.gov.in/search/state/Kerala" }],
    ["unknown tag", { tags: ["aliens"] }],
    ["no tags", { tags: [] }],
    ["five tags", { tags: ["students", "women", "farmers", "bpl", "youth"] }],
    ["long summary", { summary: "a".repeat(161) }],
    ["em dash summary", { summary: "Money — for students" }],
  ])("rejects %s", (_name, overrides) => {
    expect(schemeSchema.safeParse({ ...valid, ...overrides }).success).toBe(false);
  });
});

describe("jurisdictionFileSchema", () => {
  it("rejects a non-ISO fetchedAt", () => {
    expect(jurisdictionFileSchema.safeParse(makeFile("kerala", { fetchedAt: "18/12/2026" })).success).toBe(false);
  });
});

describe("validateDataset", () => {
  it("accepts a valid dataset", () => {
    expect(validateDataset(makeDataset())).toEqual([]);
  });

  it("accepts a Lakshadweep-like file with one borrowed scheme", () => {
    const files = makeDataset();
    const ap = files.find((f) => f.jurisdiction === "andhra-pradesh")!;
    const borrowed = { ...ap.schemes[0]!, sourceJurisdiction: "andhra-pradesh" as const };
    const ld = makeFile("lakshadweep", {
      liveCount: 9,
      schemes: [...Array.from({ length: 9 }, (_, i) => makeScheme("lakshadweep", i)), borrowed],
    });
    expect(validateDataset(replace(files, ld))).toEqual([]);
  });

  const cases: Array<[string, (files: JurisdictionFile[]) => JurisdictionFile[], string]> = [
    ["9 schemes", (f) => replace(f, makeFile("kerala", { schemes: makeFile("kerala").schemes.slice(0, 9) })), "kerala"],
    [
      "11 schemes",
      (f) => replace(f, makeFile("kerala", { schemes: [...makeFile("kerala").schemes, makeScheme("kerala", 99)] })),
      "kerala",
    ],
    [
      "duplicate title",
      (f) => {
        const schemes = makeFile("karnataka").schemes;
        schemes[1] = { ...schemes[1]!, title: schemes[0]!.title };
        return replace(f, makeFile("karnataka", { schemes }));
      },
      "karnataka",
    ],
    [
      "duplicate url",
      (f) => {
        const schemes = makeFile("karnataka").schemes;
        schemes[1] = { ...schemes[1]!, url: schemes[0]!.url };
        return replace(f, makeFile("karnataka", { schemes }));
      },
      "karnataka",
    ],
    ["own schemes exceed liveCount", (f) => replace(f, makeFile("telangana", { liveCount: 8 })), "telangana"],
    [
      "borrowing when liveCount >= 10",
      (f) => {
        const ap = f.find((x) => x.jurisdiction === "andhra-pradesh")!;
        const schemes = makeFile("kerala").schemes;
        schemes[9] = { ...ap.schemes[0]!, sourceJurisdiction: "andhra-pradesh" };
        return replace(f, makeFile("kerala", { schemes }));
      },
      "kerala",
    ],
    [
      "borrowed scheme missing from source file",
      (f) => {
        const schemes = Array.from({ length: 9 }, (_, i) => makeScheme("lakshadweep", i));
        schemes.push(makeScheme("elsewhere", 1, { sourceJurisdiction: "telangana" }));
        return replace(f, makeFile("lakshadweep", { liveCount: 9, schemes }));
      },
      "lakshadweep",
    ],
    [
      "borrowing in central",
      (f) => {
        const ap = f.find((x) => x.jurisdiction === "andhra-pradesh")!;
        const schemes = makeFile("central").schemes;
        schemes[9] = { ...ap.schemes[0]!, sourceJurisdiction: "andhra-pradesh" };
        return replace(f, makeFile("central", { liveCount: 9, schemes }));
      },
      "central",
    ],
    [
      "borrowing from itself",
      (f) => {
        const schemes = Array.from({ length: 10 }, (_, i) => makeScheme("lakshadweep", i));
        schemes[9] = { ...schemes[9]!, sourceJurisdiction: "lakshadweep" };
        return replace(f, makeFile("lakshadweep", { liveCount: 9, schemes }));
      },
      "lakshadweep",
    ],
  ];

  it.each(cases)("flags %s", (_name, mutate, jurisdiction) => {
    const errors = validateDataset(mutate(makeDataset()));
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.join("\n")).toContain(jurisdiction);
  });
});
