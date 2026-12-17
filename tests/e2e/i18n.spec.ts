import { expect, test } from "@playwright/test";

test.describe("locale routing", () => {
  test("root redirects to /en", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/en$/);
  });

  for (const locale of ["en", "hi", "te"] as const) {
    test(`html lang matches /${locale}`, async ({ page }) => {
      await page.goto(`/${locale}`);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
    });
  }

  test("unknown locale returns 404", async ({ page }) => {
    const response = await page.goto("/fr/services");
    expect(response?.status()).toBe(404);
  });

  test("unknown page under a valid locale shows the localized not-found page", async ({ page }) => {
    const response = await page.goto("/hi/does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("पृष्ठ नहीं मिला");
  });
});
