import type { Locator } from "@playwright/test";

/**
 * axe skips aria-disabled subtrees and ignores opacity, so measure directly.
 * For every text-bearing element under each root, blend the text colour with
 * the effective background after applying the opacity of the element and all
 * of its ancestors, then return the pairs below `min` (default 4.5:1).
 */
export async function lowContrastText(roots: Locator, min = 4.5): Promise<string[]> {
  return roots.evaluateAll((els, minRatio) => {
    const rgba = (c: string) => {
      const n = (c.match(/[\d.]+/g) ?? []).map(Number);
      return [n[0] ?? 0, n[1] ?? 0, n[2] ?? 0, n[3] ?? 1];
    };
    const lum = ([r, g, b]: number[]) => {
      const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(b!);
    };
    const mix = (top: number[], alpha: number, under: number[]) =>
      [0, 1, 2].map((i) => top[i]! * alpha + under[i]! * (1 - alpha));
    // Opacity of an element and all its ancestors multiplies.
    const opacityOf = (el: Element | null) => {
      let o = 1;
      for (let e = el; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity);
      return o;
    };
    const canvas = [255, 255, 255];
    // Solid background colour seen behind `el`, ignoring any opacity.
    const solidBg = (el: Element | null): number[] => {
      let under = canvas;
      const chain: Element[] = [];
      for (let e = el; e; e = e.parentElement) chain.push(e);
      for (const e of chain.reverse()) {
        const c = rgba(getComputedStyle(e).backgroundColor);
        if (c[3]! > 0) under = mix(c, c[3]!, under);
      }
      return under;
    };
    const out: string[] = [];
    for (const root of els) {
      for (const el of [root, ...root.querySelectorAll("*")]) {
        const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
        if (!ownText) continue;
        const style = getComputedStyle(el);
        const alpha = opacityOf(el);
        const bg = solidBg(el);
        const page = mix(bg, alpha, canvas);
        const fgColour = rgba(style.color);
        const fg = mix(mix(fgColour, fgColour[3]!, bg), alpha, canvas);
        const a = lum(fg);
        const b = lum(page);
        const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        if (ratio < minRatio) out.push(`${el.textContent!.trim().slice(0, 40)} ${ratio.toFixed(2)}`);
      }
    }
    return out;
  }, min);
}
