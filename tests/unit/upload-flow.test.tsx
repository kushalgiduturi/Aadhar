import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UploadFlow, type ExtractFn } from "@/components/upload/upload-flow";
import { flowReducer } from "@/components/upload/flow-state";
import { runChecks } from "@/lib/validation/engine";
import type { DocumentFacts } from "@/lib/validation/types";
import en from "@/messages/en.json";
import hi from "@/messages/hi.json";
import te from "@/messages/te.json";

const u = en.upload;
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function pngFile(name = "bill.png") {
  return new File([Uint8Array.from([...PNG, 0, 0, 0, 0, 0, 0, 0, 0])], name, { type: "image/png" });
}

/** Facts that fail resolution (low DPI), name and signature. */
function failingFacts(file: File): DocumentFacts {
  return {
    name: file.name,
    type: file.type,
    size: file.size,
    head: Uint8Array.from([...PNG, 0, 0, 0, 0, 0, 0, 0, 0]),
    kind: "png",
    pixels: { width: 620, height: 877 },
    blurScore: 2000,
    inkRatioLowerThird: 0,
    text: "Republic of India Passport Ravi Kumar 14 Lake View Road Gandhi Nagar Hyderabad 500001",
  };
}

const createObjectURL = vi.fn(() => "blob:preview");
const revokeObjectURL = vi.fn();

beforeEach(() => {
  createObjectURL.mockClear();
  revokeObjectURL.mockClear();
  URL.createObjectURL = createObjectURL;
  URL.revokeObjectURL = revokeObjectURL;
});

function renderFlow(extractFacts: ExtractFn = vi.fn()) {
  const user = userEvent.setup({ applyAccept: false });
  render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="Asia/Kolkata">
      <UploadFlow extractFacts={extractFacts} />
    </NextIntlClientProvider>,
  );
  return { user };
}

const fileInput = () => document.querySelector<HTMLInputElement>('input[type="file"]')!;
const currentStep = () => document.querySelector('[aria-current="step"]');

async function fillDetails(user: ReturnType<typeof userEvent.setup>, name = "Asha Verma") {
  await user.type(screen.getByLabelText(u.details.nameLabel), name);
  await user.selectOptions(screen.getByLabelText(u.details.typeLabel), "passport");
  await user.click(screen.getByRole("button", { name: u.details.next }));
}

describe("UploadFlow details step", () => {
  it.each(["", "   "])("blocks Next for the name %j with an associated error", async (name) => {
    const { user } = renderFlow();
    const input = screen.getByLabelText(u.details.nameLabel);
    if (name) await user.type(input, name);
    await user.selectOptions(screen.getByLabelText(u.details.typeLabel), "passport");
    await user.click(screen.getByRole("button", { name: u.details.next }));

    expect(screen.getByRole("heading", { name: u.details.heading })).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    const error = screen.getByText(u.details.nameError);
    expect(input.getAttribute("aria-describedby")?.split(" ")).toContain(error.id);
  });

  it("asks only for the name and the document type, never an identifier", () => {
    renderFlow();
    const fields = document.querySelectorAll("input, select, textarea");
    expect(fields).toHaveLength(2);
    expect(document.querySelector('input[type="number"], input[type="tel"], input[inputmode="numeric"]')).toBeNull();
    expect(document.body.textContent).not.toMatch(/aadhaar number|otp|phone|mobile/i);
    const options = within(screen.getByLabelText(u.details.typeLabel)).getAllByRole("option");
    // A placeholder plus the 7 proof-of-address types.
    expect(options).toHaveLength(8);
  });
});

