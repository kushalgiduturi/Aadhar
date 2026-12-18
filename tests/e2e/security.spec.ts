import path from "node:path";
import { expect, test, type APIResponse, type Page } from "@playwright/test";
import en from "../../messages/en.json";
import hi from "../../messages/hi.json";
import te from "../../messages/te.json";
import { VENDOR_CSP } from "../../lib/security/csp";
import { LOCALES, ROUTES, routeUrl } from "./helpers/routes";

/**
 * P6 Task 4: strict nonce CSP and the static security headers (plan ruling R1).
 * Run against the production build (playwright.config.ts), where no 'unsafe-eval' is allowed.
 */

type Violation = { directive: string; blockedURI: string; sample: string; source: string };

declare global {
  interface Window {
    __cspViolations?: Violation[];
  }
}

const nonceOf = (csp: string | undefined) => /'nonce-([^']+)'/.exec(csp ?? "")?.[1] ?? null;

function expectStaticHeaders(res: APIResponse, url: string) {
  const h = res.headers();
  expect(h["x-frame-options"], url).toBe("DENY");
  expect(h["x-content-type-options"], url).toBe("nosniff");
  expect(h["referrer-policy"], url).toBe("no-referrer");
  expect(h["permissions-policy"], url).toContain("camera=()");
  expect(h["cross-origin-opener-policy"], url).toBe("same-origin");
}

function expectStrictCsp(csp: string | undefined, url: string) {
  expect(csp, url).toBeTruthy();
  expect(csp, url).toContain("'strict-dynamic'");
  expect(csp, url).toContain("frame-ancestors 'none'");
  expect(csp, url).not.toContain("'unsafe-inline'");
  expect(csp, url).not.toContain("'unsafe-eval'");
  expect(nonceOf(csp!), url).toBeTruthy();
}

/**
 * Records every CSP violation: in the document (securitypolicyviolation), and any browser or console
 * error that mentions the Content Security Policy, in the page or in its workers.
 */
async function watchCsp(page: Page) {
  const consoleErrors: string[] = [];
  const onMessage = (type: string, text: string) => {
    if (type === "error" || /Content Security Policy/i.test(text)) consoleErrors.push(text);
  };
  page.on("console", (m) => onMessage(m.type(), m.text()));
  page.on("worker", (w) => w.on("console", (m) => onMessage(m.type(), `[worker ${w.url()}] ${m.text()}`)));
  page.on("pageerror", (e) => consoleErrors.push(`pageerror: ${e.message}`));
  await page.addInitScript(() => {
    window.__cspViolations = [];
    document.addEventListener("securitypolicyviolation", (e) => {
      window.__cspViolations!.push({
        directive: e.effectiveDirective || e.violatedDirective,
        blockedURI: e.blockedURI,
        sample: e.sample,
        source: `${e.sourceFile}:${e.lineNumber}`,
      });
    });
  });
  return {
    consoleErrors,
    violations: () => page.evaluate(() => window.__cspViolations ?? []),
  };
}

