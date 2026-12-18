import { statSync } from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import en from "../../messages/en.json";
import hi from "../../messages/hi.json";
import te from "../../messages/te.json";
import { lowContrastText } from "./helpers/contrast";

const MESSAGES = { en, hi, te } as const;
type Locale = keyof typeof MESSAGES;
const u = en.upload;

// tests/fixtures/fixtures.md: generated on 2026-12-18. The clock is pinned to the day after,
// so the good bill stays 21 days old and the old bill 5 months old, whatever today's date is.
const NOW = new Date("2026-12-19T10:00:00+05:30");
const OCR_TIMEOUT = 120_000;
const fixture = (name: string) => path.resolve("tests/fixtures", name);

async function open(page: Page, locale: Locale = "en") {
  await page.clock.setFixedTime(NOW);
  await page.goto(`/${locale}/services/aadhaar/update-address/upload`);
  // The flow is only interactive once the client component has hydrated.
  await page.locator('[data-ready="true"]').waitFor();
}

async function fillDetails(page: Page, locale: Locale = "en", name = "Asha Verma") {
  const m = MESSAGES[locale].upload;
  await page.getByLabel(m.details.nameLabel).fill(name);
  await page.getByLabel(m.details.typeLabel).selectOption("utility-bill");
  await page.getByRole("button", { name: m.details.next }).click();
  await expect(page.getByRole("heading", { name: m.dropzone.heading })).toBeFocused();
}

const fileInput = (page: Page) => page.locator('input[type="file"]');

async function validate(page: Page, file: string, locale: Locale = "en") {
  const m = MESSAGES[locale].upload;
  await fileInput(page).setInputFiles(fixture(file));
  await page.getByRole("button", { name: m.file.validate }).click();
  const heading = page.getByRole("heading", { name: new RegExp(`^(${m.result.passHeading}|${m.result.failHeading})$`) });
  await expect(heading).toBeVisible({ timeout: 90_000 });
  await expect(heading).toBeFocused();
}

const failBanner = (page: Page, locale: Locale = "en") =>
  page.getByRole("region", { name: MESSAGES[locale].upload.result.failHeading });
const passBanner = (page: Page, locale: Locale = "en") =>
  page.getByRole("region", { name: MESSAGES[locale].upload.result.passHeading });

const seriousAxe = async (page: Page) =>
  (await new AxeBuilder({ page }).analyze()).violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => v.id);

test.describe("Upload: file gate (acceptance 6)", () => {
  const rejected = [
    {
      what: "a .docx",
      file: { name: "letter.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0]) },
      reason: u.reasons.fileType,
    },
    {
      what: "a 6 MB PNG",
      file: {
        name: "huge.png",
        mimeType: "image/png",
        buffer: Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(6 * 1024 * 1024)]),
      },
      reason: u.reasons.fileSize,
    },
    {
      what: "an .exe renamed to .png",
      file: { name: "setup.png", mimeType: "image/png", buffer: Buffer.concat([Buffer.from("MZ"), Buffer.alloc(64)]) },
      reason: u.reasons.fileMismatch,
    },
  ];

  for (const { what, file, reason } of rejected) {
    test(`rejects ${what} inline and stays on step 2`, async ({ page }) => {
      await open(page);
      await fillDetails(page);
      await fileInput(page).setInputFiles(file);
      await expect(page.locator("main").getByRole("alert")).toHaveText(reason);
      await expect(page.locator('[aria-current="step"]')).toContainText(u.steps.upload);
      await expect(page.getByRole("button", { name: u.file.validate })).toHaveCount(0);
      // The same rejected file can be chosen again straight away.
      expect(await fileInput(page).inputValue()).toBe("");
    });
  }

  test("accepts good-bill.png with an image preview and its size", async ({ page }) => {
    await open(page);
    await fillDetails(page);
    await fileInput(page).setInputFiles(fixture("good-bill.png"));
    const img = page.getByRole("img", { name: "Preview of good-bill.png" });
    await expect(img).toBeVisible();
    expect(await img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    const kb = Math.round(statSync(fixture("good-bill.png")).size / 1024);
    await expect(page.getByText(`${kb} KB`, { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: u.file.validate })).toBeEnabled();
  });

  test("accepts good-bill.pdf with its first page drawn and its size", async ({ page }) => {
    await open(page);
    await fillDetails(page);
    await fileInput(page).setInputFiles(fixture("good-bill.pdf"));
    const canvas = page.getByRole("img", { name: "First page of good-bill.pdf" });
    await expect(canvas).toBeVisible();
    await expect.poll(() => canvas.evaluate((el: HTMLCanvasElement) => el.width)).toBe(240);
    const kb = Math.round(statSync(fixture("good-bill.pdf")).size / 1024);
    await expect(page.getByText(`${kb} KB`, { exact: true })).toBeVisible();
  });

  test("Delete / Re-select clears the file", async ({ page }) => {
    await open(page);
    await fillDetails(page);
    await fileInput(page).setInputFiles(fixture("good-bill.png"));
    await page.getByRole("button", { name: u.file.remove }).click();
    await expect(page.getByText("good-bill.png")).toHaveCount(0);
    await expect(page.getByRole("button", { name: u.dropzone.browse })).toBeVisible();
    expect(await fileInput(page).inputValue()).toBe("");
  });
});

