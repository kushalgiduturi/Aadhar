import { STATE_SLUGS } from "../../../lib/data/schemes-schema";

export const LOCALES = ["en", "hi", "te"] as const;
export type Locale = (typeof LOCALES)[number];

/** Every page of the portal, as a path without the locale prefix. The landing page is the empty string. */
export const ROUTES: string[] = [
  "",
  "/schemes",
  "/schemes/central",
  ...STATE_SLUGS.map((slug) => `/schemes/state/${slug}`),
  "/services",
  "/services/aadhaar",
  "/services/aadhaar/update-address",
  "/services/aadhaar/update-address/upload",
];

export const routeUrl = (locale: Locale, route: string) => `/${locale}${route}`;
