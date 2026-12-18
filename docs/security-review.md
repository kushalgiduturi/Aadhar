# Security review (P6)

Scope: the Citizen Services Portal prototype at the end of P6 (search, accessibility pass, nonce CSP).
Review date: 2026-12-18. Reviewed commit: `a3e48ff`. Fixes are in the commits that follow it on the
same branch.

## Scope

1. Privacy rules: network sinks, storage, cookies, logging, object URL lifetime, same-origin loading
   of tesseract.js and pdf.js, including the libraries' default URLs.
2. The CSP and static headers as served by the production build, including workers under `/vendor`.
3. `proxy.ts` and `lib/routing/unknown-params.ts`: header injection, cache poisoning, open redirect,
   path confusion, rewrite abuse.
4. Dependencies (`npm audit`) and the provenance of `public/vendor`.
5. External links and data: `dangerouslySetInnerHTML`, `target="_blank"`, href sources, URL
   validation, `scripts/`.
6. Public repository hygiene: secrets in history, `.env` handling, branding, personal data.

## Method

- Read-only source review of the proxy, CSP builder, routing guard, Next config, i18n config, the
  upload components, the search component, the external link component, the validation adapters, the
  data loaders and the vendor copy script.
- Grep for network, storage and rendering sinks over app code (`fetch(`, `XMLHttpRequest`,
  `sendBeacon`, `WebSocket`, `localStorage`, `sessionStorage`, `indexedDB`, `document.cookie`,
  `console.`, `dangerouslySetInnerHTML`, `innerHTML`, `eval(`, `new Function`, `postMessage`,
  `window.open`, `target=`).
- Inspection of tesseract.js 7.0.0 and pdfjs-dist 6.5.438 defaults in `node_modules`.
- A production build served with `next start`, probed with `curl`: headers on 17 URLs, nonce coverage
  and uniqueness, and more than 20 hostile requests (protocol-relative paths, backslashes, encoded
  dots, CRLF, forged `Host` and `X-Forwarded-Host`, `x-middleware-subrequest`, injected `x-nonce`,
  request-side CSP, forged `x-next-intl-locale`, `x-middleware-override-headers`).
- `npm audit --omit=dev` and `npm audit`; lockfile scan for non-registry URLs and missing integrity.
- Git history scan of all commits for secret-like files and patterns; list of tracked binaries.

## Summary

| Severity | Count | Fixed | Deferred | Needs owner decision |
|---|---|---|---|---|
| Critical | 0 | 0 | 0 | 0 |
| High | 0 | 0 | 0 | 0 |
| Medium | 0 | 0 | 0 | 0 |
| Low | 4 | 2 | 0 | 2 |
| Info | 7 | 1 | 6 | 0 |

| Id | Severity | Title | Status |
|---|---|---|---|
| L1 | Low | Request Host reflected into the `Link` alternate headers | Fixed |
| L2 | Low | `/api`, `/_vercel` and non-static `/_next` 404s carried no CSP | Fixed |
| L3 | Low | Committed reference screenshots show the State Emblem and third-party logos | Needs owner decision |
| L4 | Low | The committed spec `.docx` carries a personal name in its metadata | Needs owner decision |
| I1 | Info | No HSTS | Deferred (deployment host) |
| I2 | Info | `X-Powered-By: Next.js` sent; `interest-cohort` in Permissions-Policy | Fixed |
| I3 | Info | CSP could be tightened further | Deferred |
| I4 | Info | Vendor asset pipeline: contents not verified, stale files not pruned | Deferred |
| I5 | Info | Library CDN defaults remain in the client bundle | Deferred (mitigated) |
| I6 | Info | Runtime dependency footprint larger than needed | Deferred |
| I7 | Info | A missing `/vendor/*` file renders the app 404 under the worker CSP | Deferred (cosmetic) |

The privacy promise holds: no code path sends file bytes, the typed name or the search query anywhere,
nothing is persisted, and the OCR and PDF engines are pinned to same-origin `/vendor` assets with the
CSP as a second barrier. No open redirect, header injection or proxy bypass was found.

## Findings

### L1. Request Host reflected into the `Link` alternate headers (Low) - Fixed

next-intl builds `rel="alternate"; hreflang` entries in the `Link` response header from the request
`Host` or `X-Forwarded-Host`. With a forged host, the response advertised alternates on the attacker's
domain. It is not exploitable in a browser (the header is not rendered). It would matter only if an
edge cache stored HTML despite `Cache-Control: private, no-store`, because crawlers could then see
poisoned hreflang entries. Redirect `Location` headers were never affected (always relative).

