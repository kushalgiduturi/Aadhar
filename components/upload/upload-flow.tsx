"use client";

import { ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useReducer, useRef, useState, useSyncExternalStore } from "react";
import type { ExtractOptions } from "@/lib/validation/adapters/extract-facts";
import { runChecks } from "@/lib/validation/engine";
import { checkFile, readHead } from "@/lib/validation/file-gate";
import type { DocumentFacts } from "@/lib/validation/types";
import { type Details, DetailsStep } from "./details-step";
import { Dropzone } from "./dropzone";
import { FilePreview } from "./file-preview";
import { flowReducer, initialFlow, type FlowState } from "./flow-state";
import { ProgressStages } from "./progress-stages";
import { ResultView } from "./result-view";
import { Stepper } from "./stepper";

export type ExtractFn = (file: File, opts: Pick<ExtractOptions, "signal" | "onStage">) => Promise<DocumentFacts>;

/** The real reader, loaded on first use so pdf.js and tesseract.js stay out of the page bundle. */
const loadAndExtract: ExtractFn = async (file, opts) => {
  const { extractFacts } = await import("@/lib/validation/adapters/extract-facts");
  return extractFacts(file, opts);
};

const STEP_INDEX: Record<FlowState["step"], number> = { details: 0, upload: 1, validating: 2, result: 2 };

const noopSubscribe = () => () => undefined;

const isAbort = (err: unknown) => err instanceof DOMException && err.name === "AbortError";

/** Client state machine for the three steps: Details, Upload, Result. Nothing leaves the browser. */
export function UploadFlow({ extractFacts = loadAndExtract }: { extractFacts?: ExtractFn }) {
  const t = useTranslations("upload");
  const [state, dispatch] = useReducer(flowReducer, initialFlow);
  const [details, setDetails] = useState<Details>({ name: "", docType: "" });
  // True only after hydration: e2e tests wait for data-ready before interacting.
  const ready = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const heading = useRef<HTMLHeadingElement>(null);
  const input = useRef<HTMLInputElement>(null);
  // Synchronous guard: a double click fires twice before React re-renders.
  const running = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const shownStep = useRef(state.step);

  // Leaving the page stops any read in progress and terminates its workers.
  useEffect(() => () => controller.current?.abort(), []);

  // Each new step moves focus to its heading (not on first load, so the page keeps its normal start).
  useEffect(() => {
    if (shownStep.current === state.step) return;
    shownStep.current = state.step;
    heading.current?.focus();
  }, [state.step]);

  const clearInput = () => {
    if (input.current) input.current.value = "";
  };

  async function chooseFile(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    const gate = checkFile({ name: file.name, type: file.type, size: file.size, head: await readHead(file) });
    dispatch({ type: "chooseFile", file, gate });
    // A rejection keeps focus on Browse (the error is announced); an accepted file replaces the
    // dropzone, so focus returns to the step heading instead of being lost.
    if (gate.ok) heading.current?.focus();
    else clearInput();
  }

  function removeFile() {
    clearInput();
    dispatch({ type: "removeFile" });
    heading.current?.focus();
  }

  function reupload() {
    clearInput();
    dispatch({ type: "reupload" });
  }

  async function validate() {
    if (running.current || state.step !== "upload" || !state.file || details.docType === "") return;
    running.current = true;
    const file = state.file;
    const docType = details.docType;
    const abort = new AbortController();
    controller.current = abort;
    dispatch({ type: "validate" });
    try {
      let facts: DocumentFacts;
      try {
        facts = await extractFacts(file, { signal: abort.signal, onStage: (stage) => dispatch({ type: "stage", stage }) });
      } catch (err) {
        if (isAbort(err)) return;
        // Never an endless spinner: anything unexpected is reported as an unreadable document.
        const head = await readHead(file);
        const gate = checkFile({ name: file.name, type: file.type, size: file.size, head });
        facts = { name: file.name, type: file.type, size: file.size, head, kind: gate.ok ? gate.kind : null, text: "", readError: "ocr" };
      }
      dispatch({ type: "done", results: runChecks(facts, { applicantName: details.name, docType, now: new Date() }) });
    } finally {
      running.current = false;
    }
  }

  const steps = [t("steps.details"), t("steps.upload"), t("steps.result")];
  const fileError = state.step === "upload" && state.error ? t(`reasons.${state.error}`) : undefined;

  // Mounted empty on first render and filled later, so assistive tech announces the change.
  // The result is announced by moving focus to its heading, so the region stays empty then.
  const announcement = state.step === "validating" ? t(`progress.stages.${state.stage}`) : "";

  return (
    <div className="flex flex-col gap-6" data-ready={ready ? "true" : undefined}>
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <Stepper label={t("stepsLabel")} steps={steps} current={STEP_INDEX[state.step]} doneLabel={t("stepStatus.done")} />

      <div className="rounded-card border border-line bg-surface p-5 shadow-card md:p-8">
        {state.step === "details" && (
          <DetailsStep value={details} onChange={setDetails} onSubmit={() => dispatch({ type: "submitDetails" })} headingRef={heading} />
        )}

        {state.step === "upload" && (
          <div className="flex flex-col gap-5">
            <h2 ref={heading} tabIndex={-1} className="text-2xl font-bold text-brand-900">
              {t("dropzone.heading")}
            </h2>
            <p className="flex items-start gap-2 text-sm text-ink-muted">
              <ShieldCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
              {t("dropzone.privacy")}
            </p>
            {state.file ? (
              <>
                <FilePreview file={state.file} />
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={validate}
                    className="rounded-control bg-brand-700 px-5 py-2.5 font-semibold text-white hover:bg-brand-900"
                  >
                    {t("file.validate")}
                  </button>
                  <button
                    type="button"
                    onClick={removeFile}
                    className="rounded-control border-2 border-brand-700 bg-surface px-5 py-2 font-semibold text-brand-700 hover:bg-brand-50"
                  >
                    {t("file.remove")}
                  </button>
                </div>
              </>
            ) : (
              <Dropzone onFiles={chooseFile} inputRef={input} error={fileError} />
            )}
            <div>
              <button
                type="button"
                onClick={() => dispatch({ type: "editDetails" })}
                className="text-sm font-semibold text-brand-700 underline underline-offset-2 hover:text-brand-900"
              >
                {t("dropzone.back")}
              </button>
            </div>
          </div>
        )}

        {state.step === "validating" && <ProgressStages stage={state.stage} headingRef={heading} />}

        {state.step === "result" && <ResultView results={state.results} onReupload={reupload} headingRef={heading} />}
      </div>
    </div>
  );
}
