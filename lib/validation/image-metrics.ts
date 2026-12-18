const at = (a: ArrayLike<number>, i: number): number => a[i] ?? 0;

export function toGray(rgba: Uint8ClampedArray, w: number, h: number): Float32Array {
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    gray[i] = 0.299 * at(rgba, i * 4) + 0.587 * at(rgba, i * 4 + 1) + 0.114 * at(rgba, i * 4 + 2);
  }
  return gray;
}

/** Variance of the 4-neighbour Laplacian over interior pixels. Low means blurry. */
export function laplacianVariance(gray: Float32Array, w: number, h: number): number {
  if (w < 3 || h < 3) return 0;
  let sum = 0;
  let sumSq = 0;
  let n = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const v = at(gray, i - 1) + at(gray, i + 1) + at(gray, i - w) + at(gray, i + w) - 4 * at(gray, i);
      sum += v;
      sumSq += v * v;
      n++;
    }
  }
  const mean = sum / n;
  return Math.max(0, sumSq / n - mean * mean);
}

/** Share of saturated blue-to-violet, not-too-bright pixels (pen ink) in rows y0 (inclusive) to y1 (exclusive). */
export function inkRatio(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  region: { y0: number; y1: number },
): number {
  const y0 = Math.max(0, Math.floor(region.y0));
  const y1 = Math.min(h, Math.ceil(region.y1));
  if (y1 <= y0 || w <= 0) return 0;
  let ink = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = at(rgba, i) / 255;
      const g = at(rgba, i + 1) / 255;
      const b = at(rgba, i + 2) / 255;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const d = max - min;
      if (max === 0 || d === 0) continue;
      const s = d / max;
      if (s < 0.35 || max > 0.85) continue;
      let hue: number;
      if (max === r) hue = ((g - b) / d) % 6;
      else if (max === g) hue = (b - r) / d + 2;
      else hue = (r - g) / d + 4;
      hue = (hue * 60 + 360) % 360;
      if (hue >= 200 && hue <= 290) ink++;
    }
  }
  return ink / ((y1 - y0) * w);
}

export function downscaleTarget(w: number, h: number, maxSide = 2000): { w: number; h: number } {
  const longest = Math.max(w, h);
  if (longest <= maxSide) return { w, h };
  const scale = maxSide / longest;
  return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) };
}
