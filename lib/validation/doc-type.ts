import type { PoaId } from "@/data/poa";
import { containsPhrase, normalizeText } from "./normalize";

export const DOC_TYPE_KEYWORDS: Record<PoaId, string[]> = {
  passport: ["passport", "republic of india"],
  "voter-id": ["election commission", "elector", "epic"],
  "bank-statement": ["bank", "statement", "ifsc", "account"],
  "utility-bill": ["electricity", "water", "gas", "bill", "consumer no"],
  "ration-card": ["ration", "food", "civil supplies"],
  "property-tax": ["property tax", "assessment", "municipal"],
  "rent-agreement": ["rent", "lease", "agreement", "registered"],
};

export function hasDocTypeKeyword(text: string, docType: PoaId): boolean {
  const n = normalizeText(text);
  return DOC_TYPE_KEYWORDS[docType].some((k) => containsPhrase(n, k));
}
