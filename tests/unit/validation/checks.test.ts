import { describe, expect, it } from "vitest";
import { MAX_BYTES } from "@/lib/validation/file-gate";
import {
  checkAddress,
  checkDocType,
  checkFormat,
  checkName,
  checkRecency,
  checkResolution,
  checkSignature,
  checkText,
} from "@/lib/validation/checks";
import { BLUR_MIN, INK_MIN } from "@/lib/validation/thresholds";
import { BILL_TEXT, INPUT, imageFacts, pdfFacts } from "./helpers";

describe("checkFormat", () => {
  it("passes a good image and a good pdf", () => {
    expect(checkFormat(imageFacts(), INPUT)).toMatchObject({ id: "format", status: "pass", reasonKey: "ok" });
    expect(checkFormat(pdfFacts(), INPUT).status).toBe("pass");
  });
  it("passes through each file gate failure", () => {
    expect(checkFormat(imageFacts({ name: "a.gif" }), INPUT)).toMatchObject({ status: "fail", reasonKey: "fileType" });
    expect(checkFormat(imageFacts({ size: MAX_BYTES + 1 }), INPUT).reasonKey).toBe("fileSize");
    expect(checkFormat(imageFacts({ head: new Uint8Array(8) }), INPUT).reasonKey).toBe("fileMismatch");
    expect(checkFormat(imageFacts({ size: 0 }), INPUT).reasonKey).toBe("fileEmpty");
  });
  it("fails an encrypted pdf", () => {
    const f = pdfFacts({ pdf: { encrypted: true, pages: 1, hasTextLayer: false, hasSignatureField: false } });
    expect(checkFormat(f, INPUT)).toMatchObject({ status: "fail", reasonKey: "pdfEncrypted" });
  });
  it("fails a pdf with 6 pages and passes 5", () => {
    const six = pdfFacts({ pdf: { encrypted: false, pages: 6, hasTextLayer: true, hasSignatureField: false } });
    expect(checkFormat(six, INPUT)).toMatchObject({ status: "fail", reasonKey: "pdfTooManyPages", params: { max: 5 } });
    const five = pdfFacts({ pdf: { encrypted: false, pages: 5, hasTextLayer: true, hasSignatureField: false } });
    expect(checkFormat(five, INPUT).status).toBe("pass");
  });
});

describe("checkResolution", () => {
  it("fails a small image with lowDpi and the rounded-down dpi", () => {
    const r = checkResolution(imageFacts({ pixels: { width: 1000, height: 1400 } }), INPUT);
    expect(r).toMatchObject({ status: "fail", reasonKey: "lowDpi", params: { dpi: 119 } });
  });
  it("passes exactly A4 at 150 dpi in both orientations", () => {
    expect(checkResolution(imageFacts({ pixels: { width: 1240, height: 1754 } }), INPUT).status).toBe("pass");
    expect(checkResolution(imageFacts({ pixels: { width: 1754, height: 1240 } }), INPUT).status).toBe("pass");
  });
  it("fails when only one edge is short", () => {
    expect(checkResolution(imageFacts({ pixels: { width: 1239, height: 1754 } }), INPUT).reasonKey).toBe("lowDpi");
  });
  it("fails a blurry image", () => {
    const r = checkResolution(imageFacts({ blurScore: BLUR_MIN - 1 }), INPUT);
    expect(r).toMatchObject({ status: "fail", reasonKey: "blurry" });
  });
  it("passes at exactly the blur threshold", () => {
    expect(checkResolution(imageFacts({ blurScore: BLUR_MIN }), INPUT).status).toBe("pass");
  });
  it("passes a pdf with a text layer without pixels", () => {
    expect(checkResolution(pdfFacts(), INPUT)).toMatchObject({ status: "pass", reasonKey: "ok" });
  });
  it("checks a scanned pdf like an image", () => {
    const scanned = pdfFacts({
      pdf: { encrypted: false, pages: 1, hasTextLayer: false, hasSignatureField: false },
      pixels: { width: 800, height: 1000 },
      blurScore: 500,
    });
    expect(checkResolution(scanned, INPUT).reasonKey).toBe("lowDpi");
  });
  describe("rasterised scanned pdf, about 1% edge tolerance", () => {
    const rasterised = (width: number, height: number) =>
      pdfFacts({
        pdf: { encrypted: false, pages: 1, hasTextLayer: false, hasSignatureField: false },
        pixels: { width, height },
        blurScore: 500,
      });
    it("passes a 594 by 842 pt page rendered at 150 dpi (1238 by 1754 px)", () => {
      expect(checkResolution(rasterised(1238, 1754), INPUT)).toMatchObject({ status: "pass", reasonKey: "ok" });
    });
    it("passes a render one pixel short on both edges (1239 by 1753 px)", () => {
      expect(checkResolution(rasterised(1239, 1753), INPUT).status).toBe("pass");
      expect(checkResolution(rasterised(1753, 1239), INPUT).status).toBe("pass");
    });
    it("still fails a genuinely low-resolution render with the honest dpi", () => {
      expect(checkResolution(rasterised(1000, 1414), INPUT)).toMatchObject({
        status: "fail",
        reasonKey: "lowDpi",
        params: { dpi: 120 },
      });
    });
    it("does not extend the tolerance to uploaded images", () => {
      expect(checkResolution(imageFacts({ pixels: { width: 1238, height: 1754 } }), INPUT)).toMatchObject({
        status: "fail",
        reasonKey: "lowDpi",
        params: { dpi: 149 },
      });
    });
  });
  it("fails with readFailed when no pixels are available", () => {
    expect(checkResolution(imageFacts({ pixels: undefined }), INPUT)).toMatchObject({
      status: "fail",
      reasonKey: "readFailed",
    });
  });
});

