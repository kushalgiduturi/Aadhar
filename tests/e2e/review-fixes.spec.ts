import { expect, test } from "@playwright/test";

test.describe("privacy", () => {
  test("sets no cookies, even after switching language", async ({ page, context }) => {
    await page.goto("/en");
    await page.getByRole("navigation", { name: "Language" }).getByRole("link", { name: "हिंदी" }).click();
    await expect(page).toHaveURL(/\/hi$/);
    expect(await context.cookies()).toEqual([]);
  });
});

test.describe("locale detection is off", () => {
  test.use({ extraHTTPHeaders: { "Accept-Language": "hi" } });

  test("/ always goes to /en", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/en$/);
  });

  test("unknown locale is a 404 at the same URL", async ({ page }) => {
    const response = await page.goto("/fr/services");
    expect(response?.status()).toBe(404);
    await expect(page).toHaveURL(/\/fr\/services$/);
  });
});

test.describe("404 pages work without JavaScript", () => {
  test("localized 404 is in the server HTML with the right lang", async ({ request }) => {
    const response = await request.get("/hi/does-not-exist");
    expect(response.status()).toBe(404);
    const html = await response.text();
    expect(html).toContain('lang="hi"');
    expect(html).toContain("पृष्ठ नहीं मिला");
  });

  test("bare unknown locale is a server-rendered 404", async ({ request }) => {
    const response = await request.get("/fr", { maxRedirects: 0 });
    expect(response.status()).toBe(404);
    const html = await response.text();
    expect(html).toContain('lang="en"');
    expect(html).toContain("Page not found");
  });

  test("unknown-locale 404 is in the server HTML", async ({ request }) => {
    const response = await request.get("/fr/services", { maxRedirects: 0 });
    expect(response.status()).toBe(404);
    expect(await response.text()).toContain("Page not found");
  });
});

test.describe("language switcher (WCAG 3.2.2)", () => {
  test("offers each language as a link marked with its own lang", async ({ page }) => {
    await page.goto("/en");
    const nav = page.getByRole("navigation", { name: "Language" });
    await expect(nav.getByRole("link")).toHaveCount(3);
    await expect(nav.getByRole("link", { name: "English" })).toHaveAttribute("aria-current", "true");
    await expect(nav.getByRole("link", { name: "हिंदी" })).toHaveAttribute("lang", "hi");
    await expect(nav.getByRole("link", { name: "తెలుగు" })).toHaveAttribute("lang", "te");
  });

  test("moving focus through the switcher does not change the page", async ({ page }) => {
    await page.goto("/en");
    await page.getByRole("navigation", { name: "Language" }).getByRole("link", { name: "English" }).focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("ArrowDown");
    await expect(page).toHaveURL(/\/en$/);
  });

  // Inner-path preservation (/en/services?x -> /hi/services?x) is re-tested in P3,
  // when the first inner route exists; today only locale homes render the switcher.
  test("choosing a language keeps the query string", async ({ page }) => {
    await page.goto("/en?category=transport");
    await page.getByRole("navigation", { name: "Language" }).getByRole("link", { name: "हिंदी" }).click();
    await expect(page).toHaveURL(/\/hi\?category=transport$/);
  });
});
