// Browser-only pdf.js adapter. Loaded lazily from extractFacts; the worker is self-hosted under /vendor/.
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from "pdfjs-dist";
import { MAX_PDF_PAGES } from "../thresholds";
import { readRaster, whiteCanvas, type Raster } from "./image";

export const PDF_WORKER_SRC = "/vendor/pdfjs/pdf.worker.min.mjs";
/**
 * Self-hosted pdf.js image decoders (JBIG2, CCITT, JPEG 2000, ICC). Without them a black-and-white
 * or JPEG 2000 scan renders as a blank page. Copied by scripts/copy-vendor-assets.mjs.
 */
export const PDF_WASM_URL = "/vendor/pdfjs/wasm/";
/** Page 1 of a scanned PDF is rasterised at 150 DPI (PDF units are 72 per inch). */
const RENDER_SCALE = 150 / 72;
/** Guards against huge page sizes: the render never exceeds this many pixels on its longest side. */
const MAX_RENDER_SIDE = 2000;

export type OpenedPdf = {
  doc: PDFDocumentProxy | null;
  encrypted: boolean;
  pages: number;
  close: () => Promise<void>;
};

/** Opens the PDF from memory. A password-protected PDF resolves with `encrypted: true` and no document. */
export async function openPdf(data: Uint8Array, signal: AbortSignal): Promise<OpenedPdf> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER_SRC;
  // pdf.js 6 removed `isEvalSupported`: it no longer contains any eval or new Function code path.
  const task: PDFDocumentLoadingTask = pdfjs.getDocument({
    data,
    enableXfa: false,
    stopAtErrors: false,
    wasmUrl: PDF_WASM_URL,
    // Only real errors reach the console; pdf.js warns about many harmless quirks of real-world PDFs.
    verbosity: pdfjs.VerbosityLevel.ERRORS,
  });
  const close = async () => {
    signal.removeEventListener("abort", onAbort);
    await task.destroy().catch(() => undefined);
  };
  const onAbort = () => void close();
  signal.addEventListener("abort", onAbort, { once: true });
  try {
    const doc = await task.promise;
    return { doc, encrypted: false, pages: doc.numPages, close };
  } catch (err) {
    if (err instanceof Error && err.name === "PasswordException") {
      await close();
      return { doc: null, encrypted: true, pages: 0, close: async () => undefined };
    }
    await close();
    throw err;
  }
}

/** Text of the first pages (at most MAX_PDF_PAGES), joined with spaces and newlines. */
export async function readPdfText(doc: PDFDocumentProxy): Promise<string> {
  const parts: string[] = [];
  const last = Math.min(doc.numPages, MAX_PDF_PAGES);
  for (let n = 1; n <= last; n++) {
    const page = await doc.getPage(n);
    const content = await page.getTextContent();
    parts.push(content.items.map((item) => ("str" in item ? item.str : "")).join(" "));
    page.cleanup();
  }
  return parts.join("\n");
}

/** True when any form field is a signature field (/FT /Sig). */
export async function hasSignatureField(doc: PDFDocumentProxy): Promise<boolean> {
  const fields: unknown = await doc.getFieldObjects();
  if (!fields) return false;
  const groups: unknown[] =
    fields instanceof Map ? [...fields.values()] : Object.values(fields as Record<string, unknown>);
  return groups.some(
    (group) =>
      Array.isArray(group) &&
      group.some((f) => typeof f === "object" && f !== null && (f as { type?: unknown }).type === "signature"),
  );
}

/** Renders page 1 at 150 DPI onto a detached canvas and returns its pixels. */
export async function renderFirstPage(doc: PDFDocumentProxy, signal: AbortSignal): Promise<Raster> {
  const page = await doc.getPage(1);
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(RENDER_SCALE, MAX_RENDER_SIDE / Math.max(base.width, base.height));
  const viewport = page.getViewport({ scale });
  const canvas = whiteCanvas(Math.round(viewport.width), Math.round(viewport.height));
  const task = page.render({ canvas, viewport });
  const onAbort = () => task.cancel();
  signal.addEventListener("abort", onAbort, { once: true });
  try {
    await task.promise;
  } finally {
    signal.removeEventListener("abort", onAbort);
    page.cleanup();
  }
  return readRaster(canvas);
}
