import { POA_TYPES } from "@/data/poa";
import { findPin, hasAddressKeyword } from "./address";
import { hasDocTypeKeyword } from "./doc-type";
import { checkFile } from "./file-gate";
import { nameScore } from "./name-match";
import { latestDate } from "./recency";
import {
  BLUR_MIN,
  INK_MIN,
  MAX_PDF_PAGES,
  MIN_LETTERS,
  MIN_LONG_EDGE,
  MIN_SHORT_EDGE,
  NAME_MIN,
  RASTER_EDGE_TOLERANCE,
} from "./thresholds";
import type { CheckId, CheckResult, DocumentFacts, ValidationInput } from "./types";

export type Check = (facts: DocumentFacts, input: ValidationInput) => CheckResult;

const pass = (id: CheckId): CheckResult => ({ id, status: "pass", reasonKey: "ok" });
const fail = (id: CheckId, reasonKey: string, params?: CheckResult["params"]): CheckResult =>
  params ? { id, status: "fail", reasonKey, params } : { id, status: "fail", reasonKey };

export const checkFormat: Check = (facts) => {
  const gate = checkFile(facts);
  if (!gate.ok) return fail("format", gate.reasonKey);
  if (gate.kind === "pdf" && facts.pdf) {
    if (facts.pdf.encrypted) return fail("format", "pdfEncrypted");
    if (facts.pdf.pages > MAX_PDF_PAGES) return fail("format", "pdfTooManyPages", { max: MAX_PDF_PAGES });
  }
  return pass("format");
};

export const checkResolution: Check = (facts) => {
  if (facts.kind === "pdf" && facts.pdf?.hasTextLayer) return pass("resolution");
  if (!facts.pixels) return fail("resolution", "readFailed");
  const { width, height } = facts.pixels;
  const long = Math.max(width, height);
  const short = Math.min(width, height);
  // Reaching here as a PDF means page 1 was rasterised by us (no text layer): allow rounding slack.
  const slack = facts.kind === "pdf" ? 1 - RASTER_EDGE_TOLERANCE : 1;
  if (long < MIN_LONG_EDGE * slack || short < MIN_SHORT_EDGE * slack) {
    const dpi = Math.floor(Math.min(long / 11.69, short / 8.27));
    return fail("resolution", "lowDpi", { dpi });
  }
  if (facts.blurScore !== undefined && facts.blurScore < BLUR_MIN) return fail("resolution", "blurry");
  return pass("resolution");
};

export const checkText: Check = (facts) => {
  // A timeout gets its own advice: the first run downloads the reading engine, so a slow connection is the usual cause.
  if (facts.readError === "timeout") return fail("text", "readTimeout");
  if (facts.readError) return fail("text", "readFailed");
  const letters = facts.text.match(/\p{L}/gu)?.length ?? 0;
  return letters < MIN_LETTERS ? fail("text", "noText") : pass("text");
};

export function checkName(facts: DocumentFacts, input: ValidationInput): CheckResult {
  return nameScore(input.applicantName, facts.text) >= NAME_MIN ? pass("name") : fail("name", "nameMismatch");
}

export const checkAddress: Check = (facts) => {
  if (findPin(facts.text) === null) return fail("address", "noPin");
  if (!hasAddressKeyword(facts.text)) return fail("address", "noAddressKeyword");
  return pass("address");
};

export function checkDocType(facts: DocumentFacts, input: ValidationInput): CheckResult {
  return hasDocTypeKeyword(facts.text, input.docType)
    ? pass("docType")
    : fail("docType", "docTypeMismatch", { type: input.docType });
}

function isoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Start of the calendar day 3 months back, with the day clamped to the target month's length. */
function threeMonthsBefore(now: Date): Date {
  const first = new Date(now.getFullYear(), now.getMonth() - 3, 1);
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return new Date(first.getFullYear(), first.getMonth(), Math.min(now.getDate(), daysInMonth));
}

export function checkRecency(facts: DocumentFacts, input: ValidationInput): CheckResult {
  const required = POA_TYPES.find((t) => t.id === input.docType)?.recencyRequired ?? false;
  if (!required) return { id: "recency", status: "skipped", reasonKey: "notRequired" };
  const latest = latestDate(facts.text);
  if (!latest) return fail("recency", "noDate");
  const cutoff = threeMonthsBefore(input.now);
  return latest < cutoff ? fail("recency", "tooOld", { date: isoDate(latest) }) : pass("recency");
}

export const checkSignature: Check = (facts) => {
  if (facts.pdf?.hasSignatureField) return pass("signature");
  if ((facts.inkRatioLowerThird ?? 0) >= INK_MIN) return pass("signature");
  return fail("signature", "noSignature");
};
