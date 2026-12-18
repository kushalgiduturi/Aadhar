import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "hi", "te"],
  defaultLocale: "en",
  localePrefix: "always",
  // Project rule: no cookies. Also keeps "/" -> "/en" regardless of browser language.
  localeCookie: false,
  localeDetection: false,
  // No hreflang: by default next-intl builds Link alternates from the request Host / X-Forwarded-Host,
  // which a caller controls (docs/security-review.md, L1). The prototype has no SEO need for them.
  alternateLinks: false,
});

export type Locale = (typeof routing.locales)[number];