test.describe("Upload: validation results (acceptance 7)", () => {
  test.setTimeout(OCR_TIMEOUT);

  // scanned-bill.pdf has no text layer: page 1 is rasterised at 150 DPI and read by OCR.
  for (const file of ["good-bill.png", "good-bill.pdf", "scanned-bill.pdf"]) {
    test(`${file} passes and links to the official portal`, async ({ page }) => {
      await open(page);
      await fillDetails(page);
      await validate(page, file);
      const banner = passBanner(page);
      await expect(banner).toContainText(u.result.passText);
      await expect(banner).toContainText(u.result.simulated);
      const link = banner.getByRole("link", { name: new RegExp(u.result.continue) });
      await expect(link).toHaveAttribute("href", "https://myaadhaar.uidai.gov.in");
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", "noopener noreferrer");
      await expect(page.locator('[aria-current="step"]')).toContainText(u.steps.result);
    });
  }

  const failing = [
    { file: "blurry-bill.png", reason: u.reasons.blurry },
    { file: "wrong-name-bill.png", reason: "Document name does not match citizen record" },
    { file: "old-bill.png", reason: "The document is older than 3 months" },
    { file: "low-res-bill.png", reason: "Image resolution below 300 DPI (illegible)" },
    { file: "no-signature-bill.png", reason: u.reasons.noSignature },
  ];
  for (const { file, reason } of failing) {
    test(`${file} fails with its specific reason`, async ({ page }) => {
      await open(page);
      await fillDetails(page);
      await validate(page, file);
      const banner = failBanner(page);
      await expect(banner).toContainText(reason);
      await expect(banner).toContainText(u.result.simulated);
      await expect(page.getByRole("link", { name: new RegExp(u.result.continue) })).toHaveCount(0);
    });
  }

  // tests/fixtures/fixtures.md: the 1-bit scan has no blue ink, so only the signature heuristic fails.
  test("a black-and-white CCITT scan renders, is read by OCR and is not reported as blurry or unreadable", async ({ page }) => {
    await open(page);
    await fillDetails(page);
    await validate(page, "bw-scanned-bill.pdf");
    const banner = failBanner(page);
    await expect(banner).toContainText(u.reasons.noSignature);
    for (const reason of [u.reasons.blurry, u.reasons.noText, u.reasons.readFailed, "Image resolution below 300 DPI"]) {
      await expect(banner).not.toContainText(reason);
    }
    const passed = `(${u.result.status.pass})`;
    for (const id of ["resolution", "text", "name", "address", "docType", "recency"] as const) {
      await expect(page.locator("main")).toContainText(`${u.checks[id]} ${passed}`);
    }
  });

  test("Re-upload returns to step 2 with an empty input, and the same file can be chosen again", async ({ page }) => {
    await open(page);
    await fillDetails(page);
    await validate(page, "no-signature-bill.png");
    await page.getByRole("button", { name: u.result.reupload }).click();
    await expect(page.getByRole("heading", { name: u.dropzone.heading })).toBeFocused();
    await expect(page.locator('[aria-current="step"]')).toContainText(u.steps.upload);
    expect(await fileInput(page).inputValue()).toBe("");
    await fileInput(page).setInputFiles(fixture("no-signature-bill.png"));
    await expect(page.getByRole("img", { name: "Preview of no-signature-bill.png" })).toBeVisible();
    await page.getByRole("button", { name: u.file.validate }).click();
    await expect(failBanner(page)).toContainText(u.reasons.noSignature, { timeout: 90_000 });
  });
});

test.describe("Upload: Hindi and Telugu (acceptance 9)", () => {
  test.setTimeout(OCR_TIMEOUT);

  for (const locale of ["hi", "te"] as const) {
    test(`/${locale} translates the stages, checks and result`, async ({ page }) => {
      const m = MESSAGES[locale].upload;
      // Hold the language data back briefly so the staged progress can be seen.
      await page.route("**/vendor/tesseract/lang/**", async (route) => {
        await new Promise((r) => setTimeout(r, 1500));
        await route.continue();
      });
      await open(page, locale);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await fillDetails(page, locale);
      await fileInput(page).setInputFiles(fixture("no-signature-bill.png"));
      await page.getByRole("button", { name: m.file.validate }).click();
      await expect(page.getByRole("heading", { name: m.progress.heading })).toBeVisible();
      await expect(page.getByText(m.progress.stages.text, { exact: true })).toBeVisible();
      await expect(failBanner(page, locale)).toBeVisible({ timeout: 90_000 });
      await expect(failBanner(page, locale)).toContainText(m.reasons.noSignature);
      await expect(failBanner(page, locale)).toContainText(m.result.simulated);

      const main = (await page.locator("main").innerText()).toLowerCase();
      for (const id of Object.keys(en.upload.checks) as (keyof typeof en.upload.checks)[]) {
        expect(main).toContain(m.checks[id].toLowerCase());
        expect(main, `English check name "${en.upload.checks[id]}"`).not.toContain(en.upload.checks[id].toLowerCase());
      }
      for (const english of [u.result.failHeading, u.result.reupload, u.result.simulated, u.reasons.noSignature]) {
        expect(main).not.toContain(english.toLowerCase());
      }
    });
  }
});

