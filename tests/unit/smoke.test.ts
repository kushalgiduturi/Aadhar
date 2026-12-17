import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";

describe("tooling smoke", () => {
  it("resolves the @/ alias and merges classes with cn", () => {
    expect(cn("a", false && "b", "c")).toBe("a c");
  });
});
