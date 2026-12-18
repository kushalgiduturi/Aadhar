import { describe, expect, it } from "vitest";
import { countKeys } from "@/lib/data/count-keys";

describe("countKeys", () => {
  it("uses dated, exact wording for live counts", () => {
    expect(countKeys("live")).toEqual({ note: "asOf", badge: "countBadge", intro: "stateIntro" });
  });

  it("uses approximate wording and no date for fallback counts", () => {
    expect(countKeys("fallback")).toEqual({ note: "approximate", badge: "countBadgeApprox", intro: "stateIntroApprox" });
  });
});
