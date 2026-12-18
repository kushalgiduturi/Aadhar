/**
 * Generates the validation fixtures in tests/fixtures/ by rendering one HTML bill template
 * in Playwright's Chromium, entirely offline (setContent, no network).
 * The persona is fictional: Asha Verma, 14 Lake View Road, Gandhi Nagar, Hyderabad 500 001.
 * Run: npm run fixtures
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium, type Page } from "@playwright/test";

const OUT = resolve(__dirname, "..", "tests", "fixtures");
const MAX_FIXTURE_BYTES = 1024 * 1024;
/** A4 at 150 DPI. */
const A4_W = 1240;
const A4_H = 1754;

type Bill = {
  name: string;
  billDate: Date;
  blurPx: number;
  signature: boolean;
  /** 1 renders at A4 150 DPI, 0.5 at 75 DPI. */
  scale: number;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (d: Date) => `${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function daysAgo(today: Date, days: number): Date {
  return new Date(today.getFullYear(), today.getMonth(), today.getDate() - days);
}

function monthsAgo(today: Date, months: number): Date {
  return new Date(today.getFullYear(), today.getMonth() - months, today.getDate());
}

// A pen-like stroke, #1d3a8a, placed in the lower third of the page.
const SIGNATURE_SVG = `<svg class="sig" width="420" height="150" viewBox="0 0 420 150" aria-hidden="true">
  <path d="M10 110 C 40 20, 70 20, 80 100 S 120 140, 140 60 S 190 10, 200 100 C 210 140, 250 30, 270 80
           S 320 130, 340 60 C 350 30, 380 40, 410 90"
        fill="none" stroke="#1d3a8a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M60 128 L 380 122" fill="none" stroke="#1d3a8a" stroke-width="5" stroke-linecap="round"/>
</svg>`;

function billHtml(b: Bill): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { background: #ffffff; }
  body { width: ${A4_W}px; height: ${A4_H}px; zoom: ${b.scale}; font-family: Arial, Helvetica, sans-serif; color: #000000; }
  .sheet { position: relative; width: ${A4_W}px; height: ${A4_H}px; padding: 90px 100px; }
  /* Only blurred bills get a filter: any CSS filter makes Chromium rasterise the PDF (no text layer). */
  ${b.blurPx > 0 ? `.sheet { filter: blur(${b.blurPx}px); }` : ""}
  h1 { font-size: 64px; font-weight: 700; letter-spacing: 1px; }
  .sub { font-size: 34px; margin-top: 14px; }
  hr { border: 0; border-top: 4px solid #000000; margin: 40px 0; }
  .row { font-size: 40px; line-height: 1.6; }
  .label { font-weight: 700; }
  table { width: 100%; border-collapse: collapse; margin-top: 30px; font-size: 38px; }
  td { border: 3px solid #000000; padding: 16px 20px; }
  .sigblock { position: absolute; left: 100px; top: 1330px; }
  .sig { display: block; }
  .sigcap { font-size: 34px; margin-top: 8px; }
  .foot { position: absolute; left: 100px; bottom: 80px; font-size: 28px; color: #333333; }
</style></head><body><div class="sheet">
  <h1>ELECTRICITY BILL</h1>
  <p class="sub">Sample Power Distribution Company (fictional, for testing)</p>
  <hr>
  <p class="row"><span class="label">Consumer Name:</span> ${b.name}</p>
  <p class="row"><span class="label">Address:</span> 14 Lake View Road, Gandhi Nagar,</p>
  <p class="row">Hyderabad 500 001</p>
  <p class="row"><span class="label">Consumer No:</span> TS-0457-88213</p>
  <p class="row"><span class="label">Bill Date:</span> ${fmt(b.billDate)}</p>
  <table>
    <tr><td>Units consumed</td><td>212</td></tr>
    <tr><td>Energy charges</td><td>Rs 1,245.00</td></tr>
    <tr><td>Amount payable</td><td>Rs 1,310.00</td></tr>
  </table>
  ${b.signature ? `<div class="sigblock">${SIGNATURE_SVG}<p class="sigcap">Authorised Signatory</p></div>` : ""}
  <p class="foot">Specimen document generated for software testing only.</p>
</div></body></html>`;
}

async function renderPng(page: Page, b: Bill): Promise<Buffer> {
  await page.setViewportSize({ width: Math.round(A4_W * b.scale), height: Math.round(A4_H * b.scale) });
  await page.setContent(billHtml(b), { waitUntil: "load" });
  return page.screenshot({ type: "png", fullPage: false });
}

