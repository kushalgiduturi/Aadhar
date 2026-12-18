import { describe, expect, it, vi } from "vitest";

// zod 4 probes for eval support with `Function("")` the first time it parses an object, unless
// jitless is set. Under the strict CSP (no 'unsafe-eval') that probe is reported as a violation on
// every page that parses data in the browser, so every schema module must switch it off first.
describe("zod runs without eval", () => {
  for (const mod of ["services-schema", "aadhaar-schema", "schemes-schema"] as const) {
    it(`importing lib/data/${mod} turns jitless on`, async () => {
      vi.resetModules();
      const { z } = await import("zod");
      z.config({ jitless: false });
      await import(`@/lib/data/${mod}.ts`);
      expect(z.config().jitless).toBe(true);
    });
  }
});
