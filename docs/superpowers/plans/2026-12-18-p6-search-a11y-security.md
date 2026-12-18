# P6 Search, accessibility pass and security headers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the landing-page global search (fuzzy, grouped), run a full accessibility sweep over every route and locale, and ship a strict nonce-based Content Security Policy with the other security headers, closed out by a security review.

**Architecture:**

1. **Search** is a pure module (`lib/search/`) that turns the scheme data, the service names and the localised category names into one flat list of documents, plus a Fuse.js wrapper that returns results grouped as Schemes, Services and Categories. The landing page builds the documents on the server and hands them to a small client component, so no new data is fetched and nothing leaves the browser.
2. **Accessibility** is a test-led sweep: one shared route list drives axe, keyboard, reflow and reduced-motion tests across `en`, `hi` and `te`. Fixes are made only where a test fails.
3. **Security headers** use the nonce pattern from `node_modules/next/dist/docs/app/guides/content-security-policy.md`. `proxy.ts` generates a nonce per request and sets the CSP on the request and the response. The locale layout opts into dynamic rendering with `connection()`. Static headers (frame, referrer, permissions, content type) live in `next.config.ts`. A pure `buildCsp(nonce, isDev)` is unit-tested.

**Tech Stack:**
- Next.js 16.5, next-intl 4, Tailwind 4, lucide-react
- `fuse.js` (new dependency)
- Vitest + Testing Library, Playwright + `@axe-core/playwright`

**Spec:** `PROMPT.md` Part B sections 3 (`/` landing search), 6 (security headers), 7 (rules) and 8 (acceptance items 1, 8, 9); `docs/spec-changes.md` ("Open decision for P6: Content Security Policy"); `docs/design-system.md`.

**Task Master mapping:** Task 1 and Task 2 are TM 16, Task 3 is TM 17, Task 4 and Task 5 are TM 18.

## Rulings made while planning (the human can overturn these)

- **R1, CSP approach: nonce.** `spec-changes.md` listed nonce, hash and `unsafe-inline`. Nonce is the pattern Next documents, it gives a real `script-src` without `unsafe-inline`, and the deploy target (Vercel, Node server) supports per-request rendering. Cost: pages are no longer statically generated, so every request renders on the server. Cost if wrong: a slower first byte; reverting to option 3 is a one-line CSP change.
- **R2, replacement search term:** acceptance item 1 uses "Moovalur" instead of "Naan Mudhalvan". "Naan Mudhalvan" is not on myScheme, and "Moovalur Ramamirtham Ammaiyar Higher Education Assurance Scheme" is in `data/schemes/tamil-nadu.json`. The search must also find "Aadhaar". Log both in `docs/spec-changes.md`.
- **R3, search scope:** scheme titles, service names and category names only, as the spec says. The 24 Aadhaar menu items are not indexed (YAGNI).

## Global Constraints

- No personal data, no analytics, no cookies, no network request from search. The query is never logged or put in the URL.
- No hard-coded counts in JSX. Result limits and thresholds are named constants in `lib/search/`.
- Every external link: new tab, `rel="noopener noreferrer"`, external-link icon, via the existing `ExternalLink` component.
- No em dashes in UI copy or docs. Every new string exists in `messages/en.json`, `hi.json` and `te.json` (the `messages.test.ts` parity test must stay green).
- WCAG 2.1 AA: keyboard operable, visible focus, contrast at least 4.5:1, `prefers-reduced-motion` respected.
- Responsive at 360, 768, 1280 and 1920.
- Never call `notFound()`. Dynamic segments keep `dynamicParams = false` and `generateStaticParams`. Unknown URLs reach `app/global-not-found.tsx`. `cacheComponents` stays off.
- The CSP must allow what P5 needs: `script-src 'self' 'nonce-...' 'strict-dynamic' 'wasm-unsafe-eval'`, `worker-src 'self' blob:`, `connect-src 'self'`, `img-src 'self' blob: data:`, `font-src 'self'`, `style-src 'self' 'nonce-...'`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`. No `unsafe-eval` in production.
- TDD for logic. Commit after every task, with the trailer `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

