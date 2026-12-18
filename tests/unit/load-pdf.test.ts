import { describe, expect, it, vi } from "vitest";

const getDocument = vi.fn();

vi.mock("pdfjs-dist", () => ({
  GlobalWorkerOptions: { workerSrc: "" },
  VerbosityLevel: { ERRORS: 0, WARNINGS: 1, INFOS: 5 },
  getDocument: (params: unknown) => {
    getDocument(params);
    return {
      promise: Promise.resolve({ numPages: 1 }),
      destroy: () => Promise.resolve(),
    };
  },
}));

describe("openPdf", () => {
  it("serves the pdf.js image decoders from the same origin and logs errors only", async () => {
    const { openPdf, PDF_WASM_URL } = await import("@/lib/validation/adapters/load-pdf");
    const opened = await openPdf(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]), new AbortController().signal);
    expect(opened.pages).toBe(1);
    expect(PDF_WASM_URL).toBe("/vendor/pdfjs/wasm/");
    expect(getDocument).toHaveBeenCalledWith(
      expect.objectContaining({ wasmUrl: "/vendor/pdfjs/wasm/", verbosity: 0, enableXfa: false }),
    );
    await opened.close();
  });
});
