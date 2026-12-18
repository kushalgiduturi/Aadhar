import { normalizeText, tokens } from "./normalize";

export function jaroWinkler(a: string, b: string): number {
  if (a === b) return a === "" ? 0 : 1;
  if (a === "" || b === "") return 0;
  const x = Array.from(a);
  const y = Array.from(b);
  const range = Math.max(0, Math.floor(Math.max(x.length, y.length) / 2) - 1);
  const xm: boolean[] = new Array(x.length).fill(false);
  const ym: boolean[] = new Array(y.length).fill(false);
  let matches = 0;
  for (let i = 0; i < x.length; i++) {
    const lo = Math.max(0, i - range);
    const hi = Math.min(y.length - 1, i + range);
    for (let j = lo; j <= hi; j++) {
      if (!ym[j] && x[i] === y[j]) {
        xm[i] = true;
        ym[j] = true;
        matches++;
        break;
      }
    }
  }
  if (matches === 0) return 0;
  let k = 0;
  let transpositions = 0;
  for (let i = 0; i < x.length; i++) {
    if (!xm[i]) continue;
    while (!ym[k]) k++;
    if (x[i] !== y[k]) transpositions++;
    k++;
  }
  const m = matches;
  const jaro = (m / x.length + m / y.length + (m - transpositions / 2) / m) / 3;
  let prefix = 0;
  while (prefix < 4 && prefix < x.length && prefix < y.length && x[prefix] === y[prefix]) prefix++;
  return jaro + prefix * 0.1 * (1 - jaro);
}

/** |A intersect B| / max(|A|, |B|) over the sets of normalised tokens. */
export function tokenSetRatio(a: string, b: string): number {
  const A = new Set(tokens(a));
  const B = new Set(tokens(b));
  if (A.size === 0 || B.size === 0) return 0;
  let common = 0;
  for (const t of A) if (B.has(t)) common++;
  return common / Math.max(A.size, B.size);
}

/** Jaro-Winkler per token pair, in order; the weakest pair decides. 0 when the counts differ. */
function perTokenScore(nameTokens: string[], windowTokens: string[]): number {
  if (nameTokens.length !== windowTokens.length) return 0;
  return Math.min(...nameTokens.map((t, i) => jaroWinkler(t, windowTokens[i] ?? "")));
}

/**
 * Best score of the name against every window of the same token count in the text.
 * A window scores the larger of its weakest token pair and its token-set ratio, so one shared
 * first name is not enough but a swapped order still matches.
 */
export function nameScore(name: string, text: string): number {
  const nameTokens = tokens(name);
  const textTokens = tokens(text);
  if (nameTokens.length === 0 || textTokens.length === 0) return 0;
  const target = normalizeText(name);
  const size = Math.min(nameTokens.length, textTokens.length);
  let best = 0;
  for (let i = 0; i + size <= textTokens.length; i++) {
    const window = textTokens.slice(i, i + size);
    best = Math.max(best, perTokenScore(nameTokens, window), tokenSetRatio(target, window.join(" ")));
    if (best === 1) break;
  }
  return best;
}