- A query with only spaces, one character, or regex characters (`(`, `[`, `\`) must not throw and must show the "type to search" state, not "no results".
- A query that matches nothing shows a "no results" message announced politely, and focus stays in the input.
- Hindi and Telugu pages: searching an English scheme title works (data is English); category names are matched in the page language.
- A result for a non-Aadhaar service must not look clickable into a dead end: it links to its category tab, never to a missing page.
- The CSP must not break the OCR path: a full upload with a scanned image under the production build must still pass, with zero violations (no tesseract `new Function` violation is observed now).
- Pages under the nonce CSP must still hydrate: the language switcher, category pills and upload flow work with no CSP violation on any route.
- A 404 URL (`/en/nope`, `/fr/x`) still renders `global-not-found` under the new headers.

## File structure

| File | Responsibility |
|---|---|
| `lib/search/types.ts` | `SearchDoc`, `SearchGroup`, `SearchResults` types |
| `lib/search/build-docs.ts` | Pure: scheme data + service data + localised category names to `SearchDoc[]` |
| `lib/search/search.ts` | `createSearch(docs)` returns `search(query)` grouped and capped |
| `components/landing/global-search.tsx` | Client component: input, status line, grouped result lists |
| `lib/security/csp.ts` | Pure `buildCsp(nonce, isDev)` |
| `proxy.ts` | Adds the nonce and CSP to the existing locale proxy |
| `next.config.ts` | Static security headers for all routes and `/vendor/*` |
| `tests/e2e/helpers/routes.ts` | Shared list of every route and locale |
| `tests/e2e/search.spec.ts`, `a11y.spec.ts`, `security.spec.ts` | E2E coverage |
| `docs/security-review.md` | Output of Task 5 |

---

### Task 1: Search index and Fuse wrapper (TM 16, part 1)

**Files:**
- Create: `lib/search/types.ts`, `lib/search/build-docs.ts`, `lib/search/search.ts`
- Test: `tests/unit/search.test.ts`
- Modify: `package.json` (add `fuse.js`)

**Interfaces:**
- Produces:
  - `type SearchKind = "scheme" | "service" | "category"`
  - `interface SearchDoc { id: string; kind: SearchKind; title: string; context: string; href: string; external: boolean }`
  - `buildDocs(input: { categoryNames: Record<CategorySlug, string>; schemeContext: { central: string; states: Record<StateSlug, string> } }): SearchDoc[]`
  - `createSearch(docs: SearchDoc[]): (query: string) => SearchResults`
  - `interface SearchResults { state: "idle" | "none" | "results"; groups: Array<{ kind: SearchKind; items: SearchDoc[] }> }`
  - Constants `MIN_QUERY_LENGTH = 2`, `MAX_PER_GROUP = 5`, `FUSE_THRESHOLD = 0.3`
- Consumes: `getAllStates()`, `getCentralSchemes()` from `lib/data/schemes.ts`; the service categories in `data/services.ts`; `CategorySlug`, `StateSlug`.

- [ ] **Step 1: Install and write failing tests.** `npm install fuse.js`. In `tests/unit/search.test.ts`, assert:
  - `buildDocs` returns one doc per scheme, per service and per category, with no duplicate `id`.
  - A scheme doc is `external: true` with its myScheme URL; the Aadhaar service doc has `href: "/services/aadhaar"`; every other service doc has `href: "/services?category=<slug>"` and `external: false`; a category doc has the same category href.
  - `search("aadhaar")` returns the Aadhaar service in the `service` group, first.
  - `search("moovalur")` returns the Tamil Nadu scheme in the `scheme` group.
  - `search("adhar")` (typo) still finds Aadhaar.
  - `search("")`, `search(" ")` and `search("a")` return `state: "idle"` with no groups.
  - `search("zzzzqq")` returns `state: "none"`.
  - `search("([\\")` does not throw.
  - Each group has at most `MAX_PER_GROUP` items, and groups are ordered scheme, service, category with empty groups omitted.
- [ ] **Step 2: Run to verify failure.** Run: `npx vitest run tests/unit/search.test.ts`. Expected: FAIL, modules not found.
- [ ] **Step 3: Implement.** `buildDocs` reads the data loaders (no new data files). `createSearch` builds one `Fuse` per kind over `title` and `context` (title weighted higher), trims the query, applies `MIN_QUERY_LENGTH`, and treats the query as plain text (Fuse never evaluates it as a regex).
- [ ] **Step 4: Run to verify pass.** Run: `npx vitest run tests/unit/search.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit.** `git add lib/search tests/unit/search.test.ts package.json package-lock.json` then `git commit -m "feat(search): fuzzy grouped search index over schemes, services and categories"`.

### Task 2: Landing search UI, messages and e2e (TM 16, part 2)

**Files:**
- Create: `components/landing/global-search.tsx`, `tests/e2e/search.spec.ts`, `tests/unit/global-search.test.tsx`
- Modify: `app/[locale]/page.tsx`, `messages/en.json`, `messages/hi.json`, `messages/te.json`, `docs/spec-changes.md` (R2, R3)

**Interfaces:**
- Consumes: `buildDocs`, `createSearch`, `SearchDoc` (Task 1); `ExternalLink` from `components/ui/external-link.tsx`; `Link` from `@/i18n/navigation`.
- Produces: `GlobalSearch({ docs, labels }: { docs: SearchDoc[]; labels: SearchLabels })` where `SearchLabels` holds `placeholder`, `inputLabel`, `idleHint`, `noResults`, `resultCount` (ICU plural, takes `{count}`), `groupSchemes`, `groupServices`, `groupCategories`, `newTab`, `clear`.

- [ ] **Step 1: Write failing unit tests** (`global-search.test.tsx`, user-event). Cases:
  - The input has an accessible label and the placeholder "Search for government schemes and services".
  - Typing "aadhaar" shows a "Services" heading and a link named "Aadhaar" whose `href` is `/services/aadhaar`.
  - A scheme result is a link with `target="_blank"`, `rel="noopener noreferrer"` and the new-tab label.
  - Typing "zzzzqq" shows the no-results text inside a `role="status"` region.
  - Typing one character shows the idle hint, not "no results".
  - Escape clears the input and keeps focus on it.
  - The result count is announced in the status region and is not hard-coded.
- [ ] **Step 2: Run to verify failure.** Run: `npx vitest run tests/unit/global-search.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement `GlobalSearch`** as a `form role="search"` with `input type="search"` (controlled), a polite `role="status"` region for the count and the empty states, and one `<section>` with an `<h2>` per non-empty group, each holding a `<ul>` of links. Use plain Tab order (no `aria-activedescendant` combobox: simpler and fully accessible). Keep it under 120 lines; extract `SearchResultItem` if it grows.
- [ ] **Step 4: Wire the landing page.** In `app/[locale]/page.tsx` build `docs` with `buildDocs`, passing localised category names from `getTranslations("services.categories")` (check the exact namespace in `messages/en.json`) and state names. Render the search above the two cards. Add all strings to the three message files, using the ICU plural for `resultCount`.
- [ ] **Step 5: Run unit tests.** Run: `npx vitest run`. Expected: PASS, including the messages parity test.
- [ ] **Step 6: Write the e2e** (`search.spec.ts`, `en` and one case each for `hi` and `te`):
  - Typing "Aadhaar" shows the Aadhaar link and clicking it reaches `/en/services/aadhaar`.
  - Typing "Moovalur" shows a scheme result pointing to myscheme.gov.in with `target="_blank"`.
  - Typing a non-Aadhaar service name (for example "Fair Price Shop") and following it lands on `/services?category=mera-ration` with that pill selected.
  - Keyboard only: Tab to the input, type, Tab into the first result, Enter follows it.
  - Under `hi` and `te` the placeholder and group headings are translated.
  - axe reports no serious or critical violation with results showing.
- [ ] **Step 7: Run e2e.** Run: `npx playwright test tests/e2e/search.spec.ts`. Expected: PASS on desktop and mobile.
- [ ] **Step 8: Commit.** `git commit -m "feat(search): landing global search with grouped, keyboard-friendly results"`.

### Task 3: Accessibility sweep (TM 17)

**Files:**
- Create: `tests/e2e/helpers/routes.ts`, `tests/e2e/a11y.spec.ts`
- Modify: whatever the tests show to be broken (components, `app/globals.css`, messages)

**Interfaces:**
- Produces: `ROUTES: string[]` (path without locale, e.g. `""`, `"/schemes"`, `"/schemes/central"`, every `/schemes/state/<slug>`, `"/services"`, `"/services/aadhaar"`, `".../update-address"`, `".../update-address/upload"`) and `LOCALES = ["en", "hi", "te"]`. The state slugs come from `STATE_SLUGS`, not a hand-typed list.

- [ ] **Step 1: Write failing tests** in `a11y.spec.ts`:
  - For every locale and route: axe (`wcag2a`, `wcag2aa`, `wcag21aa` tags) reports zero serious or critical violations.
  - Upload flow states: axe on step 2 with a file chosen and on the validating screen (this closes the Task 5 deferred minor "no axe on the validating screen"), plus the pass and fail result screens.
  - Keyboard: Tab from the top reaches skip link, language switcher, search, both landing cards, in a sensible order; the skip link moves focus to `#main`; every focused element has a visible focus indicator (computed `outline-style` is not `none`, or a `box-shadow` is present).
  - Reflow: at 360, 768, 1280 and 1920 widths, `document.documentElement.scrollWidth <= clientWidth` on every route (no horizontal scroll). Run this as a loop inside one test per route to avoid project duplication.
  - Reduced motion: with `page.emulateMedia({ reducedMotion: "reduce" })`, no element has a non-zero `transition-duration` or `animation-duration` (computed, excluding `0s`).
  - Every `img` has `alt`; every external link has `target="_blank"` and `rel` containing `noopener noreferrer`.
  - The `lang` attribute equals the locale on every route.
- [ ] **Step 2: Run to see what fails.** Run: `npx playwright test tests/e2e/a11y.spec.ts --project=desktop`. Record every failure in the commit message.
- [ ] **Step 3: Fix each failure at its source** (not by relaxing the test). Typical places: missing `prefers-reduced-motion` rule in `globals.css`, contrast tokens, a missing accessible name.
- [ ] **Step 4: Fold in the deferred Task 5 minors that this sweep touches:** the live region that mounts already filled (mount it empty, then fill it), and the `<img>` with no `src` for one frame in the file preview (render it only once the URL exists). Each gets a unit test first.
- [ ] **Step 5: Run the whole suite.** Run: `npm test` then `npx playwright test`. Expected: all green.
- [ ] **Step 6: Commit.** `git commit -m "test(a11y): axe, keyboard, reflow and reduced-motion sweep over every route and locale"`.

### Task 4: Security headers and strict CSP (TM 18, part 1)

**Files:**
- Create: `lib/security/csp.ts`, `tests/unit/csp.test.ts`, `tests/e2e/security.spec.ts`
- Modify: `proxy.ts`, `next.config.ts`, `app/[locale]/layout.tsx`, `docs/spec-changes.md` (R1)

**Interfaces:**
- Produces: `buildCsp(nonce: string, isDev: boolean): string` (single line, directives joined by `; `).
- Consumes: the existing `proxy.ts` default export (keep its locale logic). Outcome: the matcher was widened during Task 5 (L2) so dotted URLs, `/api`, `/_vercel` and non-static `/_next` paths also carry the CSP; only `_next/static`, `_next/image`, the HMR socket, `/vendor/` and `favicon.ico` are excluded.

- [ ] **Step 1: Write failing unit tests** (`csp.test.ts`): the production string contains every directive in Global Constraints with the given nonce twice (script and style), contains `'wasm-unsafe-eval'`, and does not contain `'unsafe-eval'` or `'unsafe-inline'`; the dev string adds `'unsafe-eval'` only.
- [ ] **Step 2: Run to verify failure.** Run: `npx vitest run tests/unit/csp.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `buildCsp`**, then update `proxy.ts`: generate the nonce with `crypto.randomUUID()` base64, set `Content-Security-Policy` and `x-nonce` on the request headers passed to `NextResponse.next` / the intl response, and set `Content-Security-Policy` on the response. Keep the unsupported-locale-like branch working. In `app/[locale]/layout.tsx` call `await connection()` from `next/server` so pages render per request and receive the nonce.
- [ ] **Step 4: Static headers in `next.config.ts`** via `headers()`: for `/:path*` set `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()` (`interest-cohort=()` was dropped in Task 5: browsers no longer recognise it and log a console warning), `Cross-Origin-Opener-Policy: same-origin`. For `/vendor/:path*` add `Cross-Origin-Resource-Policy: same-origin` and a long `Cache-Control` (the files are versioned by the copy script, so confirm they are safe to cache; if not, skip the cache header and note why in the commit).
- [ ] **Step 5: Write the e2e** (`security.spec.ts`):
  - Every route in `ROUTES` for each locale responds with `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` and a CSP whose nonce differs between two requests.
  - A listener on `securitypolicyviolation` and console errors shows zero violations while visiting every route and switching language.
  - The full upload flow with the scanned-image fixture passes under the CSP; no tesseract `new Function` violation is observed with the current build, so zero violations are tolerated. Any violation is a failure to fix.
  - `/en/nope` and `/fr/x` still render the not-found page, with the security headers.
  - `/vendor/pdfjs/...` and the tesseract worker files respond 200 with `X-Content-Type-Options: nosniff`.
- [ ] **Step 6: Run everything.** Run: `npm test`, `npx tsc --noEmit`, `npm run lint`, `npx playwright test`. Expected: all green. If hydration fails, fix by the guide's pattern, never by adding `'unsafe-inline'`.
- [ ] **Step 7: Commit.** `git commit -m "feat(security): nonce-based strict CSP and security headers"`.

### Task 5: Security review (TM 18, part 2)

**Files:**
- Create: `docs/security-review.md`
- Modify: findings' files, `docs/spec-changes.md`

- [ ] **Step 1: Dispatch the `security-scanning:security-scanning-security-auditor` agent** (read-only) over the repo with this scope: the privacy rules (no file bytes, typed name or search query leave the browser; grep for `fetch(`, `XMLHttpRequest`, `sendBeacon`, `localStorage`, `sessionStorage`, `document.cookie`, `console.`), the CSP and headers as served by `npm run start`, external links, dependency risks (`npm audit --omit=dev`), `public/vendor` provenance, and `dangerouslySetInnerHTML` use.
- [ ] **Step 2: Write `docs/security-review.md`** from the report: scope, method, findings with severity, status. Do not paste secrets or paths with personal data.
- [ ] **Step 3: Fix Critical and Important findings with a failing test first**, one commit each; list Minor ones under "Deferred" in the document.
- [ ] **Step 4: Final gates.** Run: `npm test`, `npx tsc --noEmit`, `npm run lint`, `npx playwright test`. Expected: all green.
- [ ] **Step 5: Commit.** `git commit -m "docs(security): P6 security review and fixes"`.

---

## Self-review notes

- Spec coverage: search (Tasks 1, 2), acceptance 1 with the R2 term (Task 2), acceptance 8 and keyboard, focus, contrast, reduced motion, reflow (Task 3), strict CSP, XFO DENY, Referrer-Policy, Permissions-Policy and the review (Tasks 4, 5). Acceptance 9 is only partly covered: `i18n.spec.ts` checks the `html lang` attribute, and Task 3 adds locale sweeps. Full acceptance 9 coverage is deferred to P7.
- Type consistency: `SearchDoc`, `SearchResults`, `buildCsp` are named the same in every task.
- Left for P7: README, the final acceptance suite pass, and the deploy.
