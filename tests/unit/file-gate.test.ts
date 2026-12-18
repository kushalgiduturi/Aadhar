import { describe, expect, it } from "vitest";
import { MAX_BYTES, checkFile, readHead } from "@/lib/validation/file-gate";

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG = [0xff, 0xd8, 0xff, 0xe0];
const PDF = [0x25, 0x50, 0x44, 0x46, 0x2d, 0x31];
const ZIP = [0x50, 0x4b, 0x03, 0x04];
const EXE = [0x4d, 0x5a, 0x90, 0x00];

const head = (bytes: number[]) => Uint8Array.from(bytes);

describe("checkFile", () => {
  it("accepts a PNG", () => {
    expect(
      checkFile({ name: "a.png", type: "image/png", size: 1000, head: head(PNG) }),
    ).toEqual({ ok: true, kind: "png" });
  });

  it("accepts a JPEG with an upper-case extension", () => {
    expect(
      checkFile({ name: "a.JPG", type: "image/jpeg", size: 1000, head: head(JPEG) }),
    ).toEqual({ ok: true, kind: "jpeg" });
  });

  it("accepts .jpeg", () => {
    expect(
      checkFile({ name: "a.jpeg", type: "image/jpeg", size: 1000, head: head(JPEG) }),
    ).toEqual({ ok: true, kind: "jpeg" });
  });

  it.each(["image/jpg", "image/pjpeg", "IMAGE/PJPEG"])("accepts a JPEG reported with the MIME alias %s", (type) => {
    expect(checkFile({ name: "a.jpg", type, size: 1000, head: head(JPEG) })).toEqual({ ok: true, kind: "jpeg" });
  });

  it("still rejects PNG bytes sent as .jpg with a JPEG MIME alias", () => {
    for (const type of ["image/jpg", "image/pjpeg"]) {
      expect(checkFile({ name: "a.jpg", type, size: 1000, head: head(PNG) })).toEqual({
        ok: false,
        reasonKey: "fileMismatch",
      });
    }
  });

  it("does not accept a JPEG alias for a .png", () => {
    expect(checkFile({ name: "a.png", type: "image/jpg", size: 1000, head: head(PNG) })).toEqual({
      ok: false,
      reasonKey: "fileMismatch",
    });
  });

  it("accepts a PDF", () => {
    expect(
      checkFile({ name: "a.pdf", type: "application/pdf", size: 1000, head: head(PDF) }),
    ).toEqual({ ok: true, kind: "pdf" });
  });

  it("accepts exactly MAX_BYTES", () => {
    expect(
      checkFile({ name: "a.pdf", type: "application/pdf", size: MAX_BYTES, head: head(PDF) }),
    ).toEqual({ ok: true, kind: "pdf" });
  });

  it("accepts a PDF with an empty MIME type", () => {
    expect(
      checkFile({ name: "a.pdf", type: "", size: 1000, head: head(PDF) }),
    ).toEqual({ ok: true, kind: "pdf" });
  });

  it("rejects a .docx as fileType", () => {
    expect(
      checkFile({
        name: "a.docx",
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        size: 1000,
        head: head(ZIP),
      }),
    ).toEqual({ ok: false, reasonKey: "fileType" });
  });

  it("rejects an exe renamed to png as fileMismatch", () => {
    expect(
      checkFile({ name: "a.png", type: "image/png", size: 1000, head: head(EXE) }),
    ).toEqual({ ok: false, reasonKey: "fileMismatch" });
  });

  it("rejects PDF bytes under a png extension as fileMismatch", () => {
    expect(
      checkFile({ name: "a.png", type: "image/png", size: 1000, head: head(PDF) }),
    ).toEqual({ ok: false, reasonKey: "fileMismatch" });
  });

  it("rejects a MIME type that disagrees with the extension", () => {
    expect(
      checkFile({ name: "a.png", type: "application/pdf", size: 1000, head: head(PNG) }),
    ).toEqual({ ok: false, reasonKey: "fileMismatch" });
  });

  it("rejects MAX_BYTES + 1 as fileSize", () => {
    expect(
      checkFile({ name: "a.pdf", type: "application/pdf", size: MAX_BYTES + 1, head: head(PDF) }),
    ).toEqual({ ok: false, reasonKey: "fileSize" });
  });

  it("rejects 6 MB as fileSize", () => {
    expect(
      checkFile({ name: "a.png", type: "image/png", size: 6 * 1024 * 1024, head: head(PNG) }),
    ).toEqual({ ok: false, reasonKey: "fileSize" });
  });

  it("rejects size 0 as fileEmpty", () => {
    expect(
      checkFile({ name: "a.png", type: "image/png", size: 0, head: head([]) }),
    ).toEqual({ ok: false, reasonKey: "fileEmpty" });
  });

  it("rejects a name with no extension as fileType", () => {
    expect(
      checkFile({ name: "scan", type: "image/png", size: 1000, head: head(PNG) }),
    ).toEqual({ ok: false, reasonKey: "fileType" });
  });
});

describe("readHead", () => {
  it("reads the first 16 bytes", async () => {
    const bytes = Uint8Array.from({ length: 40 }, (_, i) => i);
    const out = await readHead(new Blob([bytes]));
    expect(out.length).toBe(16);
    expect(Array.from(out)).toEqual(Array.from(bytes.slice(0, 16)));
  });
});
