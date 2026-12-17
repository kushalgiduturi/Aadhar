import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const NOTICE =
  "Academic prototype. Not an official Government of India website. For real services use the official portals linked on each page.";

test.describe("global layout", () => {
  test("shows title, notice and safe footer links", async ({ page }) => {
    await page.goto("/en");
    await expect(page.getByRole("banner")).toContainText("Citizen Services Portal (Academic Prototype)");
    await expect(page.getByRole("note")).toHaveText(NOTICE);

    const footerLinks = page.getByRole("contentinfo").getByRole("link");
    await expect(footerLinks).toHaveCount(3);
    for (const link of await footerLinks.all()) {
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
  });

  test("switching language keeps the path and query", async ({ page }) => {
    await page.goto("/en/services?category=transport");
    await page.getByLabel("Language").selectOption("hi");
    await expect(page).toHaveURL(/\/hi\/services\?category=transport$/);
  });

  test("switching language translates the page", async ({ page }) => {
    await page.goto("/en");
    await page.getByLabel("Language").selectOption("te");
    await expect(page).toHaveURL(/\/te$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("ప్రభుత్వ పథకాలు మరియు సేవలను కనుగొనండి");
    await expect(page.locator("html")).toHaveAttribute("lang", "te");
  });

  test("first Tab focuses the skip link", async ({ page }) => {
    await page.goto("/en");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
  });

  test("no horizontal scroll at 360px", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    for (const locale of ["en", "hi", "te"]) {
      await page.goto(`/${locale}`);
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth, `/${locale}`).toBeLessThanOrEqual(360);
    }
  });

  for (const locale of ["en", "hi", "te"]) {
    test(`axe: no serious or critical violations on /${locale}`, async ({ page }) => {
      await page.goto(`/${locale}`);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(blocking.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }
});
