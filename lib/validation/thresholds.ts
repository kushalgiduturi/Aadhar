/**
 * Laplacian variance below this is treated as an illegible, blurry scan. Tuned in Task 5 against the
 * fixtures (tests/fixtures/fixtures.md): sharp 1574 to 1973 (low-res 5396), blurry 1.1. Kept well below
 * the arithmetic midpoint (787) so that ordinary phone photos of a document are not rejected.
 */
export const BLUR_MIN = 100;
/**
 * Share of pen-ink pixels in the lower third that counts as a signature. Tuned in Task 5: signed
 * fixtures 0.0090 to 0.0094, unsigned 0 (the blurry bill reads 0.0011). Kept below the midpoint
 * (0.0045) so a thin or faint real signature still counts.
 */
export const INK_MIN = 0.002;
export const MIN_LETTERS = 20;
export const NAME_MIN = 0.85;
export const MAX_PDF_PAGES = 5;
/** A4 at 150 DPI, long and short edge in pixels. */
export const MIN_LONG_EDGE = 1754;
export const MIN_SHORT_EDGE = 1240;
/**
 * Scanned PDF pages are rasterised at 150 DPI, so an A4 page lands exactly on the minimum edges, and a
 * MediaBox of 595 by 842 or 594 by 841 pt renders a pixel or two short. Rasterised pages get this much
 * slack on the edge rule; uploaded images keep the exact minimum.
 */
export const RASTER_EDGE_TOLERANCE = 0.01;