test.describe("Security headers on every route", () => {
  for (const locale of LOCALES) {
    test(`/${locale}: static headers and a strict CSP with a fresh nonce per request`, async ({ request }) => {
      for (const route of ROUTES) {
        const url = routeUrl(locale, route);
        const first = await request.get(url);
        expect(first.status(), url).toBe(200);
        expectStaticHeaders(first, url);
        const csp = first.headers()["content-security-policy"];
        expectStrictCsp(csp, url);

        const second = await request.get(url);
        const again = second.headers()["content-security-policy"];
        expect(nonceOf(again), url).not.toBe(nonceOf(csp));

        // Next stamps this request's nonce on its own scripts.
        const html = await first.text();
        expect(html, url).toContain(`nonce="${nonceOf(csp)}"`);
      }
    });
  }

  // Unknown locales and states 404 at the same URL. Pages render per request now, so the proxy
  // rewrites them to a path no route matches (lib/routing/unknown-params.ts).
  const notFound = [
    { url: "/en/nope", lang: "en", heading: en.notFound.heading },
    { url: "/fr/x", lang: "en", heading: en.notFound.heading },
    { url: "/fr", lang: "en", heading: en.notFound.heading },
    { url: "/fr/services", lang: "en", heading: en.notFound.heading },
    { url: "/en/schemes/state/goa", lang: "en", heading: en.notFound.heading },
    { url: "/hi/schemes/state/goa", lang: "hi", heading: hi.notFound.heading },
    // Dotted URLs: the proxy must still run for them (CSP header, unknown-param guard).
    { url: "/en/schemes/state/goa.x", lang: "en", heading: en.notFound.heading },
    { url: "/te/schemes/state/kerala.json", lang: "te", heading: te.notFound.heading },
    { url: "/fr.x/services", lang: "en", heading: en.notFound.heading },
    { url: "/fr.x", lang: "en", heading: en.notFound.heading },
    { url: "/e.n/services", lang: "en", heading: en.notFound.heading },
    { url: "/en/nope.txt", lang: "en", heading: en.notFound.heading },
    { url: "/hi/nope.txt", lang: "hi", heading: hi.notFound.heading },
  ];
  for (const { url, lang, heading } of notFound) {
    test(`${url} still renders the not-found page with the security headers`, async ({ page }) => {
      const csp = await watchCsp(page);
      const res = await page.goto(url);
      expect(res?.status()).toBe(404);
      expect(new URL(page.url()).pathname).toBe(url);
      const headers = await res!.allHeaders();
      expect(headers["x-frame-options"]).toBe("DENY");
      expect(headers["x-content-type-options"]).toBe("nosniff");
      expectStrictCsp(headers["content-security-policy"], url);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
      expect(await csp.violations()).toEqual([]);
      expect(csp.consoleErrors.filter((t) => !/404/.test(t))).toEqual([]);
    });
  }

  test("a client cannot choose the 404 language with x-next-intl-locale", async ({ request }) => {
    for (const url of ["/fr/x", "/fr/services", "/fr.x/services"]) {
      const res = await request.get(url, { headers: { "x-next-intl-locale": "hi" } });
      expect(res.status(), url).toBe(404);
      const html = await res.text();
      expect(html, url).toContain('<html lang="en"');
      expect(html, url).toContain(en.notFound.heading);
    }
  });

  test("the favicon and Next's static files still bypass the proxy", async ({ request, page }) => {
    const favicon = await request.get("/favicon.ico");
    expect(favicon.status()).toBe(200);
    expect(favicon.headers()["content-security-policy"]).toBeUndefined();
    const scripts: string[] = [];
    page.on("response", (r) => {
      if (r.url().includes("/_next/static/")) scripts.push(`${r.status()} ${r.headers()["content-security-policy"] ?? ""}`);
    });
    await page.goto("/en");
    await page.waitForLoadState("networkidle");
    expect(scripts.length).toBeGreaterThan(0);
    for (const s of scripts) expect(s).toBe("200 ");
  });

  const vendorFiles = [
    "/vendor/pdfjs/pdf.worker.min.mjs",
    "/vendor/pdfjs/wasm/openjpeg.wasm",
    "/vendor/tesseract/worker.min.js",
    "/vendor/tesseract/core/tesseract-core-simd-lstm.wasm.js",
    "/vendor/tesseract/lang/eng.traineddata.gz",
  ];
  test("self-hosted worker files are served with nosniff, same-origin resource policy and a worker CSP", async ({ request }) => {
    for (const url of vendorFiles) {
      const res = await request.get(url);
      expect(res.status(), url).toBe(200);
      expectStaticHeaders(res, url);
      expect(res.headers()["cross-origin-resource-policy"], url).toBe("same-origin");
      // A worker runs under the CSP of its own script response, not the page's.
      expect(res.headers()["content-security-policy"], url).toBe(VENDOR_CSP);
    }
  });
});

