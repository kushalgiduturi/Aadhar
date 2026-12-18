import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { VENDOR_CSP } from "./lib/security/csp";

// Static security headers for every response, including /vendor files that never pass through
// proxy.ts. The per-request nonce CSP is set in proxy.ts.
const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "no-referrer" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

// cacheComponents / partialPrefetching are off on purpose: under them a 404 on a
// request-time route streams an empty 200 shell (no lang, no content without JS),
// and the resume scripts complicate the strict CSP planned for P6.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      // No long Cache-Control here: the copy script keeps fixed file names (worker.min.js,
      // tesseract-core.wasm.js, ...) across library upgrades, so an immutable cache would serve a
      // stale worker after an upgrade.
      // Workers run under the CSP of their own script response (see VENDOR_CSP).
      {
        source: "/vendor/:path*",
        headers: [
          { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
          { key: "Content-Security-Policy", value: VENDOR_CSP },
        ],
      },
    ];
  },
  experimental: {
    globalNotFound: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");
export default withNextIntl(nextConfig);
