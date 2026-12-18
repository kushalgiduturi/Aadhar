import type { PoaId } from "@/data/poa";
import type { FileKind } from "./file-gate";

export type CheckId =
  | "format"
  | "resolution"
  | "text"
  | "name"
  | "address"
  | "docType"
  | "recency"
  | "signature";

export type CheckResult = {
  id: CheckId;
  status: "pass" | "fail" | "skipped";
  reasonKey: string;
  params?: Record<string, string | number>;
};

/** Everything the pure checks need to know about the chosen file. Produced by the browser adapters. */
export type DocumentFacts = {
  name: string;
  type: string;
  size: number;
  head: Uint8Array;
  kind: FileKind | null;
  pdf?: { encrypted: boolean; pages: number; hasTextLayer: boolean; hasSignatureField: boolean };
  /** Original image size, or the rasterised page 1 of a scanned PDF. */
  pixels?: { width: number; height: number };
  blurScore?: number;
  inkRatioLowerThird?: number;
  text: string;
  readError?: "pdf" | "ocr" | "timeout";
};

export type ValidationInput = { applicantName: string; docType: PoaId; now: Date };