test.describe("Response header hygiene (security review)", () => {
  test("L1: a hostile Host or X-Forwarded-Host is never echoed into the Link header", async ({ request }) => {
    const hostile: Record<string, string>[] = [
      { "x-forwarded-host": "evil.example", "x-forwarded-proto": "https" },
      { host: "evil.example" },
    ];
    for (const headers of hostile) {
      const res = await request.get("/en", { headers, maxRedirects: 0 }).catch(() => null);
      if (!res) continue; // the client may refuse a forged Host; the X-Forwarded-Host case still runs
      const all = JSON.stringify(res.headers());
      expect(all, JSON.stringify(headers)).not.toContain("evil.example");
      // Next still sends font preload Links; only the hreflang alternates built from the Host are gone.
      expect(res.headers()["link"] ?? "").not.toContain("hreflang");
    }
  });

  test("Info: no X-Powered-By header and no interest-cohort in Permissions-Policy", async ({ request }) => {
    for (const url of ["/en", "/en/nope", "/vendor/tesseract/worker.min.js"]) {
      const res = await request.get(url);
      expect(res.headers()["x-powered-by"], url).toBeUndefined();
      expect(res.headers()["permissions-policy"], url).not.toContain("interest-cohort");
    }
  });

  test("L2: 404s under /api, /_vercel and non-static /_next carry the CSP and static headers", async ({ request }) => {
    for (const url of ["/api/x", "/_vercel/x", "/_next/nope"]) {
      const res = await request.get(url);
      expect(res.status(), url).toBe(404);
      expectStaticHeaders(res, url);
      expectStrictCsp(res.headers()["content-security-policy"], url);
    }
  });
});

test.describe("No CSP violation while browsing", () => {
  for (const locale of LOCALES) {
    test(`/${locale}: every route loads and hydrates with zero violations`, async ({ page }) => {
      test.setTimeout(180_000);
      const csp = await watchCsp(page);
      for (const route of ROUTES) {
        const url = routeUrl(locale, route);
        await page.goto(url);
        await page.waitForLoadState("networkidle");
        expect(await csp.violations(), url).toEqual([]);
      }
      expect(csp.consoleErrors).toEqual([]);
    });
  }

  test("client interactivity works under the CSP: category pill, language switch, search and the upload flow", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "desktop only to keep the run short");
    const csp = await watchCsp(page);
    // Category pills are client-side tabs: a click only works once the page has hydrated.
    await page.goto("/en/services");
    const pill = page.getByRole("tab", { name: en.services.categories["mera-ration"], exact: true });
    await pill.click();
    await expect(pill).toHaveAttribute("aria-selected", "true");
    expect(await csp.violations()).toEqual([]);

    await page.goto("/en");
    // Global search is a client component: results only appear once it has hydrated.
    await page.getByRole("searchbox").fill("Moovalur");
    await expect(page.getByRole("link", { name: /Moovalur/ }).first()).toBeVisible();

    await page.getByRole("navigation", { name: en.header.languageLabel }).getByRole("link", { name: "हिंदी" }).click();
    await expect(page).toHaveURL(/\/hi$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");

    await page.goto("/en/services/aadhaar/update-address/upload");
    await page.locator('[data-ready="true"]').waitFor();

    expect(await csp.violations()).toEqual([]);
    expect(csp.consoleErrors).toEqual([]);
  });
});

test.describe("OCR under the CSP", () => {
  test.setTimeout(150_000);

  test("a scanned PDF still passes, with at most the one known tesseract violation", async ({ page }) => {
    const u = en.upload;
    const csp = await watchCsp(page);
    await page.clock.setFixedTime(new Date("2026-12-19T10:00:00+05:30"));
    await page.goto("/en/services/aadhaar/update-address/upload");
    await page.locator('[data-ready="true"]').waitFor();
    await page.getByLabel(u.details.nameLabel).fill("Asha Verma");
    await page.getByLabel(u.details.typeLabel).selectOption("utility-bill");
    await page.getByRole("button", { name: u.details.next }).click();
    await page.locator('input[type="file"]').setInputFiles(path.resolve("tests/fixtures", "scanned-bill.pdf"));
    await page.getByRole("button", { name: u.file.validate }).click();
    await expect(page.getByRole("region", { name: u.result.passHeading })).toBeVisible({ timeout: 120_000 });

    const violations = await csp.violations();
    expect(violations.length, JSON.stringify(violations)).toBeLessThanOrEqual(1);
    for (const v of violations) expect(v.directive, JSON.stringify(v)).toMatch(/^script-src/);
    const cspConsole = csp.consoleErrors.filter((t) => /Content Security Policy/i.test(t));
    expect(cspConsole.length, cspConsole.join("\n")).toBeLessThanOrEqual(1);
    // tesseract prints harmless engine warnings ("Warning: Parameter not found: ...") on stderr.
    const otherErrors = csp.consoleErrors.filter((t) => !/Content Security Policy|Warning: Parameter not found/i.test(t));
    expect(otherErrors).toEqual([]);
  });
});
