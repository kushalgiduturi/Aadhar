import {
  checkAddress,
  checkDocType,
  checkFormat,
  checkName,
  checkRecency,
  checkResolution,
  checkSignature,
  checkText,
} from "./checks";
import type { CheckId, CheckResult, DocumentFacts, ValidationInput } from "./types";

const skipped = (id: CheckId, reasonKey: "skippedFormat" | "skippedText"): CheckResult => ({
  id,
  status: "skipped",
  reasonKey,
});

/** Always returns the 8 results in order. A format failure skips 2-8, a text failure skips 4-7. */
export function runChecks(facts: DocumentFacts, input: ValidationInput): CheckResult[] {
  const format = checkFormat(facts, input);
  if (format.status === "fail") {
    return [
      format,
      skipped("resolution", "skippedFormat"),
      skipped("text", "skippedFormat"),
      skipped("name", "skippedFormat"),
      skipped("address", "skippedFormat"),
      skipped("docType", "skippedFormat"),
      skipped("recency", "skippedFormat"),
      skipped("signature", "skippedFormat"),
    ];
  }
  const resolution = checkResolution(facts, input);
  const text = checkText(facts, input);
  const signature = checkSignature(facts, input);
  if (text.status === "fail") {
    return [
      format,
      resolution,
      text,
      skipped("name", "skippedText"),
      skipped("address", "skippedText"),
      skipped("docType", "skippedText"),
      skipped("recency", "skippedText"),
      signature,
    ];
  }
  return [
    format,
    resolution,
    text,
    checkName(facts, input),
    checkAddress(facts, input),
    checkDocType(facts, input),
    checkRecency(facts, input),
    signature,
  ];
}