describe("checkText", () => {
  it("passes enough letters", () => {
    expect(checkText(imageFacts(), INPUT)).toMatchObject({ id: "text", status: "pass", reasonKey: "ok" });
  });
  it("fails fewer than 20 letters with noText", () => {
    expect(checkText(imageFacts({ text: "abc 123 456 789 0000" }), INPUT)).toMatchObject({
      status: "fail",
      reasonKey: "noText",
    });
  });
  it("counts exactly 20 letters as enough", () => {
    expect(checkText(imageFacts({ text: "a".repeat(20) }), INPUT).status).toBe("pass");
    expect(checkText(imageFacts({ text: "a".repeat(19) }), INPUT).status).toBe("fail");
  });
  it("fails with readFailed when the adapter reported a read error", () => {
    for (const readError of ["pdf", "ocr"] as const) {
      expect(checkText(imageFacts({ readError }), INPUT)).toMatchObject({ status: "fail", reasonKey: "readFailed" });
    }
  });
  it("fails with readTimeout when the read ran out of time", () => {
    expect(checkText(imageFacts({ readError: "timeout" }), INPUT)).toMatchObject({
      status: "fail",
      reasonKey: "readTimeout",
    });
  });
});

describe("checkName", () => {
  it("passes a matching name", () => {
    expect(checkName(imageFacts(), INPUT)).toMatchObject({ id: "name", status: "pass", reasonKey: "ok" });
  });
  it("fails a different name with nameMismatch", () => {
    expect(checkName(imageFacts({ text: BILL_TEXT.replace(/asha verma/i, "Ravi Kumar") }), INPUT)).toMatchObject({
      status: "fail",
      reasonKey: "nameMismatch",
    });
  });
});

describe("checkAddress", () => {
  it("passes with a PIN and a keyword", () => {
    expect(checkAddress(imageFacts(), INPUT)).toMatchObject({ id: "address", status: "pass", reasonKey: "ok" });
  });
  it("fails without a PIN", () => {
    expect(checkAddress(imageFacts({ text: "14 Lake View Road Hyderabad" }), INPUT).reasonKey).toBe("noPin");
  });
  it("fails without an address keyword", () => {
    const r = checkAddress(imageFacts({ text: "Asha Verma Hyderabad 500001" }), INPUT);
    expect(r).toMatchObject({ status: "fail", reasonKey: "noAddressKeyword" });
  });
});

