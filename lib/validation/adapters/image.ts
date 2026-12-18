// Browser-only canvas helpers. Pixels stay in memory and are never sent anywhere.
import { downscaleTarget, inkRatio, laplacianVariance, toGray } from "../image-metrics";

export type Raster = { canvas: HTMLCanvasElement; rgba: Uint8ClampedArray; width: number; height: number };

function context(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2d canvas unavailable");
  return ctx;
}

/** A detached canvas filled with white, so transparent pixels read as paper. */
export function whiteCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = context(canvas);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  return canvas;
}

export function readRaster(canvas: HTMLCanvasElement): Raster {
  const { width, height } = canvas;
  const rgba = context(canvas).getImageData(0, 0, width, height).data;
  return { canvas, rgba, width, height };
}

/** Decodes an image file. `original` is its real size; the raster is downscaled to at most 2000 px a side. */
export async function rasterFromImage(file: Blob): Promise<{ original: { width: number; height: number }; raster: Raster }> {
  const bitmap = await createImageBitmap(file);
  try {
    const original = { width: bitmap.width, height: bitmap.height };
    const { w, h } = downscaleTarget(bitmap.width, bitmap.height);
    const canvas = whiteCanvas(w, h);
    const ctx = context(canvas);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, w, h);
    return { original, raster: readRaster(canvas) };
  } finally {
    bitmap.close();
  }
}

export function blurScoreOf(r: Raster): number {
  return laplacianVariance(toGray(r.rgba, r.width, r.height), r.width, r.height);
}

export function inkRatioLowerThird(r: Raster): number {
  return inkRatio(r.rgba, r.width, r.height, { y0: (r.height * 2) / 3, y1: r.height });
}
