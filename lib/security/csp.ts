/**
 * Strict nonce-based Content Security Policy (plan ruling R1).
 *
 * - script-src: only scripts carrying this request's nonce, plus what they load
 *   ('strict-dynamic'). 'wasm-unsafe-eval' lets pdf.js and tesseract compile
 *   their WebAssembly. 'unsafe-eval' is added in development only, where React
 *   uses eval for debugging stacks. style-src is nonce-based in production; development allows
 *   inline styles for Next's dev overlay.
 * - worker-src 'self' blob: covers the self-hosted pdf.js and tesseract workers.
 * - connect-src 'self': the OCR worker fetches its core and language data from
 *   /vendor; nothing leaves the origin.
 */
export function buildCsp(nonce: string, isDev: boolean): string {
  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
    "'wasm-unsafe-eval'",
    ...(isDev ? ["'unsafe-eval'"] : []),
  ];

  const directives: [string, string[]][] = [
    ["default-src", ["'self'"]],
    ["script-src", scriptSrc],
    // Development only: Next's dev overlay injects <style> tags without a nonce, and browsers ignore
    // 'unsafe-inline' whenever a nonce is present, so the dev policy drops the style nonce.
    ["style-src", isDev ? ["'self'", "'unsafe-inline'"] : ["'self'", `'nonce-${nonce}'`]],
    ["worker-src", ["'self'", "blob:"]],
    ["connect-src", ["'self'"]],
    ["img-src", ["'self'", "blob:", "data:"]],
    ["font-src", ["'self'"]],
    ["object-src", ["'none'"]],
    ["base-uri", ["'self'"]],
    ["form-action", ["'self'"]],
    ["frame-ancestors", ["'none'"]],
  ];

  return directives.map(([name, values]) => `${name} ${values.join(" ")}`).join("; ");
}

/** A fresh, unpredictable nonce for one request (the pattern from the Next CSP guide). */
export function createNonce(): string {
  return Buffer.from(crypto.randomUUID()).toString("base64");
}

/**
 * Policy sent with the files under /vendor. A dedicated worker started from a same-origin URL runs
 * under the CSP of its own script response, not the page's, so without this the pdf.js and
 * tesseract workers would run with no policy at all. They only need to load same-origin scripts,
 * fetch same-origin data (wasm cores, language data) and compile WebAssembly.
 */
export const VENDOR_CSP = [
  "default-src 'none'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "connect-src 'self'",
  "worker-src 'self' blob:",
].join("; ");
