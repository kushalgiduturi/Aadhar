import { describe, expect, it } from "vitest";
import { downscaleTarget, inkRatio, laplacianVariance, toGray } from "@/lib/validation/image-metrics";

function rgbaFill(w: number, h: number, f: (x: number, y: number) => [number, number, number]) {
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [r, g, b] = f(x, y);
      const i = (y * w + x) * 4;
      out[i] = r;
      out[i + 1] = g;
      out[i + 2] = b;
      out[i + 3] = 255;
    }
  }
  return out;
}

describe("toGray", () => {
  it("converts with luma weights", () => {
    const g = toGray(rgbaFill(2, 1, (x) => (x === 0 ? [255, 255, 255] : [0, 0, 0])), 2, 1);
    expect(g[0]).toBeCloseTo(255, 3);
    expect(g[1]).toBe(0);
  });
});

describe("laplacianVariance", () => {
  it("is high for a checkerboard", () => {
    const rgba = rgbaFill(16, 16, (x, y) => ((x + y) % 2 ? [255, 255, 255] : [0, 0, 0]));
    expect(laplacianVariance(toGray(rgba, 16, 16), 16, 16)).toBeGreaterThan(1000);
  });
  it("is 0 for a flat image", () => {
    const rgba = rgbaFill(16, 16, () => [200, 200, 200]);
    expect(laplacianVariance(toGray(rgba, 16, 16), 16, 16)).toBe(0);
  });
  it("is 0 for images too small for the kernel", () => {
    expect(laplacianVariance(new Float32Array(4), 2, 2)).toBe(0);
  });
});

describe("inkRatio", () => {
  const w = 20;
  const h = 30;
  it("sees a blue stroke in the region", () => {
    const rgba = rgbaFill(w, h, (x, y) => (y === 25 && x < 10 ? [20, 40, 200] : [255, 255, 255]));
    expect(inkRatio(rgba, w, h, { y0: 20, y1: 30 })).toBeGreaterThan(0.002);
  });
  it("ignores a stroke outside the region", () => {
    const rgba = rgbaFill(w, h, (x, y) => (y === 5 && x < 10 ? [20, 40, 200] : [255, 255, 255]));
    expect(inkRatio(rgba, w, h, { y0: 20, y1: 30 })).toBe(0);
  });
  it("scores black text alone as 0", () => {
    const rgba = rgbaFill(w, h, (x, y) => (y === 25 ? [0, 0, 0] : [255, 255, 255]));
    expect(inkRatio(rgba, w, h, { y0: 20, y1: 30 })).toBe(0);
  });
  it("ignores bright pale blue (value above 0.85)", () => {
    const rgba = rgbaFill(w, h, () => [100, 150, 250]);
    expect(inkRatio(rgba, w, h, { y0: 0, y1: 30 })).toBe(0);
  });
  it("is 0 for an empty region", () => {
    const rgba = rgbaFill(w, h, () => [20, 40, 200]);
    expect(inkRatio(rgba, w, h, { y0: 10, y1: 10 })).toBe(0);
  });
});

describe("downscaleTarget", () => {
  it("scales the long side to 2000", () => {
    expect(downscaleTarget(6000, 8000)).toEqual({ w: 1500, h: 2000 });
  });
  it("leaves small images alone", () => {
    expect(downscaleTarget(1240, 1754)).toEqual({ w: 1240, h: 1754 });
  });
  it("honours a custom max side", () => {
    expect(downscaleTarget(1000, 500, 100)).toEqual({ w: 100, h: 50 });
  });
});