describe("UploadFlow upload step", () => {
  it("rejects a .docx inline and stays on step 2", async () => {
    const { user } = renderFlow();
    await fillDetails(user);
    const docx = new File([Uint8Array.from([0x50, 0x4b, 0x03, 0x04])], "letter.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    await user.upload(fileInput(), docx);

    expect(await screen.findByText(u.reasons.fileType)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: u.dropzone.heading })).toBeInTheDocument();
    expect(currentStep()).toHaveTextContent(u.steps.upload);
    expect(screen.queryByRole("button", { name: u.file.validate })).toBeNull();
  });

  it("calls extractFacts once when Validate is double-clicked", async () => {
    const extract = vi.fn<ExtractFn>(() => new Promise(() => undefined));
    const { user } = renderFlow(extract);
    await fillDetails(user);
    await user.upload(fileInput(), pngFile());
    await user.dblClick(await screen.findByRole("button", { name: u.file.validate }));
    expect(extract).toHaveBeenCalledTimes(1);
  });

  it("announces stages through a polite live region that is never stuck busy", async () => {
    const extract = vi.fn<ExtractFn>(() => new Promise(() => undefined));
    const { user } = renderFlow(extract);
    await fillDetails(user);
    await user.upload(fileInput(), pngFile());
    await user.click(await screen.findByRole("button", { name: u.file.validate }));
    const heading = await screen.findByRole("heading", { name: u.progress.heading });
    expect(document.querySelector('[aria-live="polite"]')).not.toBeNull();
    // The progress view is unmounted when done, so aria-busy would never turn false.
    expect(heading.closest("[aria-busy]")).toBeNull();
  });

  it("mounts the live region empty, fills it with the stage, and keeps it out of the progress and result views", async () => {
    let release: (f: DocumentFacts) => void = () => undefined;
    const extract = vi.fn<ExtractFn>((file, { onStage }) => {
      onStage("text");
      return new Promise((resolve) => {
        release = resolve;
        void file;
      });
    });
    const { user } = renderFlow(extract);
    const region = document.querySelector('[role="status"][aria-live="polite"]')!;
    expect(region).not.toBeNull();
    expect(region).toBeEmptyDOMElement();
    await fillDetails(user);
    await user.upload(fileInput(), pngFile());
    await user.click(await screen.findByRole("button", { name: u.file.validate }));
    await screen.findByRole("heading", { name: u.progress.heading });
    expect(document.querySelector('[role="status"][aria-live="polite"]')).toBe(region);
    expect(region).toHaveTextContent(u.progress.stages.text);
    expect(document.querySelectorAll("[aria-live]")).toHaveLength(1);
    await act(async () => release(failingFacts(pngFile())));
    await screen.findByRole("region", { name: u.result.failHeading });
    expect(document.querySelectorAll("[aria-live]")).toHaveLength(1);
    expect(document.querySelector('[role="status"][aria-live="polite"]')).toBe(region);
  });

  it("runs once even when two clicks land before React re-renders", async () => {
    const extract = vi.fn<ExtractFn>(() => new Promise(() => undefined));
    const { user } = renderFlow(extract);
    await fillDetails(user);
    await user.upload(fileInput(), pngFile());
    const validate = await screen.findByRole("button", { name: u.file.validate });
    act(() => {
      validate.click();
      validate.click();
    });
    expect(extract).toHaveBeenCalledTimes(1);
  });
});

describe("UploadFlow results", () => {
  it("lists every failed check with its translated reason", async () => {
    const extract = vi.fn<ExtractFn>(async (file, { onStage }) => {
      onStage("format");
      onStage("legibility");
      return failingFacts(file);
    });
    const { user } = renderFlow(extract);
    await fillDetails(user);
    await user.upload(fileInput(), pngFile());
    await user.click(await screen.findByRole("button", { name: u.file.validate }));

    const banner = await screen.findByRole("region", { name: u.result.failHeading });
    const expected = runChecks(failingFacts(pngFile()), {
      applicantName: "Asha Verma",
      docType: "passport",
      now: new Date(),
    }).filter((r) => r.status === "fail");
    expect(expected.map((r) => r.id)).toEqual(expect.arrayContaining(["resolution", "name", "signature"]));
    const items = within(banner).getAllByRole("listitem");
    expect(items).toHaveLength(expected.length);
    expect(banner).toHaveTextContent(u.reasons.nameMismatch);
    expect(banner).toHaveTextContent(u.reasons.noSignature);
    expect(banner).toHaveTextContent("Image resolution below 300 DPI (illegible)");
    expect(banner).toHaveTextContent(u.checks.signature);
    expect(banner).toHaveTextContent(u.result.simulated);
    expect(screen.getByRole("heading", { name: u.result.failHeading })).toHaveFocus();
    expect(currentStep()).toHaveTextContent(u.steps.result);
  });

  it("Re-upload returns to step 2, clears the file and the input, and focuses the heading", async () => {
    const extract = vi.fn<ExtractFn>(async (file) => failingFacts(file));
    const { user } = renderFlow(extract);
    await fillDetails(user);
    await user.upload(fileInput(), pngFile("my-bill.png"));
    expect(await screen.findByText("my-bill.png")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: u.file.validate }));
    await user.click(await screen.findByRole("button", { name: u.result.reupload }));

    const heading = screen.getByRole("heading", { name: u.dropzone.heading });
    expect(heading).toHaveFocus();
    expect(currentStep()).toHaveTextContent(u.steps.upload);
    expect(screen.queryByText("my-bill.png")).toBeNull();
    expect(fileInput().value).toBe("");
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:preview");
    expect(screen.getByRole("button", { name: u.dropzone.browse })).toBeInTheDocument();
  });
});

