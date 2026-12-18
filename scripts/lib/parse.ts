import type { StateSlug } from "../../lib/data/schemes-schema";

/** Reads "We found 234 schemes ..." or "Total 5,272 schemes available" from a myScheme results page. */
export function parseFoundCount(text: string): number | null {
  const m = text.match(/(?:We found|Total)\s+([\d,]+)\s+schemes/i);
  return m ? Number(m[1]!.replace(/,/g, "")) : null;
}

export function normalizeTitle(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** State names as used in https://www.myscheme.gov.in/search/state/<name>. */
export const MYSCHEME_STATE_NAMES: Record<StateSlug, string> = {
  "tamil-nadu": "Tamil Nadu",
  kerala: "Kerala",
  karnataka: "Karnataka",
  "andhra-pradesh": "Andhra Pradesh",
  telangana: "Telangana",
  puducherry: "Puducherry",
  lakshadweep: "Lakshadweep",
};
