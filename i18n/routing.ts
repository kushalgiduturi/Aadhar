import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "hi", "te"],
  defaultLocale: "en",
  localePrefix: "always",
  // Project rule: no cookies. Also keeps "/" -> "/en" regardless of browser language.
  localeCookie: false,
  localeDetection: false,
});

export type Locale = (typeof routing.locales)[number];
