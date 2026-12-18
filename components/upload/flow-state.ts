import type { Stage } from "@/lib/validation/adapters/extract-facts";
import type { FileGateResult } from "@/lib/validation/file-gate";
import type { CheckResult } from "@/lib/validation/types";

export type FileError = Extract<FileGateResult, { ok: false }>["reasonKey"];

/** The upload flow's state machine. The typed name and document type live beside it in component state. */
export type FlowState =
  | { step: "details" }
  | { step: "upload"; file?: File; error?: FileError }
  | { step: "validating"; file: File; stage: Stage }
  | { step: "result"; file: File; results: CheckResult[] };

export type FlowAction =
  | { type: "submitDetails" }
  | { type: "editDetails" }
  | { type: "chooseFile"; file: File; gate: FileGateResult }
  | { type: "removeFile" }
  | { type: "validate" }
  | { type: "stage"; stage: Stage }
  | { type: "done"; results: CheckResult[] }
  | { type: "reupload" };

export const initialFlow: FlowState = { step: "details" };

export function flowReducer(state: FlowState, action: FlowAction): FlowState {
  switch (action.type) {
    case "submitDetails":
      return state.step === "details" ? { step: "upload" } : state;
    case "editDetails":
      return state.step === "upload" ? { step: "details" } : state;
    case "chooseFile":
      if (state.step !== "upload") return state;
      return action.gate.ok ? { step: "upload", file: action.file } : { step: "upload", error: action.gate.reasonKey };
    case "removeFile":
      return state.step === "upload" ? { step: "upload" } : state;
    case "validate":
      return state.step === "upload" && state.file ? { step: "validating", file: state.file, stage: "format" } : state;
    case "stage":
      return state.step === "validating" ? { ...state, stage: action.stage } : state;
    case "done":
      return state.step === "validating" ? { step: "result", file: state.file, results: action.results } : state;
    case "reupload":
      return state.step === "result" ? { step: "upload" } : state;
  }
}
