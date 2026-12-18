/** NFKC, lowercase, punctuation to spaces, collapsed. Keeps letters, combining marks and digits in any script. */
export function normalizeText(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}

export function tokens(s: string): string[] {
  const n = normalizeText(s);
  return n === "" ? [] : n.split(" ");
}

/** True when the normalised phrase appears in the normalised text as whole tokens. */
export function containsPhrase(normalizedText: string, phrase: string): boolean {
  const p = normalizeText(phrase);
  return p !== "" && ` ${normalizedText} `.includes(` ${p} `);
}
