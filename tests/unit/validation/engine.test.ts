import { describe, expect, it } from "vitest";
import { runChecks } from "@/lib/validation/engine";
import type { CheckId } from "@/lib/validation/types";
import { INPUT, imageFacts, pdfFacts } from "./helpers";

const ORDER: CheckId[] = ["format", "resolution", "text", "name", "address", "docType", "recency", "signature"];
const statuses = (r: { status: string }[]) => r.map((x) => x.status);

describe("runChecks", () => {
  it("returns 8 results in order, all passing for a good bill", () => {
    const r = runChecks(imageFacts({ text: imageFacts().text + " Signed" }), INPUT);
    expect(r.map((x) => x.id)).toEqual(ORDER);
    expect(statuses(r)).toEqual(Array(8).fill("pass"));
  });

  it("skips checks 2 to 8 after a format failure", () => {
    const r = runChecks(imageFacts({ name: "a.gif" }), INPUT);
    expect(r.map((x) => x.id)).toEqual(ORDER);
    expect(r[0]).toMatchObject({ status: "fail", reasonKey: "fileType" });
    expect(statuses(r.slice(1))).toEqual(Array(7).fill("skipped"));
    expect(r.slice(1).every((x) => x.reasonKey === "skippedFormat")).toBe(true);
  });

  it("skips checks 4 to 7 after a text failure, but still runs resolution and signature", () => {
    const r = runChecks(imageFacts({ text: "" }), INPUT);
    expect(r.map((x) => x.id)).toEqual(ORDER);
    expect(r[2]).toMatchObject({ status: "fail", reasonKey: "noText" });
    expect(statuses(r.slice(3, 7))).toEqual(Array(4).fill("skipped"));
    expect(r.slice(3, 7).every((x) => x.reasonKey === "skippedText")).toBe(true);
    expect(r[1]?.status).toBe("pass");
    expect(r[7]?.status).toBe("pass");
  });

  it("keeps running later checks after a resolution failure", () => {
    const r = runChecks(imageFacts({ pixels: { width: 500, height: 600 } }), INPUT);
    expect(r[1]).toMatchObject({ status: "fail", reasonKey: "lowDpi" });
    expect(r[3]?.status).toBe("pass");
  });

  it("reports a skipped recency for a passport as notRequired, not skippedText", () => {
    const r = runChecks(pdfFacts({ text: "Passport Republic of India ASHA VERMA 14 Lake View Road Hyderabad 500001" }), {
      ...INPUT,
      docType: "passport",
    });
    expect(r[6]).toMatchObject({ status: "skipped", reasonKey: "notRequired" });
  });

  it("is deterministic for the injected now", () => {
    const f = imageFacts();
    expect(runChecks(f, INPUT)).toEqual(runChecks(f, INPUT));
  });
});