Fix: `alternateLinks: false` in `i18n/routing.ts`. Nothing relies on the header: the prototype has no
hreflang or sitemap requirement, the language switcher uses ordinary links, and Next's own font
preload `Link` entries are unaffected. Test: `tests/e2e/security.spec.ts`, "L1" (failed before the
fix with the forged host in the header, passes after). Deployment should still pin the allowed host.

### L2. 404s outside the proxy matcher carried no CSP (Low) - Fixed

The matcher skipped `/api/`, `/_vercel/` and all of `/_next/`, so the HTML not-found page for those
URLs was served without a CSP. The requested path appears there only inside the escaped RSC payload,
and no injection was found, but the CSP safety net was missing on those prefixes. The static headers
were already present.

Fix: the matcher now skips only `/_next/static/`, `/_next/image`, `/_next/webpack-hmr`, `/vendor/` and
`/favicon.ico`. Real static assets and the worker files are still served untouched (existing tests
for `/_next/static`, `/vendor` and the favicon pass). The dev HMR socket stays excluded; a dev server
still serves pages and answers `/api/x` with a 404. Test: "L2" in `tests/e2e/security.spec.ts`
(failed before, passes after).

### L3. Reference screenshots contain the State Emblem and third-party logos (Low) - Needs owner decision

Facts:
- `reference/01-umang-utility-services.png` and `reference/02-uidai-services-menu.png` are tracked in
  the repository. The first shows the State Emblem of India on several tiles, state emblems, and
  logos of Aadhaar, gas suppliers, TRAI and Prasar Bharati. The second is a screenshot of the UIDAI
  portal menu with app-store badges and a QR code.
- The application does not use them: it has its own "CS" monogram and a banner stating it is not an
  official Government of India website.
- The repository is already public, so the images are already redistributed and exist in history and
  in any clone or fork. Use of the State Emblem is restricted by the State Emblem of India
  (Prohibition of Improper Use) Act, 2005, and the logos are third-party marks. The images also
  contradict the project rule "no official emblems or logos".

Options (the owner chooses):
1. Keep as is, accepting the risk, perhaps with a note in the README that they are design references.
2. Remove them from tracking only (`git rm`, add to `.gitignore` or move to a private folder). Cheap,
   but the files stay in git history and in existing clones.
3. Remove from tracking and also rewrite history (for example `git filter-repo`). This removes them
   from the repository's own history but needs a force push, invalidates existing clones and open
   branches, and does not remove copies already made by forks or caches. Weigh it against the cost.
4. Replace them with redacted copies (emblems and logos blurred) if the layout reference is still
   wanted in the repository.

No change was made.

### L4. The committed spec `.docx` carries a personal name in its metadata (Low) - Needs owner decision

Facts:
- `DETAILED DOCUMNET..docx` is tracked. Its document properties (`docProps/core.xml`) hold a person's
  full name as creator and as last modified by, with 2026-12-17 timestamps. The name is not repeated
  here.
- The content is already in `docs/spec.md`. The repository is already public, so the metadata is
  visible in history and in existing clones.

Options (the owner chooses):
1. Keep as is, if the author agrees to the name being public.
2. Remove the file from tracking only, or replace it with a copy whose properties were cleared (Word:
   File, Info, Inspect Document, remove Document Properties and Personal Information). The earlier
   version stays in history.
3. Do the above and also rewrite history. Same trade-offs as L3.

No change was made.

### I1. No HSTS (Info) - Deferred

Expected for `next start` over plain HTTP. The deployment host must send
`Strict-Transport-Security` (Vercel does on its domains). If the app is ever self-hosted behind TLS,
add `max-age=63072000; includeSubDomains` in `next.config.ts` for production only. This is a host
setting, not application code.

### I2. `X-Powered-By` and `interest-cohort` (Info) - Fixed

`poweredByHeader: false` in `next.config.ts`, and `interest-cohort=()` removed from
`Permissions-Policy` (Chrome logged a warning on every page and the FLoC feature it targets no longer
exists). Test: "Info" in `tests/e2e/security.spec.ts`, checked on a page, a 404 and a `/vendor` file.

### I3. CSP could be tightened further (Info) - Deferred

- `worker-src 'self' blob:` may not need `blob:` (tesseract runs with `workerBlobURL: false` and
  pdf.js uses a same-origin worker URL). Removing it needs the upload E2E to confirm.
- `'wasm-unsafe-eval'` in the page `script-src` may be unnecessary if no wasm compiles on the main
  thread.
- `require-trusted-types-for 'script'` could be tried in report-only mode first (the app has no
  `dangerouslySetInnerHTML`, but React and Next compatibility must be tested).
