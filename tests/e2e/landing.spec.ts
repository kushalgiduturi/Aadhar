import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import meta from "../../data/schemes/meta.json";
import { roundDownToThousand } from "../../lib/format";

test.describe("landing", () => {
  test("shows exactly two primary cards with the live scheme figure", async ({ page }) => {
    await page.goto("/en");
    await expect(page.locator("main h2")).toHaveText(["Government Schemes", "Government Services"]);
    const figure = `${new Intl.NumberFormat("en-IN").format(roundDownToThousand(meta.total))}+`;
    await expect(page.locator("main")).toContainText(figure);
  });

  test("both cards route correctly", async ({ page }) => {
    await page.goto("/en");
    await page.getByRole("link", { name: "Explore Schemes" }).click();
    await expect(page).toHaveURL(/\/en\/schemes$/);
    await page.goto("/en");
    await page.getByRole("link", { name: "Access Services" }).click();
    await expect(page).toHaveURL(/\/en\/services$/);
  });

  for (const path of ["/en", "/hi", "/te"]) {
    test(`axe: no serious or critical issues on ${path}`, async ({ page }) => {
      await page.goto(path);
      const results = await new AxeBuilder({ page }).analyze();
      const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(bad, JSON.stringify(bad.map((v) => v.id))).toEqual([]);
    });
  }
});
