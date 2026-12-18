import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { GUARDED_DYNAMIC_ROUTES, hasUnknownParam, UNMATCHED_PATH } from "@/lib/routing/unknown-params";

// Pages render per request (nonce CSP), so dynamicParams = false no longer turns an unknown
// [locale] or [slug] into an unmatched route: the proxy has to send those URLs to a path that
// matches no route, which Next answers with app/global-not-found.tsx.
describe("hasUnknownParam", () => {
  it.each(["/en", "/hi/services", "/te/schemes/state/kerala", "/en/schemes/central", "/en/services/aadhaar/update-address/upload"])(
    "accepts a known page: %s",
    (path) => expect(hasUnknownParam(path)).toBe(false),
  );

  it.each(["/fr", "/fr/services", "/fr/x", "/EN/services", "/en-GB/schemes", "/en/schemes/state/goa", "/hi/schemes/state/Kerala",
    "/en/schemes/state/goa.x", "/en/schemes/state/kerala.json", "/fr.x/services", "/fr.x", "/e.n/services"])(
    "flags an unknown locale or state: %s",
    (path) => expect(hasUnknownParam(path)).toBe(true),
  );

  it.each(["/", "/services", "/schemes/state/goa", "/en/nope", "/en/schemes/state/goa/extra", "/hello-world/x", "/en/nope.txt", "/en/services."])(
    "leaves other URLs to next-intl and the router: %s",
    (path) => expect(hasUnknownParam(path)).toBe(false),
  );

  it("handles a trailing slash", () => {
    expect(hasUnknownParam("/fr/")).toBe(true);
    expect(hasUnknownParam("/en/schemes/state/goa/")).toBe(true);
  });
});

describe("UNMATCHED_PATH", () => {
  it("can never match a page: its second segment is a private (underscore) folder name", () => {
    expect(UNMATCHED_PATH.split("/")[2]).toMatch(/^_/);
  });
});

describe("GUARDED_DYNAMIC_ROUTES", () => {
  // Every dynamic segment folder under app/, as a path relative to app/ (e.g. "[locale]/schemes/state/[slug]").
  function dynamicFolders(dir: string, rel = ""): string[] {
    const found: string[] = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const child = rel ? `${rel}/${entry.name}` : entry.name;
      if (/^\[.+\]$/.test(entry.name)) found.push(child);
      found.push(...dynamicFolders(path.join(dir, entry.name), child));
    }
    return found;
  }

  it("guards exactly the dynamic segments that exist under app/ (a new one must be added to the guard)", () => {
    expect([...GUARDED_DYNAMIC_ROUTES].sort()).toEqual(dynamicFolders(path.resolve("app")).sort());
  });
});
