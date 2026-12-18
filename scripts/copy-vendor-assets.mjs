// Copies the pdf.js worker and image-decoder wasm, and the tesseract.js worker, wasm cores and language data
// from node_modules into public/vendor/ so they are served from the same origin (no CDN).
// Runs before dev and build (predev, prebuild). Output is git-ignored.
import { copyFile, mkdir, readdir, stat } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const pkgDir = (name) => dirname(require.resolve(`${name}/package.json`));

/** tesseract.js uses LSTM only (OEM 1), whose default language data is the 4.0.0_best_int set. */
const LANG_SET = "4.0.0_best_int";
const LANGS = ["eng", "hin"];
/**
 * pdf.js image decoders loaded from the getDocument `wasmUrl`: JBIG2 and CCITT (black-and-white
 * office scans), JPEG 2000 (openjpeg) and ICC colour (qcms), plus the plain-JS fallbacks used when
 * wasm cannot start. Without them those scans render as a blank page. quickjs (PDF scripting) is
 * not copied: scripting stays off.
 */
const PDFJS_WASM = [
  "jbig2.wasm",
  "jbig2_nowasm_fallback.js",
  "openjpeg.wasm",
  "openjpeg_nowasm_fallback.js",
  "qcms_bg.wasm",
];

function plan() {
  const pdfjs = pkgDir("pdfjs-dist");
  const tess = pkgDir("tesseract.js");
  const core = pkgDir("tesseract.js-core");
  const items = [
    { from: join(pdfjs, "build", "pdf.worker.min.mjs"), to: "pdfjs/pdf.worker.min.mjs" },
    { from: join(tess, "dist", "worker.min.js"), to: "tesseract/worker.min.js" },
    ...PDFJS_WASM.map((f) => ({ from: join(pdfjs, "wasm", f), to: `pdfjs/wasm/${f}` })),
  ];
  for (const lang of LANGS) {
    items.push({
      from: join(pkgDir(`@tesseract.js-data/${lang}`), LANG_SET, `${lang}.traineddata.gz`),
      to: `tesseract/lang/${lang}.traineddata.gz`,
    });
  }
  return { items, core };
}

async function copyIfChanged(from, to) {
  const src = await stat(from);
  const dest = await stat(to).catch(() => null);
  if (dest && dest.size === src.size && dest.mtimeMs >= src.mtimeMs) return false;
  await mkdir(dirname(to), { recursive: true });
  await copyFile(from, to);
  return true;
}

/** Copies every asset into outDir. Safe to run repeatedly. Returns the relative paths written or kept. */
export async function copyVendorAssets(outDir) {
  const { items, core } = plan();
  const coreFiles = (await readdir(core)).filter((f) => /^tesseract-core.*\.wasm(\.js)?$/.test(f));
  if (coreFiles.length === 0) throw new Error("tesseract.js-core: no wasm files found");
  for (const f of coreFiles) items.push({ from: join(core, f), to: `tesseract/core/${f}` });

  for (const { from, to } of items) {
    await copyIfChanged(from, join(outDir, to));
  }
  return items.map((i) => i.to).sort();
}

const isCli = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isCli) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const out = join(root, "public", "vendor");
  copyVendorAssets(out)
    .then((files) => console.log(`vendor: ${files.length} assets in public/vendor`))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