- `Cross-Origin-Resource-Policy` on pages is optional.

Deferred: each change risks the OCR path and needs its own test pass. None is a vulnerability.

### I4. Vendor asset pipeline (Info) - Deferred

`public/vendor/` is git-ignored and built from `node_modules` packages locked in `package-lock.json`.
Gaps: core files are chosen by regex and the unit test checks that expected files exist, not that the
copied set equals the expected list; stale files are not pruned; contents are not hashed; non-LSTM
core variants are copied although unused. Suggested hardening: assert exact equality in the test,
empty the output folder before copying, record sha256 values in a checked-in manifest, copy only the
LSTM variants. Deferred as a build-hygiene improvement.

### I5. Library CDN defaults remain in the client bundle (Info) - Deferred (mitigated)

tesseract.js ships default jsdelivr URLs for the worker, core and language data. All are overridden
by the same-origin paths in `lib/validation/adapters/load-ocr.ts`, and two independent layers would
block a regression (the page CSP and the worker CSP, both `connect-src 'self'`). pdf.js has no remote
defaults. Keep `tests/unit/load-ocr.test.ts` asserting the paths.

### I6. Runtime dependency footprint (Info) - Deferred

`npm audit --omit=dev` and `npm audit` report 0 vulnerabilities. `shadcn` (a CLI) is listed as a
runtime dependency although only its CSS is imported at build time; moving it to `devDependencies` is
a package change for a later pass. Some transitive packages have install scripts; consider
`npm ci --ignore-scripts` in CI.

### I7. A missing `/vendor/*` file renders the app 404 under the worker CSP (Info) - Deferred

The page is unstyled because the worker CSP blocks scripts and styles. This is stricter, not weaker,
and cosmetic only. A plain-text 404 for `/vendor/*` is optional.

## Controls verified good

- No network sinks in app code: no `fetch`, XHR, `sendBeacon`, WebSocket, EventSource, `postMessage`
  or `window.open`. `console.*` appears only in Node scripts that are not shipped.
- No storage or cookies: no `localStorage`, `sessionStorage`, `indexedDB` or `document.cookie`;
  `localeCookie: false` and `localeDetection: false`; no `Set-Cookie` on any probed response;
  tesseract `cacheMethod: "none"`.
- The file, the typed name and the search query live in React state only. The file never enters a
  form, the name fields have no `name` attribute, forms call `preventDefault`, and search never
  touches the URL.
- Object URLs are revoked on unsubscribe; PDF documents and OCR workers are destroyed in `finally` and
  on abort. An E2E test asserts every request during validation is same-origin.
- Strict CSP on every page route, locale and 404: nonce plus `'strict-dynamic'`, no `'unsafe-inline'`
  or `'unsafe-eval'` in production, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`,
  `frame-ancestors 'none'`. Every script and style tag carries the request nonce; no inline `style`
  attributes. The nonce is a UUID from the platform CSPRNG and differs on every request.
- Workers get their own policy: `/vendor/*` serves a `default-src 'none'` CSP plus
  `Cross-Origin-Resource-Policy: same-origin`.
- Static headers on all responses: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: no-referrer`, restrictive `Permissions-Policy`,
  `Cross-Origin-Opener-Policy: same-origin`; HTML is `no-store`.
- Upload gate checks extension, MIME type, 5 MB size and magic bytes; SVG and other types are rejected
  before any preview; PDFs open with XFA and scripting off.
- No `dangerouslySetInnerHTML` or `innerHTML`. The only `target="_blank"` is the shared external link
  component with `rel="noopener noreferrer"`, an icon and a screen reader label.
- Every external href is constrained: scheme URLs by a strict `myscheme.gov.in` pattern validated at
  load, Aadhaar official links by a literal, internal hrefs by literals. No `javascript:` path exists.
- Proxy and routing: protocol-relative and backslash paths redirect to relative locations; CRLF stays
  encoded; forged `Host`, `X-Forwarded-Host`, `x-nonce`, request-side CSP,
  `x-middleware-override-headers` and `x-next-intl-locale` have no effect; the rewrite target is a
  constant; unknown locales and states only ever turn into 404s.
- Dependencies: 0 known vulnerabilities; every lockfile entry comes from the npm registry with an
  integrity hash; pdfjs-dist is past the fix for CVE-2024-4367.
- Git history: no `.env`, key, token or credential file was ever added, and a pattern scan of all
  patches found no secrets. `.env*` is git-ignored.
- Branding in the app: own monogram, a "not an official Government of India website" banner on every
  page, a "simulated validation" label on the result, and no request for an Aadhaar number, OTP or
  phone number.
