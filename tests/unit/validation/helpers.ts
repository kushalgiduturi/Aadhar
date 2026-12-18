import type { DocumentFacts, ValidationInput } from "@/lib/validation/types";

export const PNG_HEAD = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
export const PDF_HEAD = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);

export const NOW = new Date(2026, 11, 18);

export const INPUT: ValidationInput = { applicantName: "Asha Verma", docType: "utility-bill", now: NOW };

export const BILL_TEXT =
  "Electricity Bill consumer no 123456. Bill to: ASHA VERMA, 14 Lake View Road, Gandhi Nagar, Hyderabad 500 001. Bill date 01/11/2026";

/** A passing scanned image of a utility bill. */
export function imageFacts(over: Partial<DocumentFacts> = {}): DocumentFacts {
  return {
    name: "bill.png",
    type: "image/png",
    size: 200_000,
    head: PNG_HEAD,
    kind: "png",
    pixels: { width: 1240, height: 1754 },
    blurScore: 500,
    inkRatioLowerThird: 0.05,
    text: BILL_TEXT,
    ...over,
  };
}

/** A passing text-layer PDF. */
export function pdfFacts(over: Partial<DocumentFacts> = {}): DocumentFacts {
  return {
    name: "bill.pdf",
    type: "application/pdf",
    size: 100_000,
    head: PDF_HEAD,
    kind: "pdf",
    pdf: { encrypted: false, pages: 1, hasTextLayer: true, hasSignatureField: true },
    text: BILL_TEXT,
    ...over,
  };
}
