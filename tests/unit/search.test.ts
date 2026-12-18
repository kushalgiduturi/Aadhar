import { describe, expect, it } from "vitest";
import { buildDocs } from "@/lib/search/build-docs";
import { FUSE_THRESHOLD, MAX_PER_GROUP, MIN_QUERY_LENGTH, createSearch } from "@/lib/search/search";
import { CATEGORY_SLUGS, type CategorySlug } from "@/lib/data/services-schema";
import { STATE_SLUGS, type StateSlug } from "@/lib/data/schemes-schema";

const categoryNames = Object.fromEntries(CATEGORY_SLUGS.map((s) => [s, `Category ${s.replace(/-/g, " ")}`])) as Record<
  CategorySlug,
  string
>;
categoryNames["utility-bill-payments"] = "Utility & Bill Payments";
const states = Object.fromEntries(STATE_SLUGS.map((s) => [s, s])) as Record<StateSlug, string>;
const docs = buildDocs({ categoryNames, schemeContext: { central: "Central", states } });
const search = createSearch(docs);

describe("buildDocs", () => {
  it("has unique ids and all three kinds", () => {
    expect(new Set(docs.map((d) => d.id)).size).toBe(docs.length);
    for (const kind of ["scheme", "service", "category"]) expect(docs.some((d) => d.kind === kind)).toBe(true);
    expect(docs.filter((d) => d.kind === "category")).toHaveLength(CATEGORY_SLUGS.length);
  });

  it("routes schemes externally and services to their category", () => {
    for (const d of docs.filter((x) => x.kind === "scheme")) {
      expect(d.external).toBe(true);
      expect(d.href).toMatch(/^https:\/\/www\.myscheme\.gov\.in\/schemes\//);
    }
    const aadhaar = docs.find((d) => d.kind === "service" && d.title === "Aadhaar")!;
    expect(aadhaar.href).toBe("/services/aadhaar");
    expect(aadhaar.external).toBe(false);
    for (const d of docs.filter((x) => x.kind !== "scheme" && x !== aadhaar)) {
      expect(d.external).toBe(false);
      expect(d.href).toMatch(/^\/services\?category=[a-z-]+$/);
    }
  });
});

describe("createSearch", () => {
  it("exposes named constants", () => {
    expect(MIN_QUERY_LENGTH).toBe(2);
    expect(MAX_PER_GROUP).toBe(5);
    expect(FUSE_THRESHOLD).toBe(0.3);
  });

  it("finds Aadhaar first in services", () => {
    const r = search("aadhaar");
    expect(r.state).toBe("results");
    const g = r.groups.find((x) => x.kind === "service")!;
    expect(g.items[0]!.title).toBe("Aadhaar");
  });

  it("finds the Moovalur scheme", () => {
    const g = search("moovalur").groups.find((x) => x.kind === "scheme")!;
    expect(g.items[0]!.title).toMatch(/Moovalur/);
  });

  it("tolerates a typo", () => {
    const g = search("adhar").groups.find((x) => x.kind === "service")!;
    expect(g.items.some((i) => i.title === "Aadhaar")).toBe(true);
  });

  it("is idle for empty, blank and one-character queries", () => {
    for (const q of ["", " ", "a"]) expect(search(q)).toEqual({ state: "idle", groups: [] });
  });

  it("is idle for queries with no letter or digit, but still searches 'a('", () => {
    for (const q of ["((", "[\\", "--", "( )"]) expect(search(q)).toEqual({ state: "idle", groups: [] });
    expect(search("a(").state).not.toBe("idle");
  });

  it("reports none for nonsense", () => {
    expect(search("zzzzqq")).toEqual({ state: "none", groups: [] });
  });

  it("treats regex characters as text", () => {
    expect(() => search("([\\")).not.toThrow();
    expect(() => search("(( [[ \\\\")).not.toThrow();
  });

  it("caps groups and orders scheme, service, category", () => {
    const r = search("ra");
    const order = ["scheme", "service", "category"];
    const kinds = r.groups.map((g) => g.kind);
    expect(kinds).toEqual(order.filter((k) => kinds.includes(k as never)));
    for (const g of r.groups) {
      expect(g.items.length).toBeGreaterThan(0);
      expect(g.items.length).toBeLessThanOrEqual(MAX_PER_GROUP);
    }
  });
});
