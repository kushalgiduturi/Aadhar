import { routing } from "@/i18n/routing";
import { STATE_SLUGS } from "@/lib/data/schemes-schema";

/**
 * A path that no route can match: under [locale], a folder starting with "_" is private in the App
 * Router, so it is never a page. Next answers it with app/global-not-found.tsx and a 404.
 */
export const UNMATCHED_PATH = "/_/_unmatched";

// A first segment that looks like a language code but is not one we support (e.g. /fr/services).
// It should 404 at the same URL instead of being redirected to /en/fr/services.
const LOCALE_LIKE = /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/i;

const isLocale = (s: string) => (routing.locales as readonly string[]).includes(s);
const isStateSlug = (s: string) => (STATE_SLUGS as readonly string[]).includes(s);

/**
 * True when the URL has the shape of a page but a dynamic segment value that is not generated
 * (an unsupported locale, or an unknown state). With pages rendered per request (nonce CSP),
 * `dynamicParams = false` would make Next call notFound() inside app/[locale], which it cannot
 * server-render, so the proxy rewrites these to UNMATCHED_PATH instead.
 */
export function hasUnknownParam(pathname: string): boolean {
  const segments = pathname.split("/").filter(Boolean);
  const [first, ...rest] = segments;
  if (!first) return false;
  if (!isLocale(first)) return LOCALE_LIKE.test(first);
  const [a, b, slug, ...extra] = rest;
  if (a === "schemes" && b === "state" && slug !== undefined && extra.length === 0) return !isStateSlug(slug);
  return false;
}