test.describe("Upload: privacy, failure path, keyboard", () => {
  test.setTimeout(OCR_TIMEOUT);

  test("a full run makes only same-origin GETs and never sends the name", async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    const requests: { method: string; url: string; body: string | null }[] = [];
    page.on("request", (r) => requests.push({ method: r.method(), url: r.url(), body: r.postData() }));
    await open(page);
    await fillDetails(page);
    await validate(page, "good-bill.png");
    await expect(passBanner(page)).toBeVisible();

    expect(requests.length).toBeGreaterThan(0);
    for (const r of requests) {
      expect(r.method, r.url).toBe("GET");
      expect(r.body, r.url).toBeNull();
      expect(r.url).not.toContain("Asha");
      if (!r.url.startsWith("blob:") && !r.url.startsWith("data:")) expect(new URL(r.url).origin, r.url).toBe(origin);
    }
    // The OCR engine and its language data really came from the same origin.
    expect(requests.some((r) => r.url.includes("/vendor/tesseract/"))).toBe(true);
  });

  test("a missing OCR engine shows a could-not-read failure within 60 s, then Re-upload works", async ({ page }) => {
    await page.route("**/vendor/tesseract/**", (route) => route.abort());
    await open(page);
    await fillDetails(page);
    await fileInput(page).setInputFiles(fixture("scanned-bill.pdf"));
    const started = Date.now();
    await page.getByRole("button", { name: u.file.validate }).click();
    await expect(failBanner(page)).toContainText(u.reasons.readFailed, { timeout: 60_000 });
    expect(Date.now() - started).toBeLessThan(60_000);
    await page.getByRole("button", { name: u.result.reupload }).click();
    await expect(page.getByRole("heading", { name: u.dropzone.heading })).toBeFocused();
    expect(await fileInput(page).inputValue()).toBe("");
  });

  test("the whole good path works with the keyboard only", async ({ page }) => {
    await open(page);
    const name = page.getByLabel(u.details.nameLabel);
    for (let i = 0; i < 40 && !(await name.evaluate((el) => el === document.activeElement)); i++) {
      await page.keyboard.press("Tab");
    }
    await expect(name).toBeFocused();
    await page.keyboard.type("Asha Verma");
    await page.keyboard.press("Tab");
    await expect(page.getByLabel(u.details.typeLabel)).toBeFocused();
    await page.keyboard.type("Utility");
    await expect(page.getByLabel(u.details.typeLabel)).toHaveValue("utility-bill");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: u.details.next })).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(page.getByRole("heading", { name: u.dropzone.heading })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: u.dropzone.browse })).toBeFocused();
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.keyboard.press("Enter")]);
    await chooser.setFiles(fixture("good-bill.png"));
    await expect(page.getByRole("heading", { name: u.dropzone.heading })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: u.file.validate })).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(page.getByRole("heading", { name: u.result.passHeading })).toBeFocused({ timeout: 90_000 });
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: new RegExp(u.result.continue) })).toBeFocused();
  });
});

test.describe("Upload: accessibility", () => {
  test.setTimeout(OCR_TIMEOUT);

  test("axe finds no serious or critical issues on steps 1 and 2", async ({ page }) => {
    await open(page);
    expect(await seriousAxe(page)).toEqual([]);
    await page.getByRole("button", { name: u.details.next }).click();
    // Step 1 with its validation errors showing.
    expect(await seriousAxe(page)).toEqual([]);
    await fillDetails(page);
    expect(await seriousAxe(page)).toEqual([]);
    await fileInput(page).setInputFiles(fixture("good-bill.png"));
    await expect(page.getByRole("button", { name: u.file.validate })).toBeVisible();
    expect(await seriousAxe(page)).toEqual([]);
  });

  test("axe and banner contrast on the pass result", async ({ page }) => {
    await open(page);
    await fillDetails(page);
    await validate(page, "good-bill.png");
    expect(await seriousAxe(page)).toEqual([]);
    expect(await lowContrastText(passBanner(page))).toEqual([]);
  });

  test("axe and banner contrast on the fail result", async ({ page }) => {
    await open(page);
    await fillDetails(page);
    await validate(page, "no-signature-bill.png");
    expect(await seriousAxe(page)).toEqual([]);
    expect(await lowContrastText(failBanner(page))).toEqual([]);
  });

  test("no horizontal overflow at 360 px on the result", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await open(page, "te");
    await fillDetails(page, "te");
    await validate(page, "no-signature-bill.png", "te");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
