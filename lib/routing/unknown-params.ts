import { routing } from "@/i18n/routing";
import { STATE_SLUGS } from "@/lib/data/schemes-schema";

/**
 * A URL path that cannot match any route: under [locale], a path segment starting with "_" is
 * never routed (it is a URL path, not a folder on disk). Next answers it with
 * app/global-not-found.tsx and a 404.
 */
export const UNMATCHED_PATH = "/_/_unmatched";

// A first segment that looks like a language code but is not one we support (e.g. /fr/services).
// It should 404 at the same URL instead of being redirected to /en/fr/services.
const LOCALE_LIKE = /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/i;

export const isSupportedLocale = (s: string) => (routing.locales as readonly string[]).includes(s);
const isStateSlug = (s: string) => (STATE_SLUGS as readonly string[]).includes(s);

/**
 * Every dynamic segment folder under app/ and the check for its value. A unit test compares this
 * list with the folders on disk, so a new dynamic segment fails CI until it is guarded here.
 * - [locale]: an unsupported locale-like or dotted first segment 404s at the same URL; any other
 *   first segment is left to next-intl, which redirects it under /en (and it 404s there).
 * - [locale]/schemes/state/[slug]: only the generated state slugs.
 */
const GUARDS = {
  "[locale]": (segments: string[]) => {
    const first = segments[0]!;
    return !isSupportedLocale(first) && (LOCALE_LIKE.test(first) || first.includes("."));
  },
  "[locale]/schemes/state/[slug]": (segments: string[]) => {
    const [first, a, b, slug, ...extra] = segments;
    return (
      isSupportedLocale(first!) && a === "schemes" && b === "state" && slug !== undefined && extra.length === 0 && !isStateSlug(slug)
    );
  },
} as const satisfies Record<string, (segments: string[]) => boolean>;

export const GUARDED_DYNAMIC_ROUTES = Object.keys(GUARDS) as (keyof typeof GUARDS)[];

/**
 * True when the URL has the shape of a page but a dynamic segment value that is not generated.
 * With pages rendered per request (nonce CSP), `dynamicParams = false` would make Next call
 * notFound() inside app/[locale], which it cannot server-render, so the proxy rewrites these to
 * UNMATCHED_PATH instead.
 */
export function hasUnknownParam(pathname: string): boolean {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return false;
  return Object.values(GUARDS).some((isUnknown) => isUnknown(segments));
}
