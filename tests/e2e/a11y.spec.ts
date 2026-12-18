import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import en from "../../messages/en.json";
import { lowContrastText } from "./helpers/contrast";
import { LOCALES, ROUTES, routeUrl, type Locale } from "./helpers/routes";

const WIDTHS = [360, 768, 1280, 1920] as const;
const fixture = (name: string) => path.resolve("tests/fixtures", name);
const UPLOAD = "/services/aadhaar/update-address/upload";

// tests/fixtures/fixtures.md: generated on 2026-12-18; the clock is pinned to the day after.
const NOW = new Date("2026-12-19T10:00:00+05:30");

const label = (locale: Locale, route: string) => `${locale}${route || "/"}`;

async function seriousAxe(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  return violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`);
}

async function open(page: Page, locale: Locale, route: string) {
  await page.goto(routeUrl(locale, route));
  await page.locator("main#main").waitFor();
  if (route === UPLOAD) await page.locator('[data-ready="true"]').waitFor();
}

test.describe("axe on every route and locale", () => {
  for (const locale of LOCALES) {
    for (const route of ROUTES) {
      test(`${label(locale, route)} has no serious or critical violations`, async ({ page }) => {
        await open(page, locale, route);
        expect(await seriousAxe(page)).toEqual([]);
      });
    }
  }
});

test.describe("page language, images and external links", () => {
  for (const locale of LOCALES) {
    for (const route of ROUTES) {
      test(`${label(locale, route)}: lang, alt text and external link attributes`, async ({ page }) => {
        await open(page, locale, route);
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        const missingAlt = await page.locator("img:not([alt])").count();
        expect(missingAlt).toBe(0);
        const bad = await page.locator("a[href^='http']").evaluateAll((links) =>
          links
            .filter((a) => {
              const el = a as HTMLAnchorElement;
              const rel = el.rel.split(/\s+/);
              return el.target !== "_blank" || !rel.includes("noopener") || !rel.includes("noreferrer");
            })
            .map((a) => (a as HTMLAnchorElement).href),
        );
        expect(bad).toEqual([]);
      });
    }
  }
});

test.describe("reflow", () => {
  for (const locale of LOCALES) {
    for (const route of ROUTES) {
      test(`${label(locale, route)} has no horizontal scroll at 360, 768, 1280 and 1920`, async ({ page }) => {
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 900 });
          await open(page, locale, route);
          const overflow = await page.evaluate(() => ({
            scroll: document.documentElement.scrollWidth,
            client: document.documentElement.clientWidth,
          }));
          expect(overflow.scroll, `${width}px`).toBeLessThanOrEqual(overflow.client);
        }
      });
    }
  }
});

test.describe("reduced motion", () => {
  for (const route of ROUTES) {
    test(`${label("en", route)} has no transition or animation durations`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, "en", route);
      const moving = await page.evaluate(() => {
        const nonZero = (value: string) => value.split(",").some((v) => parseFloat(v) !== 0);
        return [...document.querySelectorAll("*")]
          .filter((el) => {
            const s = getComputedStyle(el);
            return nonZero(s.transitionDuration) || nonZero(s.animationDuration);
          })
          .map((el) => `${el.tagName.toLowerCase()}.${el.className}`);
      });
      expect(moving).toEqual([]);
    });
  }
});

test.describe("keyboard", () => {
  const FOCUS_LIMIT = 40;

  async function describeFocus(page: Page) {
    return page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const s = getComputedStyle(el);
      const outlineVisible =
        s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0 && !/rgba\(.*,\s*0\)$/.test(s.outlineColor);
      // A shadow only counts when focus changes it: a permanent card shadow is not a focus indicator.
      const focusedShadow = s.boxShadow;
      el.blur();
      const blurredShadow = getComputedStyle(el).boxShadow;
      el.focus();
      const visible = outlineVisible || focusedShadow !== blurredShadow;
      return {
        visible,
        text: (el.getAttribute("aria-label") || el.textContent || el.getAttribute("placeholder") || "").trim().slice(0, 40),
        tag: el.tagName.toLowerCase(),
        type: el.getAttribute("type"),
        href: el.getAttribute("href"),
        inMain: !!el.closest("main"),
        inHeader: !!el.closest("header"),
      };
    });
  }

  for (const locale of LOCALES) {
    test(`/${locale}: Tab order reaches skip link, language switcher, search, then both cards, each with a visible focus ring`, async ({ page }) => {
      await open(page, locale, "");
      const stops: NonNullable<Awaited<ReturnType<typeof describeFocus>>>[] = [];
      for (let i = 0; i < FOCUS_LIMIT; i++) {
        await page.keyboard.press("Tab");
        const info = await describeFocus(page);
        if (!info) break;
        stops.push(info);
        expect(info.visible, `focus indicator on "${info.text}" (${info.tag})`).toBe(true);
      }
      const searchAt = stops.findIndex((s) => s.type === "search");
      expect(searchAt, "search input is reachable").toBeGreaterThan(0);
      const skip = stops[0]!;
      expect(skip.href).toBe("#main");
      const switcherAt = stops.findIndex((s, i) => i > 0 && i < searchAt && s.inHeader);
      expect(switcherAt, "language switcher is before search").toBeGreaterThan(0);
      const cards = stops.slice(searchAt + 1).filter((s) => s.tag === "a" && s.inMain && s.href?.startsWith(`/${locale}/`));
      expect(cards.map((c) => c.href)).toEqual(expect.arrayContaining([`/${locale}/schemes`, `/${locale}/services`]));
    });
  }

  const FOCUS_ROUTES = ["/services", "/services/aadhaar", "/services/aadhaar/update-address"];
  for (const route of FOCUS_ROUTES) {
    test(`${route}: every focusable element shows a focus indicator`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop", "desktop only to keep the run short");
      await open(page, "en", route);
      const seen: string[] = [];
      for (let i = 0; i < 150; i++) {
        await page.keyboard.press("Tab");
        const info = await describeFocus(page);
        if (!info) break;
        const id = `${info.tag}:${info.href ?? ""}:${info.text}`;
        if (seen.includes(id)) break;
        seen.push(id);
        expect(info.visible, `focus indicator on "${info.text}" (${info.tag})`).toBe(true);
      }
      expect(seen.length).toBeGreaterThan(5);
    });
  }

  test("the skip link moves focus to #main", async ({ page }) => {
    await open(page, "en", "");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: en.common.skipToContent })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main")).toBeFocused();
  });
});

test.describe("upload flow states", () => {
  test.setTimeout(120_000);
  const u = en.upload;

  async function toStep2(page: Page) {
    await page.clock.setFixedTime(NOW);
    await open(page, "en", UPLOAD);
    await page.getByLabel(u.details.nameLabel).fill("Asha Verma");
    await page.getByLabel(u.details.typeLabel).selectOption("utility-bill");
    await page.getByRole("button", { name: u.details.next }).click();
    await expect(page.getByRole("heading", { name: u.dropzone.heading })).toBeFocused();
  }

  test("axe on step 2 with a file chosen", async ({ page }) => {
    await toStep2(page);
    await page.locator('input[type="file"]').setInputFiles(fixture("good-bill.png"));
    await expect(page.getByRole("button", { name: u.file.validate })).toBeVisible();
    await expect(page.getByRole("img", { name: "Preview of good-bill.png" })).toBeVisible();
    expect(await seriousAxe(page)).toEqual([]);
  });

  test("axe on the validating screen", async ({ page }) => {
    // Hold the language data back so the progress screen stays up while axe runs.
    await page.route("**/vendor/tesseract/**", async (route) => {
      await new Promise((r) => setTimeout(r, 4000));
      await route.continue();
    });
    await toStep2(page);
    await page.locator('input[type="file"]').setInputFiles(fixture("scanned-bill.pdf"));
    await page.getByRole("button", { name: u.file.validate }).click();
    await expect(page.getByRole("heading", { name: u.progress.heading })).toBeVisible();
    expect(await seriousAxe(page)).toEqual([]);
    expect(await lowContrastText(page.locator("main ol"))).toEqual([]);
  });

  for (const [file, kind] of [
    ["good-bill.png", "pass"],
    ["no-signature-bill.png", "fail"],
  ] as const) {
    test(`axe and contrast on the ${kind} result`, async ({ page }) => {
      await toStep2(page);
      await page.locator('input[type="file"]').setInputFiles(fixture(file));
      await page.getByRole("button", { name: u.file.validate }).click();
      const heading = kind === "pass" ? u.result.passHeading : u.result.failHeading;
      await expect(page.getByRole("heading", { name: heading })).toBeVisible({ timeout: 90_000 });
      expect(await seriousAxe(page)).toEqual([]);
      expect(await lowContrastText(page.getByRole("region", { name: heading }))).toEqual([]);
    });
  }
});
