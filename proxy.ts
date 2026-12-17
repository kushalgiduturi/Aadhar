import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

// A first segment that looks like a language code but is not one we support
// (e.g. /fr/services). Let it reach the [locale] segment and 404 at the same
// URL instead of being redirected to /en/fr/services.
const LOCALE_LIKE = /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/i;

export default function proxy(request: NextRequest) {
  const first = request.nextUrl.pathname.split("/")[1] ?? "";
  const isSupported = (routing.locales as readonly string[]).includes(first);
  if (first && !isSupported && LOCALE_LIKE.test(first)) {
    return NextResponse.next();
  }
  return intlMiddleware(request);
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