describe("checkDocType", () => {
  it("passes when keywords are present", () => {
    expect(checkDocType(imageFacts(), INPUT)).toMatchObject({ id: "docType", status: "pass", reasonKey: "ok" });
  });
  it("fails with docTypeMismatch and the type", () => {
    const r = checkDocType(imageFacts(), { ...INPUT, docType: "passport" });
    expect(r).toMatchObject({ status: "fail", reasonKey: "docTypeMismatch", params: { type: "passport" } });
  });
});

describe("checkRecency", () => {
  it("passes a bill dated 2 months before now", () => {
    const r = checkRecency(imageFacts({ text: "Bill date 18/10/2026" }), INPUT);
    expect(r).toMatchObject({ id: "recency", status: "pass", reasonKey: "ok" });
  });
  it("passes exactly 3 months before now", () => {
    expect(checkRecency(imageFacts({ text: "18/09/2026" }), INPUT).status).toBe("pass");
  });
  it("fails a bill dated 4 months before now with tooOld and the date", () => {
    const r = checkRecency(imageFacts({ text: "Bill date 18/08/2026" }), INPUT);
    expect(r).toMatchObject({ status: "fail", reasonKey: "tooOld", params: { date: "2026-08-18" } });
  });
  it("uses the latest date when several are present", () => {
    expect(checkRecency(imageFacts({ text: "01/01/2025 and 10/12/2026" }), INPUT).status).toBe("pass");
  });
  it("fails with noDate when no date is found", () => {
    expect(checkRecency(imageFacts({ text: "no dates at all" }), INPUT)).toMatchObject({
      status: "fail",
      reasonKey: "noDate",
    });
  });
  it("applies to bank statements too", () => {
    const r = checkRecency(imageFacts({ text: "Statement 01/01/2025" }), { ...INPUT, docType: "bank-statement" });
    expect(r.reasonKey).toBe("tooOld");
  });
  it("passes a date exactly 3 months back when now has a time of day", () => {
    const now = new Date(2026, 11, 18, 15, 30);
    expect(checkRecency(imageFacts({ text: "18/09/2026" }), { ...INPUT, now }).status).toBe("pass");
  });
  it("clamps the cutoff at month end: 31 May goes back to 28 Feb", () => {
    const now = new Date(2026, 4, 31, 10, 0);
    expect(checkRecency(imageFacts({ text: "01/03/2026" }), { ...INPUT, now }).status).toBe("pass");
    expect(checkRecency(imageFacts({ text: "28/02/2026" }), { ...INPUT, now }).status).toBe("pass");
    expect(checkRecency(imageFacts({ text: "27/02/2026" }), { ...INPUT, now }).reasonKey).toBe("tooOld");
  });
  it("clamps the cutoff at month end: 31 Dec goes back to 30 Sep", () => {
    const now = new Date(2026, 11, 31, 9, 0);
    expect(checkRecency(imageFacts({ text: "30/09/2026" }), { ...INPUT, now }).status).toBe("pass");
    expect(checkRecency(imageFacts({ text: "29/09/2026" }), { ...INPUT, now }).reasonKey).toBe("tooOld");
  });
  it("is skipped for a passport with notRequired", () => {
    const r = checkRecency(imageFacts({ text: "01/01/2000" }), { ...INPUT, docType: "passport" });
    expect(r).toMatchObject({ status: "skipped", reasonKey: "notRequired" });
  });
});

describe("checkSignature", () => {
  it("passes a pdf signature field", () => {
    const f = pdfFacts({ pdf: { encrypted: false, pages: 1, hasTextLayer: true, hasSignatureField: true } });
    expect(checkSignature(f, INPUT)).toMatchObject({ id: "signature", status: "pass", reasonKey: "ok" });
  });
  it("passes enough ink", () => {
    expect(checkSignature(imageFacts({ inkRatioLowerThird: INK_MIN }), INPUT).status).toBe("pass");
  });
  it("fails with noSignature when neither is present", () => {
    expect(checkSignature(imageFacts({ inkRatioLowerThird: INK_MIN / 2 }), INPUT)).toMatchObject({
      status: "fail",
      reasonKey: "noSignature",
    });
    expect(checkSignature(imageFacts({ inkRatioLowerThird: undefined }), INPUT).reasonKey).toBe("noSignature");
  });
});
