import { containsPhrase, normalizeText } from "./normalize";

export const ADDRESS_KEYWORDS: string[] = [
  "road", "rd", "street", "st", "nagar", "colony", "district", "dist", "mandal", "village",
  "taluk", "sector", "lane", "apartment", "house", "h.no", "near", "post", "city",
  "नगर", "मार्ग", "गली", "जिला", "ग्राम", "मोहल्ला", "कॉलोनी",
];

/** Finds a 6-digit PIN (first digit 1-9), written as 500001 or 500 001. */
export function findPin(text: string): string | null {
  const joined = text.replace(/(?<!\d)(\d{3})\s(\d{3})(?!\d)/g, "$1$2");
  const m = /(?<!\d)[1-9]\d{5}(?!\d)/.exec(joined);
  return m ? m[0] : null;
}

export function hasAddressKeyword(text: string): boolean {
  const n = normalizeText(text);
  return ADDRESS_KEYWORDS.some((k) => containsPhrase(n, k));
}