describe("Stepper", () => {
  it("marks the active step with aria-current", async () => {
    const { user } = renderFlow();
    const list = screen.getByRole("list", { name: u.stepsLabel });
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    expect(currentStep()).toHaveTextContent(u.steps.details);
    expect(document.querySelectorAll('[aria-current="step"]')).toHaveLength(1);
    await fillDetails(user);
    expect(currentStep()).toHaveTextContent(u.steps.upload);
  });
});

describe("flowReducer", () => {
  it("ignores validate unless a file is chosen on step 2", () => {
    expect(flowReducer({ step: "details" }, { type: "validate" })).toEqual({ step: "details" });
    expect(flowReducer({ step: "upload" }, { type: "validate" })).toEqual({ step: "upload" });
    const file = pngFile();
    expect(flowReducer({ step: "upload", file }, { type: "validate" })).toEqual({
      step: "validating",
      file,
      stage: "format",
    });
  });

  it("keeps step 2 with an error when the gate rejects the file", () => {
    const file = pngFile();
    expect(
      flowReducer({ step: "upload" }, { type: "chooseFile", file, gate: { ok: false, reasonKey: "fileSize" } }),
    ).toEqual({ step: "upload", error: "fileSize" });
  });

  it("ignores stage and done outside validation", () => {
    expect(flowReducer({ step: "upload" }, { type: "stage", stage: "text" })).toEqual({ step: "upload" });
    expect(flowReducer({ step: "upload" }, { type: "done", results: [] })).toEqual({ step: "upload" });
  });
});

describe("upload messages", () => {
  const reasonKeys = [
    "ok", "fileType", "fileSize", "fileMismatch", "fileEmpty", "pdfEncrypted", "pdfTooManyPages",
    "lowDpi", "blurry", "readFailed", "readTimeout", "noText", "nameMismatch", "noPin", "noAddressKeyword",
    "docTypeMismatch", "noDate", "tooOld", "notRequired", "noSignature", "skippedFormat", "skippedText",
  ];
  it.each([["en", en], ["hi", hi], ["te", te]] as const)("%s translates every reasonKey, check and stage", (_, m) => {
    expect(Object.keys(m.upload.reasons).sort()).toEqual([...reasonKeys].sort());
    expect(Object.keys(m.upload.checks)).toHaveLength(8);
    expect(Object.keys(m.upload.progress.stages)).toEqual(["format", "legibility", "text", "name", "signature"]);
  });

  it("uses the spec's exact English reasons", () => {
    expect(en.upload.reasons.nameMismatch).toBe("Document name does not match citizen record");
    expect(en.upload.reasons.lowDpi).toContain("Image resolution below 300 DPI (illegible)");
    expect(en.upload.reasons.readTimeout).toMatch(/connection/i);
  });

  it.each([["en", en], ["hi", hi], ["te", te]] as const)(
    "%s lowDpi states the 150 DPI minimum next to the measured dpi",
    (_, m) => {
      expect(m.upload.reasons.lowDpi).toContain("150 DPI");
      expect(m.upload.reasons.lowDpi).toContain("{dpi} DPI");
      expect(m.upload.reasons.lowDpi.indexOf("150 DPI")).toBeGreaterThan(m.upload.reasons.lowDpi.indexOf("300 DPI"));
    },
  );

  it.each([["en", en], ["hi", hi], ["te", te]] as const)(
    "%s name hint asks for the name as printed on the document, not the Aadhaar card",
    (_, m) => {
      expect(m.upload.details.nameHint).not.toMatch(/Aadhaar|आधार|ఆధార్/);
      expect(m.upload.details.nameHint).toMatch(/English|अंग्रेज़ी|ఇంగ్లీష్/);
    },
  );

  it("uses grammatical Hindi for the dropzone privacy line", () => {
    expect(hi.upload.dropzone.privacy).toContain("इसे कभी अपलोड नहीं किया जाता, न सहेजा जाता है, न कहीं भेजा जाता है।");
    expect(en.upload.checks.signature).toBe("Signature (heuristic)");
    expect(en.upload.result.simulated).toBe("Simulated validation, not an official UIDAI verification.");
  });
});
