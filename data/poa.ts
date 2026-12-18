/** The 7 proof-of-address document types the simulated flow accepts (UIDAI List IV, address update). */
export const POA_IDS = [
  "passport",
  "bank-statement",
  "voter-id",
  "ration-card",
  "utility-bill",
  "property-tax",
  "rent-agreement",
] as const;

export type PoaId = (typeof POA_IDS)[number];

export type PoaType = { id: PoaId; recencyRequired: boolean };

/** Only statements and bills must carry a recent date (UIDAI: not older than 3 months). */
const RECENCY_REQUIRED: ReadonlySet<PoaId> = new Set<PoaId>(["bank-statement", "utility-bill"]);

export const POA_TYPES: PoaType[] = POA_IDS.map((id) => ({ id, recencyRequired: RECENCY_REQUIRED.has(id) }));

export function isPoaId(s: string): s is PoaId {
  return (POA_IDS as readonly string[]).includes(s);
}
