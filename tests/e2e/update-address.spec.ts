import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { POA_IDS } from "../../data/poa";
import en from "../../messages/en.json";
import { lowContrastText } from "./helpers/contrast";

const URL_EN = "/en/services/aadhaar/update-address";
const ua = en.updateAddress;

test.describe("Update Address page", () => {
  test("shows the title, subtitle, fee and time badges and the question", async ({ page }) => {
    await page.goto(URL_EN);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Update Address");
    await expect(page.getByText(ua.subtitle, { exact: true })).toBeVisible();
    await expect(page.getByText("₹ 75 Fee", { exact: true })).toBeVisible();
    await expect(page.getByText("Up to 21 days", { exact: true })).toBeVisible();
    await expect(page.getByText(ua.question, { exact: true })).toBeVisible();
  });

  test("Option 1 starts the upload flow", async ({ page }) => {
    await page.goto(URL_EN);
    const start = page.getByRole("link", { name: ua.start });
    await expect(start).toHaveCount(1);
    expect(await start.getAttribute("href")).toBe("/en/services/aadhaar/update-address/upload");
  });

  test("Option 2 is dimmed, disabled and has no link", async ({ page }) => {
    await page.goto(URL_EN);
    const option = page.locator('main [aria-disabled="true"]');
    await expect(option).toHaveCount(1);
    await expect(option).toContainText(ua.optionFamily.title);
    await expect(option.locator("a")).toHaveCount(0);
    await expect(option).toHaveCSS("opacity", "0.6");
  });

  test("Option 2 text keeps 4.5:1 contrast after the opacity is applied", async ({ page }) => {
    // axe skips aria-disabled subtrees and ignores opacity, so measure directly.
    for (const locale of ["en", "hi", "te"]) {
      await page.goto(`/${locale}/services/aadhaar/update-address`);
      const failures = await lowContrastText(page.locator('main [aria-disabled="true"]'));
      expect(failures, locale).toEqual([]);
    }
  });

  test("the supporting documents list expands to 7 items", async ({ page }) => {
    await page.goto(URL_EN);
    const toggle = page.getByRole("button", { name: ua.documentsToggle });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const region = page.getByRole("region", { name: ua.documentsToggle });
    await expect(region).toBeVisible();
    expect(await toggle.getAttribute("aria-controls")).toBe(await region.getAttribute("id"));
    await expect(region.getByRole("listitem")).toHaveCount(POA_IDS.length);
    await expect(region.getByRole("listitem")).toHaveCount(7);
  });

  test("the documents list works with the keyboard", async ({ page }) => {
    await page.goto(URL_EN);
    const toggle = page.getByRole("button", { name: ua.documentsToggle });
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Space");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  test("breadcrumbs: Home > Services > Aadhaar > Update Address", async ({ page }) => {
    await page.goto(URL_EN);
    const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(crumbs.getByRole("listitem")).toHaveText(["Home", "Services", "Aadhaar", "Update Address"]);
    const hrefs = await crumbs.locator("a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    expect(hrefs).toEqual(["/en", "/en/services", "/en/services/aadhaar"]);
  });

  test("the Aadhaar menu's Update Address link lands here", async ({ page }) => {
    await page.goto("/en/services/aadhaar");
    await page.getByRole("link", { name: "Update Address" }).click();
    await expect(page).toHaveURL(new RegExp(`${URL_EN}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Update Address");
  });

  test("no overflow at 360px in hi and te", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    for (const locale of ["hi", "te"]) {
      await page.goto(`/${locale}/services/aadhaar/update-address`);
      await page.locator("main button[aria-expanded]").click();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, locale).toBeLessThanOrEqual(0);
    }
  });

  for (const locale of ["en", "hi", "te"]) {
    test(`axe: no serious or critical issues on /${locale} (collapsed and expanded)`, async ({ page }) => {
      await page.goto(`/${locale}/services/aadhaar/update-address`);
      const check = async () => {
        const results = await new AxeBuilder({ page }).analyze();
        return results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id);
      };
      expect(await check()).toEqual([]);
      await page.locator("main button[aria-expanded]").click();
      expect(await check()).toEqual([]);
    });
  }
});
