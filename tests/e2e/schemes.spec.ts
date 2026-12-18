import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import central from "../../data/schemes/central.json";
import lakshadweep from "../../data/schemes/lakshadweep.json";
import meta from "../../data/schemes/meta.json";
import puducherry from "../../data/schemes/puducherry.json";
import hi from "../../messages/hi.json";
import { STATE_SLUGS } from "../../lib/data/schemes-schema";

const num = (n: number) => new Intl.NumberFormat("en-IN").format(n);
const cards = (page: Page) => page.locator("main article");

async function expectSafeCtas(page: Page) {
  const ctas = page.locator("main article a");
  await expect(ctas).toHaveCount(await cards(page).count());
  for (const cta of await ctas.all()) {
    await expect(cta).toHaveAttribute("target", "_blank");
    await expect(cta).toHaveAttribute("rel", "noopener noreferrer");
    expect(await cta.getAttribute("href")).toMatch(/^https:\/\/www\.myscheme\.gov\.in\/schemes\//);
  }
}

test.describe("schemes dashboard", () => {
  test("shows the total, both toggle counts and 7 state cards in order", async ({ page }) => {
    await page.goto("/en/schemes");
    await expect(page.getByRole("region", { name: "Total Schemes" })).toContainText(num(meta.total));

    const stateBtn = page.getByRole("button", { name: /State \/ UT Schemes/ });
    const centralBtn = page.getByRole("button", { name: /Central Schemes/ });
    await expect(stateBtn).toHaveAttribute("aria-pressed", "true");
    await expect(stateBtn).toContainText(num(meta.state));
    await expect(centralBtn).toContainText(num(meta.central));

    const stateLinks = page.locator('main a[href^="/en/schemes/state/"]');
    await expect(stateLinks).toHaveCount(STATE_SLUGS.length);
    const hrefs = await stateLinks.evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    expect(hrefs).toEqual(STATE_SLUGS.map((s) => `/en/schemes/state/${s}`));
  });

  for (const slug of STATE_SLUGS) {
    test(`state card ${slug} opens 10 schemes`, async ({ page }) => {
      await page.goto("/en/schemes");
      await page.locator(`main a[href="/en/schemes/state/${slug}"]`).click();
      await expect(page).toHaveURL(new RegExp(`/en/schemes/state/${slug}$`));
      await expect(cards(page)).toHaveCount(10);
      await expectSafeCtas(page);
    });
  }

  test("central toggle and central page each show 10 schemes", async ({ page }) => {
    await page.goto("/en/schemes");
    await page.getByRole("button", { name: /Central Schemes/ }).click();
    await expect(page.getByRole("button", { name: /Central Schemes/ })).toHaveAttribute("aria-pressed", "true");
    await expect(cards(page)).toHaveCount(central.schemes.length);

    await page.goto("/en/schemes/central");
    await expect(cards(page)).toHaveCount(10);
    await expectSafeCtas(page);
  });
});

test.describe("scheme listing", () => {
  test("every tag chip filters to matching cards and All restores 10", async ({ page }) => {
    await page.goto("/en/schemes/state/tamil-nadu");
    const group = page.getByRole("group", { name: "Filter by eligibility" });
    const chips = group.getByRole("button");
    const count = await chips.count();
    expect(count).toBeGreaterThan(1);

    for (let i = 1; i < count; i++) {
      await chips.nth(i).click();
      await expect(chips.nth(i)).toHaveAttribute("aria-pressed", "true");
      const visible = await cards(page).count();
      expect(visible).toBeGreaterThan(0);
      await expect(page.getByText(`Showing ${visible} of 10 schemes`)).toBeVisible();
      const label = (await chips.nth(i).textContent()) ?? "";
      for (const card of await cards(page).all()) {
        await expect(card.getByRole("listitem").filter({ hasText: new RegExp(`^${label}$`) })).toHaveCount(1);
      }
    }

    await group.getByRole("button", { name: "All" }).click();
    await expect(cards(page)).toHaveCount(10);
  });

  test("Lakshadweep labels its borrowed card with the real state", async ({ page }) => {
    await page.goto("/en/schemes/state/lakshadweep");
    const borrowed = lakshadweep.schemes.filter((s) => "sourceJurisdiction" in s);
    expect(borrowed).toHaveLength(10 - lakshadweep.liveCount);
    await expect(page.locator("main article").filter({ hasText: /^(Andhra Pradesh|Telangana) scheme/ })).toHaveCount(
      borrowed.length,
    );
  });

  test("Hindi page: locale-prefixed breadcrumbs, English scheme text marked and explained", async ({ page }) => {
    await page.goto("/hi/schemes/state/kerala");
    const crumbs = page.getByRole("navigation", { name: hi.breadcrumbs.label }).getByRole("link");
    await expect(crumbs).toHaveCount(2);
    for (const href of await crumbs.evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""))) {
      expect(href.startsWith("/hi")).toBe(true);
    }
    await expect(page.locator('main article [lang="en"]')).toHaveCount(10);
    await expect(page.getByText(hi.schemes.englishNote)).toBeVisible();
  });

  test("language switcher keeps the inner page", async ({ page }) => {
    await page.goto("/en/schemes/state/kerala");
    await page.getByRole("navigation", { name: "Language" }).getByRole("link", { name: "हिंदी" }).click();
    await expect(page).toHaveURL(/\/hi\/schemes\/state\/kerala$/);
  });

  test("unknown state is a server-rendered 404", async ({ request }) => {
    const res = await request.get("/en/schemes/state/goa");
    expect(res.status()).toBe(404);
    expect(await res.text()).toContain("Page not found");
  });
});

test.describe("schemes accessibility and layout", () => {
  for (const path of ["/en/schemes", "/hi/schemes/state/tamil-nadu", "/te/schemes/central"]) {
    test(`axe: no serious or critical issues on ${path}`, async ({ page }) => {
      await page.goto(path);
      const results = await new AxeBuilder({ page }).analyze();
      const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(bad, JSON.stringify(bad.map((v) => v.id))).toEqual([]);
    });
  }

  for (const width of [360, 1280]) {
    test(`summaries are never cut off at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const slug of STATE_SLUGS) {
        await page.goto(`/en/schemes/state/${slug}`);
        const clipped = await page
          .locator('main article [data-part="summary"]')
          .evaluateAll((els) => els.filter((e) => e.scrollHeight > e.clientHeight + 1).map((e) => e.textContent));
        expect(clipped, slug).toEqual([]);
        await expect(page.locator('main article [data-part="summary"]')).toHaveCount(10);
      }
    });
  }

  test("no horizontal scroll at 360px, including the longest title", async ({ page }) => {
    const longest = puducherry.schemes.reduce((a, b) => (b.title.length > a.title.length ? b : a));
    await page.setViewportSize({ width: 360, height: 740 });
    for (const path of ["/en/schemes", "/en/schemes/state/puducherry"]) {
      await page.goto(path);
      if (path.endsWith("puducherry")) await expect(page.getByText(longest.title)).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
});
