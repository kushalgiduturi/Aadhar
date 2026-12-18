import type { JurisdictionFile } from "./schemes-schema";

export const SCHEMES_PER_JURISDICTION = 10;

function duplicates(values: string[]): string[] {
  const seen = new Set<string>();
  const dups = new Set<string>();
  for (const v of values) {
    if (seen.has(v)) dups.add(v);
    seen.add(v);
  }
  return [...dups];
}

/** Whole-dataset rules that a single-file schema cannot express. Returns violations; empty means valid. */
export function validateDataset(files: JurisdictionFile[]): string[] {
  const errors: string[] = [];
  const bySlug = new Map(files.map((f) => [f.jurisdiction, f]));

  for (const file of files) {
    const j = file.jurisdiction;
    const { schemes } = file;

    if (schemes.length !== SCHEMES_PER_JURISDICTION) {
      errors.push(`${j}: has ${schemes.length} schemes, expected ${SCHEMES_PER_JURISDICTION}`);
    }
    for (const t of duplicates(schemes.map((s) => s.title))) errors.push(`${j}: duplicate title "${t}"`);
    for (const u of duplicates(schemes.map((s) => s.url))) errors.push(`${j}: duplicate url ${u}`);

    const own = schemes.filter((s) => !s.sourceJurisdiction);
    const borrowed = schemes.filter((s) => s.sourceJurisdiction);

    if (own.length > file.liveCount) {
      errors.push(`${j}: ${own.length} own schemes but myScheme lists only ${file.liveCount}`);
    }
    if (borrowed.length === 0) continue;

    if (j === "central") {
      errors.push(`${j}: central schemes cannot be borrowed`);
      continue;
    }
    if (file.liveCount >= SCHEMES_PER_JURISDICTION) {
      errors.push(`${j}: borrows schemes although myScheme lists ${file.liveCount}`);
    }
    for (const s of borrowed) {
      if (s.sourceJurisdiction === j) {
        errors.push(`${j}: "${s.title}" borrows from itself`);
        continue;
      }
      const source = bySlug.get(s.sourceJurisdiction!);
      if (!source?.schemes.some((x) => x.url === s.url && !x.sourceJurisdiction)) {
        errors.push(`${j}: borrowed "${s.title}" is not listed in ${s.sourceJurisdiction}`);
      }
    }
  }
  return errors;
}
