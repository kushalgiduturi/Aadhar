import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const placeholder = (page: import("@playwright/test").Page) => page.getByRole("searchbox");

test.describe("landing search", () => {
  test("finds Aadhaar and follows it to the Aadhaar page", async ({ page }) => {
    await page.goto("/en");
    await placeholder(page).fill("Aadhaar");
    await expect(page.getByRole("heading", { name: "Services", level: 2, exact: true })).toBeVisible();
    await page.getByRole("main").getByRole("link", { name: "Aadhaar", exact: true }).click();
    await expect(page).toHaveURL(/\/en\/services\/aadhaar$/);
  });

  test("finds a replacement scheme and opens myScheme in a new tab", async ({ page }) => {
    await page.goto("/en");
    await placeholder(page).fill("Moovalur");
    const link = page.getByRole("link", { name: /Moovalur/ });
    await expect(link.first()).toHaveAttribute("href", /^https:\/\/www\.myscheme\.gov\.in\//);
    await expect(link.first()).toHaveAttribute("target", "_blank");
    await expect(link.first()).toHaveAttribute("rel", "noopener noreferrer");
  });

  test("a non-Aadhaar service lands on its category with the pill selected", async ({ page }) => {
    await page.goto("/en");
    await placeholder(page).fill("Fair Price Shop");
    await page.getByRole("link", { name: "Fair Price Shop Locator" }).click();
    await expect(page).toHaveURL(/\/en\/services\?category=mera-ration$/);
    await expect(page.getByRole("tab", { name: "Mera Ration" })).toHaveAttribute("aria-selected", "true");
  });

  test("works with the keyboard only", async ({ page }) => {
    await page.goto("/en");
    await placeholder(page).focus();
    await page.keyboard.type("Aadhaar");
    await page.keyboard.press("Tab"); // clear button
    await page.keyboard.press("Tab"); // first result
    await expect(page.getByRole("main").getByRole("link").filter({ hasText: "Aadhaar" }).first()).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/en\/services/);
  });

  test("nothing matched is announced and focus stays in the input", async ({ page }) => {
    await page.goto("/en");
    const input = placeholder(page);
    await input.fill("zzzzqq");
    await expect(page.getByRole("status")).toHaveText("No results found. Try a different word.");
    await expect(input).toBeFocused();
    await input.fill("(");
    await expect(page.getByRole("status")).toHaveText("Type at least 2 characters to search.");
    await input.fill("([\\");
    await expect(page.getByRole("status")).toHaveText("No results found. Try a different word.");
  });

  test("Hindi: translated placeholder, headings and category match", async ({ page }) => {
    await page.goto("/hi");
    await expect(placeholder(page)).toHaveAttribute("placeholder", "सरकारी योजनाएँ और सेवाएँ खोजें");
    await placeholder(page).fill("Moovalur");
    await expect(page.getByRole("heading", { name: "योजनाएँ", level: 2, exact: true })).toBeVisible();
    await placeholder(page).fill("परिवहन");
    await expect(page.getByRole("heading", { name: "श्रेणियाँ", level: 2, exact: true })).toBeVisible();
  });

  test("Telugu: translated placeholder and headings", async ({ page }) => {
    await page.goto("/te");
    await expect(placeholder(page)).toHaveAttribute("placeholder", "ప్రభుత్వ పథకాలు మరియు సేవల కోసం వెతకండి");
    await placeholder(page).fill("Moovalur");
    await expect(page.getByRole("heading", { name: "పథకాలు", level: 2, exact: true })).toBeVisible();
  });

  test("axe: no serious or critical issues with results showing", async ({ page }) => {
    await page.goto("/en");
    await placeholder(page).fill("Aadhaar");
    await expect(page.getByRole("status")).toContainText(" found");
    const results = await new AxeBuilder({ page }).analyze();
    const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad, JSON.stringify(bad.map((v) => v.id))).toEqual([]);
  });
});
