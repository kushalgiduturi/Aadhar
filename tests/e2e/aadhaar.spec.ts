import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { AADHAAR_GROUPS } from "../../data/services";
import en from "../../messages/en.json";

const groupLabels = AADHAAR_GROUPS.map((g) => en.aadhaar.groups[g.id]);
const total = AADHAAR_GROUPS.reduce((n, g) => n + g.items.length, 0);

test.describe("Aadhaar services menu", () => {
  test("shows 5 groups, 24 items and only Update Address active", async ({ page }) => {
    await page.goto("/en/services/aadhaar");
    await expect(page.locator("main section h2")).toHaveText(groupLabels);
    await expect(page.locator("main section li")).toHaveCount(total);
    expect(total).toBe(24);

    const highlighted = page.locator('main section[data-highlight="true"]');
    await expect(highlighted).toHaveCount(1);
    await expect(highlighted.locator("h2")).toHaveText(en.aadhaar.groups["update-services"]);

    const internal = page.locator('main section a:not([target="_blank"])');
    await expect(internal).toHaveCount(1);
    await expect(internal).toHaveAccessibleName(en.aadhaar.items["update-address"]);
    expect(await internal.getAttribute("href")).toMatch(/\/en\/services\/aadhaar\/update-address$/);

    const disabled = page.locator('main section [aria-disabled="true"]');
    await expect(disabled).toHaveCount(23);
    for (const d of await disabled.all()) await expect(d).toContainText("Coming Soon");

    const official = page.getByRole("link", { name: /^Go to official UIDAI: / });
    await expect(official).toHaveCount(23);
    const names = new Set<string>();
    for (const link of await official.all()) {
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", "noopener noreferrer");
      await expect(link).toHaveAttribute("href", "https://uidai.gov.in/");
      names.add((await link.getAttribute("aria-label")) ?? "");
    }
    expect(names.size).toBe(23);

    const inPerson = page.getByText(en.aadhaar.inPerson, { exact: true });
    await expect(inPerson).toHaveCount(1);
    await expect(page.locator("main section li").filter({ has: inPerson })).toContainText(en.aadhaar.items["update-biometrics"]);
  });

  for (const locale of ["en", "hi"]) {
    test(`the Aadhaar card on /${locale}/services leads here`, async ({ page }) => {
      await page.goto(`/${locale}/services`);
      await page.locator('[role="tabpanel"]:not([hidden]) a').first().click();
      await expect(page).toHaveURL(new RegExp(`/${locale}/services/aadhaar$`));
    });
  }

  test("Telugu breadcrumbs lead back", async ({ page }) => {
    await page.goto("/te/services/aadhaar");
    const hrefs = await page.locator("main nav a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    expect(hrefs).toEqual(["/te", "/te/services"]);
  });

  test("5 columns at 1280px, stacked at 360px", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/en/services/aadhaar");
    const sections = page.locator("main section");
    const tops = async () => Promise.all((await sections.all()).map(async (s) => (await s.boundingBox())!.y));
    const wide = await tops();
    expect(new Set(wide).size).toBe(1);

    await page.setViewportSize({ width: 360, height: 740 });
    const narrow = await tops();
    for (let i = 1; i < narrow.length; i++) expect(narrow[i]!).toBeGreaterThan(narrow[i - 1]!);
  });

  test("no overflow at 360px in any language", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    for (const locale of ["en", "hi", "te"]) {
      await page.goto(`/${locale}/services/aadhaar`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, locale).toBeLessThanOrEqual(0);
      const spill = await page.locator("main section li").evaluateAll((lis) =>
        lis.filter((li) => {
          const box = li.getBoundingClientRect();
          return [...li.querySelectorAll("*")].some((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 1 && (r.left < box.left - 0.5 || r.right > box.right + 0.5);
          });
        }).length,
      );
      expect(spill, locale).toBe(0);
    }
  });

  test("text in disabled items meets 4.5:1 contrast on its real background", async ({ page }) => {
    // axe skips aria-disabled subtrees, so measure directly.
    await page.goto("/en/services/aadhaar");
    const failures = await page.locator('main section [aria-disabled="true"]').evaluateAll((els) => {
      const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
      const lum = ([r, g, b]: number[]) => {
        const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(b!);
      };
      const bgOf = (el: Element | null): number[] => {
        for (let e = el; e; e = e.parentElement) {
          const c = rgb(getComputedStyle(e).backgroundColor);
          if (c.length >= 3 && (c[3] ?? 1) > 0) return c;
        }
        return [255, 255, 255];
      };
      const out: string[] = [];
      for (const root of els) {
        for (const el of root.querySelectorAll("span")) {
          if (!el.childNodes.length || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) continue;
          const fg = lum(rgb(getComputedStyle(el).color));
          const bg = lum(bgOf(el));
          const ratio = (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
          if (ratio < 4.5) out.push(`${el.textContent!.trim()} ${ratio.toFixed(2)}`);
        }
      }
      return out;
    });
    expect(failures).toEqual([]);
  });

  for (const path of ["/en/services/aadhaar", "/hi/services/aadhaar", "/te/services/aadhaar"]) {
    test(`axe: no serious or critical issues on ${path}`, async ({ page }) => {
      await page.goto(path);
      const results = await new AxeBuilder({ page }).analyze();
      const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(bad, JSON.stringify(bad.map((v) => v.id))).toEqual([]);
    });
  }
});