async function renderPdf(page: Page, html: string, scale: number): Promise<Buffer> {
  await page.setViewportSize({ width: A4_W, height: A4_H });
  await page.setContent(html, { waitUntil: "load" });
  return page.pdf({ format: "A4", printBackground: true, scale, margin: { top: "0", right: "0", bottom: "0", left: "0" } });
}

/**
 * Pillow converts the good bill to a 1-bit image and saves it as a one-page PDF. For mode "1" images
 * Pillow writes the image with /CCITTFaxDecode (Group 4, K -1), the encoding of a black-and-white
 * office scanner. Threshold, no dithering, so text stays crisp like a real B&W scan.
 * 1240 by 1754 px at 150 DPI gives a 595.2 by 841.92 pt page.
 */
const BW_SCRIPT = `
import sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("L").point(lambda p: 255 if p > 160 else 0, mode="1")
im.save(dst, "PDF", resolution=150)
`;

/**
 * Black-and-white CCITT G4 scan of the good bill. Needs Python 3 with Pillow at generation time
 * (the repo has no pure-JS CCITT encoder). Without them the committed file is kept as it is.
 */
function bwScannedPdf(png: Buffer): Buffer | null {
  const dir = mkdtempSync(join(tmpdir(), "bw-fixture-"));
  try {
    const src = join(dir, "in.png");
    const dst = join(dir, "out.pdf");
    writeFileSync(src, png);
    const run = spawnSync("python", ["-c", BW_SCRIPT, src, dst], { encoding: "utf8" });
    if (run.status !== 0 || !existsSync(dst)) {
      console.warn(`bw-scanned-bill.pdf: Python with Pillow is not available (${run.stderr || run.error}).`);
      return null;
    }
    const pdf = readFileSync(dst);
    if (!pdf.includes("/CCITTFaxDecode")) throw new Error("bw-scanned-bill.pdf is not CCITT encoded");
    return pdf;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

type Fixture = { file: string; outcome: string; bytes: Buffer };

async function main() {
  const today = new Date();
  const good: Bill = { name: "ASHA VERMA", billDate: daysAgo(today, 20), blurPx: 0, signature: true, scale: 1 };
  const old = monthsAgo(today, 5);

  // No LCD (subpixel) text: its coloured fringes would read as blue "ink" in the signature heuristic.
  const browser = await chromium.launch({ args: ["--disable-lcd-text"] });
  const context = await browser.newContext({ deviceScaleFactor: 1, offline: true, javaScriptEnabled: false });
  const page = await context.newPage();
  // Belt and braces: the templates are self-contained, so any request is a bug.
  await page.route("**/*", (route) => (route.request().url().startsWith("data:") ? route.continue() : route.abort()));

  const fixtures: Fixture[] = [];
  const add = (file: string, outcome: string, bytes: Buffer) => fixtures.push({ file, outcome, bytes });

  const goodPng = await renderPng(page, good);
  add("good-bill.png", "PASS: every check passes (utility bill, name Asha Verma, bill date 20 days ago, blue signature).", goodPng);
  // CSS px to PDF: A4 is 793.7 CSS px wide, the template is 1240 px wide.
  add(
    "good-bill.pdf",
    "PASS: text-layer PDF of the same bill; signature found by ink ratio on the rendered page 1.",
    await renderPdf(page, billHtml(good), 793.7 / A4_W),
  );
  add(
    "blurry-bill.png",
    "FAIL resolution (blurry, illegible scan): same bill with a 4 px CSS blur. OCR is garbled, so name, address, recency and signature are expected to fail too.",
    await renderPng(page, { ...good, blurPx: 4 }),
  );
  add(
    "wrong-name-bill.png",
    "FAIL name (Document name does not match citizen record): the bill is for Ravi Kumar.",
    await renderPng(page, { ...good, name: "RAVI KUMAR" }),
  );
  add(
    "old-bill.png",
    `FAIL recency: bill date 5 months before generation (${iso(old)}).`,
    await renderPng(page, { ...good, billDate: old }),
  );
  add(
    "low-res-bill.png",
    "FAIL resolution (below 150 DPI): 620 by 877 px, A4 at 75 DPI.",
    await renderPng(page, { ...good, scale: 0.5 }),
  );
  add(
    "no-signature-bill.png",
    "FAIL signature (heuristic): no blue ink in the lower third; every other check passes.",
    await renderPng(page, { ...good, signature: false }),
  );
  const scannedHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
    @page { size: A4; margin: 0; } * { margin: 0; padding: 0; }
    img { display: block; width: 210mm; height: 297mm; }
  </style></head><body><img alt="" src="data:image/png;base64,${goodPng.toString("base64")}"></body></html>`;
  add(
    "scanned-bill.pdf",
    "PASS: the good PNG embedded as a full-page image, no text layer; read by rasterising page 1 at 150 DPI and OCR.",
    await renderPdf(page, scannedHtml, 1),
  );
  const bwOutcome =
    "FAIL signature (heuristic) only: the good bill as a black-and-white office scan (1-bit, CCITT Group 4 PDF, 150 DPI, " +
    "no text layer). The page renders, OCR reads it, and resolution, text, name, address, type and date all pass. A 1-bit " +
    "scan has no blue ink, so the pen-ink signature heuristic cannot see the signature (known limitation). Without the " +
    "self-hosted pdf.js decoders (wasmUrl) the page renders blank and fails as blurry with too little text.";
  const bw = bwScannedPdf(goodPng) ?? (existsSync(join(OUT, "bw-scanned-bill.pdf")) ? readFileSync(join(OUT, "bw-scanned-bill.pdf")) : null);
  if (!bw) throw new Error("bw-scanned-bill.pdf: install Python 3 with Pillow to generate it");
  add("bw-scanned-bill.pdf", bwOutcome, bw);

  await browser.close();

  mkdirSync(OUT, { recursive: true });
  const lines: string[] = [];
  for (const f of fixtures) {
    if (f.bytes.length >= MAX_FIXTURE_BYTES) throw new Error(`${f.file} is ${f.bytes.length} bytes, over 1 MB`);
    writeFileSync(join(OUT, f.file), f.bytes);
    const size = statSync(join(OUT, f.file)).size;
    lines.push(`| \`${f.file}\` | ${(size / 1024).toFixed(0)} KB | ${f.outcome} |`);
    console.log(`${f.file}: ${size} bytes`);
  }

  const md = `# Validation fixtures

Generated by \`npm run fixtures\` (\`scripts/make-fixtures.ts\`), which renders one HTML bill
template in Playwright's Chromium, offline. Do not edit these files by hand.

- Fixtures generated on: ${iso(today)}
- Good bill date: ${iso(good.billDate)} (20 days before generation)
- Old bill date: ${iso(old)} (5 months before generation)
- Persona (fictional): Asha Verma, 14 Lake View Road, Gandhi Nagar, Hyderabad 500 001
- Document type to select: Utility bill (electricity)
- Name to type: Asha Verma
- Dates are relative to the generation date. E2E tests fix \`now\` with the page clock, so the
  fixtures never go stale.

| File | Size | Intended outcome |
| --- | --- | --- |
${lines.join("\n")}

## Measured metrics and thresholds (Task 5, 2026-12-18)

Measured in Chromium through the upload page (\`blurScore\` is the Laplacian variance of the
grey raster, at most 2000 px a side; \`inkRatioLowerThird\` is the share of blue-to-violet pen-ink
pixels in the lower third of page 1). Re-measure if the fixtures are regenerated, and move the
e2e clock in \`tests/e2e/upload.spec.ts\` (\`NOW\`) to the new generation date plus 1 day.

| File | blurScore | inkRatioLowerThird |
| --- | --- | --- |
| \`good-bill.png\` | 1972.9 | 0.00935 |
| \`good-bill.pdf\` | n/a (text layer) | 0.00934 |
| \`scanned-bill.pdf\` | 1573.9 | 0.00930 |
| \`blurry-bill.png\` | 1.1 | 0.00108 |
| \`wrong-name-bill.png\` | 1969.5 | 0.00935 |
| \`old-bill.png\` | 1965.3 | 0.00935 |
| \`low-res-bill.png\` | 5396.1 | 0.00899 |
| \`no-signature-bill.png\` | 1855.5 | 0 |
| \`bw-scanned-bill.pdf\` | passes BLUR_MIN | 0 (1-bit, no colour) |

Thresholds in \`lib/validation/thresholds.ts\`: \`BLUR_MIN = 100\` (passing minimum 1573.9, failing
1.1) and \`INK_MIN = 0.002\` (passing minimum 0.00899, failing 0). Both separate every fixture with a
wide margin. They stay below the arithmetic midpoints (787 and 0.0045) on purpose: a real phone
photo of a document is softer than these renders, and a real signature can be thinner.
`;
  writeFileSync(join(OUT, "fixtures.md"), md);
  console.log(`fixtures.md written (generated on ${iso(today)})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
