// @vitest-environment node
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { copyVendorAssets } from "../../scripts/copy-vendor-assets.mjs";

const EXPECTED = [
  "pdfjs/pdf.worker.min.mjs",
  // Image decoders pdf.js loads from wasmUrl: JBIG2 and CCITT (black-and-white scans), JPEG 2000,
  // ICC colour profiles, each with its plain-JS fallback.
  "pdfjs/wasm/jbig2.wasm",
  "pdfjs/wasm/jbig2_nowasm_fallback.js",
  "pdfjs/wasm/openjpeg.wasm",
  "pdfjs/wasm/openjpeg_nowasm_fallback.js",
  "pdfjs/wasm/qcms_bg.wasm",
  "tesseract/worker.min.js",
  "tesseract/core/tesseract-core.wasm.js",
  "tesseract/core/tesseract-core.wasm",
  "tesseract/core/tesseract-core-simd.wasm.js",
  "tesseract/core/tesseract-core-simd.wasm",
  "tesseract/core/tesseract-core-lstm.wasm.js",
  "tesseract/core/tesseract-core-lstm.wasm",
  "tesseract/core/tesseract-core-simd-lstm.wasm.js",
  "tesseract/core/tesseract-core-simd-lstm.wasm",
  // tesseract.js 7 also picks relaxed-SIMD builds when the browser supports them.
  "tesseract/core/tesseract-core-relaxedsimd.wasm.js",
  "tesseract/core/tesseract-core-relaxedsimd.wasm",
  "tesseract/core/tesseract-core-relaxedsimd-lstm.wasm.js",
  "tesseract/core/tesseract-core-relaxedsimd-lstm.wasm",
  "tesseract/lang/eng.traineddata.gz",
  "tesseract/lang/hin.traineddata.gz",
];

const outDir = mkdtempSync(join(tmpdir(), "vendor-test-"));
afterAll(() => rmSync(outDir, { recursive: true, force: true }));

describe("copyVendorAssets", () => {
  it("copies every pdf.js and tesseract asset, non-empty", async () => {
    await copyVendorAssets(outDir);
    for (const rel of EXPECTED) {
      const size = statSync(join(outDir, rel)).size;
      expect(size, rel).toBeGreaterThan(0);
    }
    expect(statSync(join(outDir, "tesseract/lang/hin.traineddata.gz")).size).toBeGreaterThan(100 * 1024);
  });

  it("is idempotent on a second run", async () => {
    const before = EXPECTED.map((rel) => statSync(join(outDir, rel)).size);
    await copyVendorAssets(outDir);
    const after = EXPECTED.map((rel) => statSync(join(outDir, rel)).size);
    expect(after).toEqual(before);
  });
});
