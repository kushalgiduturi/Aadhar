import { describe, expect, it } from "vitest";
import { hasUnknownParam, UNMATCHED_PATH } from "@/lib/routing/unknown-params";

// Pages render per request (nonce CSP), so dynamicParams = false no longer turns an unknown
// [locale] or [slug] into an unmatched route: the proxy has to send those URLs to a path that
// matches no route, which Next answers with app/global-not-found.tsx.
describe("hasUnknownParam", () => {
  it.each(["/en", "/hi/services", "/te/schemes/state/kerala", "/en/schemes/central", "/en/services/aadhaar/update-address/upload"])(
    "accepts a known page: %s",
    (path) => expect(hasUnknownParam(path)).toBe(false),
  );

  it.each(["/fr", "/fr/services", "/fr/x", "/EN/services", "/en-GB/schemes", "/en/schemes/state/goa", "/hi/schemes/state/Kerala"])(
    "flags an unknown locale or state: %s",
    (path) => expect(hasUnknownParam(path)).toBe(true),
  );

  it.each(["/", "/services", "/schemes/state/goa", "/en/nope", "/en/schemes/state/goa/extra", "/hello-world/x"])(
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
