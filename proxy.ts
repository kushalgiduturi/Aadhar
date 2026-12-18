import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import { hasUnknownParam, UNMATCHED_PATH } from "./lib/routing/unknown-params";
import { buildCsp, createNonce } from "./lib/security/csp";

const intlMiddleware = createMiddleware(routing);

const CSP_HEADER = "Content-Security-Policy";
const LOCALE_HEADER = "x-next-intl-locale";
const OVERRIDE = "x-middleware-override-headers";
const REQUEST_PREFIX = "x-middleware-request-";

/**
 * Makes sure the page render sees the nonce and CSP request headers (Next reads the nonce from the
 * request CSP). next-intl already forwards the headers of the request it was given; this covers its
 * early NextResponse.next() exits, which forward nothing.
 */
function forwardRequestHeaders(response: NextResponse, requestHeaders: Headers) {
  if (response.headers.has(`${REQUEST_PREFIX}${CSP_HEADER.toLowerCase()}`)) return;
  const keys = new Set((response.headers.get(OVERRIDE) ?? "").split(",").filter(Boolean));
  for (const [key, value] of requestHeaders) {
    response.headers.set(`${REQUEST_PREFIX}${key}`, value);
    keys.add(key);
  }
  response.headers.set(OVERRIDE, [...keys].join(","));
}

function route(request: NextRequest, requestHeaders: Headers): NextResponse {
  const { pathname } = request.nextUrl;
  if (hasUnknownParam(pathname)) {
    // Unknown locale or state: 404 at the same URL. app/global-not-found.tsx reads the locale header.
    const first = pathname.split("/")[1] ?? "";
    if ((routing.locales as readonly string[]).includes(first)) requestHeaders.set(LOCALE_HEADER, first);
    return NextResponse.rewrite(new URL(UNMATCHED_PATH, request.url), { request: { headers: requestHeaders } });
  }
  const response = intlMiddleware(new NextRequest(request, { headers: requestHeaders }));
  if (!response.headers.has("location")) forwardRequestHeaders(response, requestHeaders);
  return response;
}

export default function proxy(request: NextRequest) {
  const nonce = createNonce();
  const csp = buildCsp(nonce, process.env.NODE_ENV === "development");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set(CSP_HEADER, csp);

  const response = route(request, requestHeaders);
  response.headers.set(CSP_HEADER, csp);
  return response;
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
