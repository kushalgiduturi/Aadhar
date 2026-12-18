import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { SERVICE_CATEGORIES } from "../../data/services";
import { CATEGORY_SLUGS } from "../../lib/data/services-schema";
import en from "../../messages/en.json";
import hi from "../../messages/hi.json";

const label = (slug: (typeof CATEGORY_SLUGS)[number]) => en.services.categories[slug];
const panel = (page: Page) => page.locator('[role="tabpanel"]:not([hidden])');
const cardNames = (page: Page) => panel(page).locator('li [data-part="name"]');
const selected = (page: Page) => page.locator('[role="tab"][aria-selected="true"]');

test.describe("services directory", () => {
  test("defaults to Utility with 17 cards in order and only Aadhaar clickable", async ({ page }) => {
    await page.goto("/en/services");
    const tabs = page.getByRole("tab");
    await expect(tabs).toHaveText(CATEGORY_SLUGS.map(label));
    await expect(selected(page)).toHaveText(label("utility-bill-payments"));

    const utility = SERVICE_CATEGORIES[0]!.services.map((s) => s.name);
    await expect(cardNames(page)).toHaveText(utility);
    const links = panel(page).getByRole("link");
    await expect(links).toHaveCount(1);
    expect(await links.first().getAttribute("href")).toMatch(/\/en\/services\/aadhaar$/);
    const disabled = panel(page).locator('[aria-disabled="true"]');
    await expect(disabled).toHaveCount(16);
    for (const card of await disabled.all()) await expect(card).toContainText("Coming Soon");
  });

  test("every category tab is reachable and shows its cards", async ({ page }) => {
    await page.goto("/en/services");
    for (const category of SERVICE_CATEGORIES) {
      const tab = page.getByRole("tab", { name: label(category.slug), exact: true });
      await tab.scrollIntoViewIfNeeded();
      await tab.click();
      await expect(page).toHaveURL(new RegExp(`\\?category=${category.slug}$`));
      await expect(cardNames(page)).toHaveText(category.services.map((s) => s.name));
      if (category.slug !== "utility-bill-payments") {
        await expect(panel(page).locator('[aria-disabled="true"]')).toHaveCount(3);
        await expect(panel(page).getByRole("link")).toHaveCount(0);
      }
    }
  });

  test("keyboard: arrows move through all tabs and Tab leaves the tablist", async ({ page }) => {
    await page.goto("/en/services");
    await selected(page).focus();
    for (let i = 0; i < CATEGORY_SLUGS.length - 1; i++) await page.keyboard.press("ArrowRight");
    const last = page.getByRole("tab", { name: label("general-services"), exact: true });
    await expect(last).toHaveAttribute("aria-selected", "true");
    await expect(last).toBeFocused();
    await expect(last).toBeInViewport();
    await page.keyboard.press("Tab");
    await expect(panel(page)).toBeFocused();
  });

  test("deep links select the category; unknown values fall back to Utility", async ({ page }) => {
    await page.goto("/en/services?category=transport");
    await expect(selected(page)).toHaveText(label("transport"));
    for (const q of ["?category=foo", "?category="]) {
      await page.goto(`/en/services${q}`);
      await expect(selected(page)).toHaveText(label("utility-bill-payments"));
      await expect(cardNames(page)).toHaveCount(17);
    }
  });

  test("server HTML already contains the Utility grid", async ({ request }) => {
    const html = await (await request.get("/en/services")).text();
    expect(html).toContain("Uttarakhand Power Corporation Limited");
  });

  test("language switcher keeps the category", async ({ page }) => {
    await page.goto("/en/services?category=transport");
    await page.getByRole("navigation", { name: "Language" }).getByRole("link", { name: "हिंदी" }).click();
    await expect(page).toHaveURL(/\/hi\/services\?category=transport$/);
    await expect(selected(page)).toHaveText(hi.services.categories.transport);
  });

  test("clicking a disabled card does nothing", async ({ page }) => {
    await page.goto("/en/services");
    const url = page.url();
    await panel(page).locator('[aria-disabled="true"]').first().click({ force: true });
    expect(page.url()).toBe(url);
  });
});

test.describe("services accessibility and layout", () => {
  for (const path of ["/en/services", "/hi/services?category=transport", "/te/services"]) {
    test(`axe: no serious or critical issues on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(selected(page)).toBeVisible();
      const results = await new AxeBuilder({ page }).analyze();
      const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(bad, JSON.stringify(bad.map((v) => v.id))).toEqual([]);
    });
  }

  test("at 360px no category overflows its card or the page, in any language", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    for (const locale of ["en", "hi", "te"]) {
      for (const slug of CATEGORY_SLUGS) {
        await page.goto(`/${locale}/services?category=${slug}`);
        await expect(selected(page)).toBeVisible();
        const where = `${locale} ${slug}`;
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, where).toBeLessThanOrEqual(0);
        const spill = await panel(page)
          .locator("li")
          .evaluateAll((lis) =>
            lis.flatMap((li) => {
              const box = li.getBoundingClientRect();
              return [...li.querySelectorAll("span")]
                .map((el) => el.getBoundingClientRect())
                .filter((r) => r.left < box.left - 0.5 || r.right > box.right + 0.5)
                .map((r) => Math.round(r.width));
            }),
          );
        expect(spill, where).toEqual([]);
      }
    }
  });

  test("a deep link scrolls the selected pill into view on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/en/services?category=general-services");
    await expect(selected(page)).toHaveText(label("general-services"));
    await expect(selected(page)).toBeInViewport();
  });

  test("six columns at 1280px", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/en/services");
    const items = panel(page).locator("li");
    const top = async (i: number) => (await items.nth(i).boundingBox())!.y;
    expect(await top(1)).toBe(await top(0));
    expect(await top(5)).toBe(await top(0));
    expect(await top(6)).toBeGreaterThan(await top(0));
  });
});
