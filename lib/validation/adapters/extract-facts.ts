// Browser-only. Reads the chosen file into DocumentFacts for the pure checks. The file never leaves
// the browser: pdf.js and tesseract.js run from same-origin /vendor/ assets, loaded only on first use.
// Nothing here logs file contents or the file name.
import { checkFile, readHead } from "../file-gate";
import { MAX_PDF_PAGES, MIN_LETTERS } from "../thresholds";
import type { DocumentFacts } from "../types";
import type { Raster } from "./image";

export type Stage = "format" | "legibility" | "text" | "name" | "signature";

export type ExtractOptions = {
  signal: AbortSignal;
  onStage: (s: Stage) => void;
  /** Overall limit; on expiry the facts carry readError "timeout" and all workers are terminated. */
  timeoutMs?: number;
};

export const EXTRACT_TIMEOUT_MS = 60_000;

const hasLetters = (text: string) => (text.match(/\p{L}/gu)?.length ?? 0) >= MIN_LETTERS;

function abortError(): DOMException {
  return new DOMException("Aborted", "AbortError");
}

/** Rejects as soon as the signal aborts, so a hung engine cannot hold the flow. */
function whenAborted(signal: AbortSignal): Promise<never> {
  return new Promise((_, reject) => {
    if (signal.aborted) reject(abortError());
    else signal.addEventListener("abort", () => reject(abortError()), { once: true });
  });
}

type Step = (s: Stage) => void;

async function ocrInto(facts: DocumentFacts, canvas: HTMLCanvasElement, signal: AbortSignal): Promise<void> {
  const { recognizeCanvas } = await import("./load-ocr");
  try {
    facts.text = await recognizeCanvas(canvas, signal);
  } catch (err) {
    if (signal.aborted) throw err;
    facts.readError = "ocr";
  }
}

async function readImage(file: File, facts: DocumentFacts, signal: AbortSignal, step: Step): Promise<void> {
  const img = await import("./image");
  step("legibility");
  let raster: Raster;
  try {
    const decoded = await img.rasterFromImage(file);
    raster = decoded.raster;
    facts.pixels = decoded.original;
    facts.blurScore = img.blurScoreOf(raster);
    // Cheap, so measured before OCR: a later OCR timeout still keeps the signature evidence.
    facts.inkRatioLowerThird = img.inkRatioLowerThird(raster);
  } catch {
    if (signal.aborted) throw abortError();
    // The bytes look like an image but cannot be decoded.
    facts.readError = "ocr";
    return;
  }
  step("text");
  await ocrInto(facts, raster.canvas, signal);
  // Name and signature are judged by the pure checks; these stages only mark progress.
  step("name");
  step("signature");
}

async function readPdf(file: File, facts: DocumentFacts, signal: AbortSignal, step: Step): Promise<void> {
  const [pdf, img] = await Promise.all([import("./load-pdf"), import("./image")]);
  const data = new Uint8Array(await file.arrayBuffer());
  let opened: Awaited<ReturnType<typeof pdf.openPdf>>;
  try {
    opened = await pdf.openPdf(data, signal);
  } catch {
    if (signal.aborted) throw abortError();
    facts.readError = "pdf";
    return;
  }
  const info = { encrypted: opened.encrypted, pages: opened.pages, hasTextLayer: false, hasSignatureField: false };
  facts.pdf = info;
  const doc = opened.doc;
  // Encrypted or too many pages: the format check fails, nothing else is read.
  if (!doc || info.pages > MAX_PDF_PAGES) {
    await opened.close();
    return;
  }
  try {
    step("legibility");
    let page1: Raster;
    let layerText: string;
    try {
      layerText = await pdf.readPdfText(doc);
      info.hasTextLayer = hasLetters(layerText);
      page1 = await pdf.renderFirstPage(doc, signal);
    } catch {
      if (signal.aborted) throw abortError();
      facts.readError = "pdf";
      return;
    }
    if (!info.hasTextLayer) {
      facts.pixels = { width: page1.width, height: page1.height };
      facts.blurScore = img.blurScoreOf(page1);
    }
    // Signature evidence is cheap, so it is gathered before OCR and survives an OCR timeout.
    facts.inkRatioLowerThird = img.inkRatioLowerThird(page1);
    try {
      info.hasSignatureField = await pdf.hasSignatureField(doc);
    } catch {
      if (signal.aborted) throw abortError();
    }
    step("text");
    if (info.hasTextLayer) facts.text = layerText;
    else await ocrInto(facts, page1.canvas, signal);
    // Name and signature are judged by the pure checks; these stages only mark progress.
    step("name");
    step("signature");
  } finally {
    await opened.close();
  }
}

/**
 * Reads the file and returns the facts the checks need. Stages are emitted in order:
 * format, legibility, text, name, signature (a file that fails the format gate stops after "format").
 * Rejects with an AbortError only when `opts.signal` aborts; read failures and the timeout are
 * reported through `readError` instead.
 */
export async function extractFacts(file: File, opts: ExtractOptions): Promise<DocumentFacts> {
  const { signal, onStage, timeoutMs = EXTRACT_TIMEOUT_MS } = opts;
  if (signal.aborted) throw abortError();

  const inner = new AbortController();
  const forward = () => inner.abort();
  signal.addEventListener("abort", forward, { once: true });
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    inner.abort();
  }, timeoutMs);
  const step: Step = (s) => {
    if (!inner.signal.aborted) onStage(s);
  };

  const facts: DocumentFacts = {
    name: file.name,
    type: file.type,
    size: file.size,
    head: new Uint8Array(0),
    kind: null,
    text: "",
  };

  try {
    step("format");
    facts.head = await readHead(file);
    const gate = checkFile(facts);
    if (!gate.ok) return { ...facts };
    facts.kind = gate.kind;
    const work = gate.kind === "pdf" ? readPdf(file, facts, inner.signal, step) : readImage(file, facts, inner.signal, step);
    const stopped = whenAborted(inner.signal);
    // The loser of the race settles later; swallow it so it never surfaces as an unhandled rejection.
    work.catch(() => undefined);
    stopped.catch(() => undefined);
    await Promise.race([work, stopped]);
    return { ...facts };
  } catch {
    if (signal.aborted) throw abortError();
    if (timedOut) return { ...facts, readError: "timeout" };
    // Anything unexpected is reported as a failed read rather than an endless spinner.
    return { ...facts, readError: facts.kind === "pdf" ? "pdf" : "ocr" };
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", forward);
    // Stops any engine still running (for example after a timeout) and terminates its workers.
    inner.abort();
  }
}
