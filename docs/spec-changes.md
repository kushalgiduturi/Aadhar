# Spec changes log

Deviations from `docs/spec.md` (the docx). Each entry: what, why, source.

## Applied from PROMPT.md section 2 (diagram wins)

| Topic | Spec says | Built | Reason |
|---|---|---|---|
| Counts | 5,273 total / 772 central | Live counts from myscheme with "as of" date; fallback 5,272 / 4,501 / 771 | Diagram + counts drift |
| Central view | Summary modal | 10 central scheme cards | Diagram |
| States | 5 southern states | 5 southern states + Puducherry + Lakshadweep | Diagram ("2 union territories") |
| Aadhaar menu | 2 columns | All 5 UIDAI groups, 24 items, only Update Address active | Diagram ("mention all") + image 2 |
| Scheme data | Tamil Nadu only | Real myscheme data for all 7 + central | PROMPT section 4 |
| Header | National Emblem placement | Own civic monogram, no emblem | Emblem may not be used on a non-government site |

## To be verified (filled in during P2 and P5)

- [x] Update Address fee (spec: Rs 75) and SLA (spec: up to 30 days) against uidai.gov.in. Fee confirmed on 2026-12-18; SLA corrected to 21 days from the Citizens Charter (see "P5 decisions").
- [x] PoA document list against UIDAI's current supporting documents list (see "P5 decisions")
- [x] Tamil Nadu schemes: each of the 10 verified on myscheme; replacements listed in "P2 data decisions"
      (watch: "Innisai Karangal", "Uzhavar Santhai & Crop Insurance Assistance" is two things)

## P1 decisions (2026-12-18)

| Topic | Decision | Reason |
|---|---|---|
| Deploy target | Vercel (Node server). Static export is not possible. | `proxy.ts` (locale routing) and the server-rendered 404 need a server. |
| Cache Components | Off (`cacheComponents`, `partialPrefetching` removed from the scaffold) | Under it, request-time 404s stream an empty 200 shell, and its resume scripts complicate a strict CSP. Locale pages now render per request so Next can stamp the CSP nonce (ruling R1, see the P6 section). |
| 404 handling | Every dynamic segment sets `dynamicParams = false`; unknown URLs reach `app/global-not-found.tsx`, which is server-rendered and localized from next-intl's `x-next-intl-locale` header. | Next 16 cannot server-render a segment `not-found.tsx` under a dynamic root layout (`app/[locale]`). |
| Language switcher | Three links (English, हिंदी, తెలుగు) instead of a select. | A select that navigates on change fails WCAG 3.2.2 On Input. |
| Cookies | `localeCookie: false`, `localeDetection: false`. `/` always goes to `/en`. | Project rule: no cookies. |

### Resolved in P6: Content Security Policy (nonce, option 1)

**Resolved:** option 1 (nonce-based CSP set in `proxy.ts`) was chosen. See the P6 section below for the final policy and its consequences.

App Router pages always carry inline bootstrap scripts (`self.__next_f.push(...)`), so `script-src 'self'` alone breaks hydration. Options that were considered:

1. **Nonce-based CSP set in `proxy.ts`** (Next's documented pattern). Strict, but forces every page to render per request (no SSG).
2. **Hash-based CSP** (`experimental.sri` plus hashes of the inline scripts). Keeps static pages; more build complexity.
3. **`script-src 'self' 'unsafe-inline'`** plus every other directive strict. Simplest; weaker against XSS. The site renders no user-supplied HTML and has no backend.

Whatever is chosen, tesseract.js needs `'wasm-unsafe-eval'`, `worker-src 'self' blob:` and `connect-src 'self'` (all assets self-hosted).

## P2 data decisions (2026-12-18)

Counts were read live from myscheme.gov.in on 2026-12-18 (`countSource: "live"` in every file): total 5,272, State/UT 4,501, Central 771; Tamil Nadu 234, Kerala 81, Karnataka 56, Andhra Pradesh 55 (spec: 54), Telangana 22, Puducherry 272, Lakshadweep 9. Every scheme page was opened in a browser on the same day and its title matched.

| Topic | Decision | Reason |
|---|---|---|
| Lakshadweep 10th card | Lakshadweep shows its 9 myScheme schemes plus "Rythu Bima Scheme" from Telangana, stored with `sourceJurisdiction: "telangana"` and labelled with its real state on the card. | myScheme lists only 9 Lakshadweep schemes; the spec wants 10 and forbids invented ones. User's choice. |
| Gathering method | Counts and schemes were read from public pages in a normal browser. `scripts/fetch-schemes.ts` is kept, but myScheme returns 403 to headless Chromium. | No user-agent spoofing or private API use. |
| Scheme text language | Titles and summaries are English only on every locale, marked `lang="en"`. | myScheme publishes in English; machine-translating scheme names would misstate official titles. |
| Summaries | Written in our own words from each scheme's Details and Benefits sections. | Copyright, and the 2-line card limit. |
| Ministry field | The department named on the scheme page; "Government of <State>" where the page names none. | Never guess a department. |

Tamil Nadu (spec section 3.3) checked one by one on myScheme search:

| Spec scheme | Result | Shown instead |
|---|---|---|
| Pudhumai Penn | Found as "Moovalur Ramamirtham Ammaiyar Higher Education Assurance Scheme" | (kept, myScheme title) |
| Kalaignar Magalir Urimai Thittam | Not on myScheme | Amma Two Wheeler Scheme for Working Women |
| CMCHIS | Found as "Chief Minister’s Comprehensive Health Insurance Scheme - Tamil Nadu" | (kept, myScheme title) |
| Illam Thedi Kalvi | Not on myScheme | Pre-Matric Scholarship Scheme |
| Makkalai Thedi Maruthuvam | Not on myScheme | Chief Minister’s Girl Child Protection Scheme-II |
| Naan Mudhalvan | Not on myScheme | Msme Skill Training And Employment Scheme |
| Innisai Karangal (road accidents) | Not on myScheme | Accident Relief Scheme |
| Uzhavar Santhai & Crop Insurance | Not on myScheme (neither part) | Distribution of Certified Seeds-Oil Seeds |
| Dr. Dharmambal Widow Remarriage | Found as "...Widow Remarriage Assistance Scheme-I" | (kept, myScheme title) |
| Free Laptop Distribution | Not on myScheme | Unemployed Youth Employment Generation Programme |

**Impact on acceptance item 1:** PROMPT.md expects landing search to find "Naan Mudhalvan", but it is not on myScheme and cannot be shown without inventing it. **Resolved by R2 (P6):** the acceptance search term is now "Moovalur" (see the P6 section). Options considered: change that test term (for example to "Pudhumai Penn" via the scheme's alias, or "Moovalur").

## P4 decisions (2026-12-18)

| Topic | Decision | Reason |
|---|---|---|
| "Go to official UIDAI" target | Every one of the 23 inactive items links to `https://uidai.gov.in/` (new tab). | UIDAI's own per-service links currently point at `myaadhaarbeta.uidai.gov.in` and may move; the homepage is stable and was opened on 2026-12-18. |
| Link names | Each official link has an explicit accessible name, "Go to official UIDAI: <item> (opens in new tab)", starting with its visible text. | 23 links share one visible label; screen-reader users need to tell them apart (WCAG 2.4.4, 2.5.3). |
| Menu labels | Group and item labels are translated (hi, te), using आधार / ఆధార్; e-KYC, PVC, EID, SID and Virtual ID stay in Latin script. | They are generic actions, not brand names; unlike service names in P3. |
| Highlight | "Update Services" is highlighted with the site's `brand-50` background and a `brand-700` top border, not image 2's pink. | Keep the design system's palette. |
| Layout | 5 columns from 1280px, 2 at 768px, stacked on mobile. | Diagram wins: all 5 groups (spec.md had 2 columns). |

## P5 decisions (2026-12-18)

Sources, downloaded with the user's approval into a scratch folder and not committed: "List of Acceptable Documents for Enrolment and Update" (UIDAI, 22 pages, dated 2026-06) and the UIDAI Citizens Charter 2026 (30 pages). Section numbers below are the serial numbers in List IV ("for update of information in respect of Aadhaar Number Holder of any age"), printed on PDF pages 9 to 11.

| Topic | Decision | Reason |
|---|---|---|
| Fee badge | "₹ 75 Fee", unchanged. | Confirmed on the uidai.gov.in homepage on 2026-12-18. The Citizens Charter does not state fees for address update. |
| Time badge | Changed from "Up to 30 days" to "Up to 21 days" (hi: अधिकतम 21 दिन, te: గరిష్టంగా 21 రోజులు). | Citizens Charter section 6.4 (PDF pages 14 and 15), row "c. Address update": "Normally up to 21 days from the date of request", both at an enrolment centre and on the myAadhaar portal or app. 30 days appears there only for a major name change and for date of birth correction. The charter's wording is "normally", so the badge stays "Up to". |
| Passport | Kept. Label: "Valid Indian passport". | List IV, Sl. 1. |
| Bank statement | Kept as a type; label changed to "Bank account or credit card statement, with bank stamp and signature (not older than 3 months)". The spec's "Passbook ... with photograph and bank seal" is dropped from this item. | List IV, Sl. 16 (statement, not older than 3 months). A bank passbook is a separate row, Sl. 15, with no age limit. |
| Voter ID | Kept. Label: "Voter ID or e-Voter ID card (EPIC)". | List IV, Sl. 3. |
| Ration card | Kept. Label: "Ration or PDS photo card, or e-Ration card". | List IV, Sl. 2. The spec's "with applicant name and family address" is not in the official wording. |
| Utility bill | Kept. Label widened to "Electricity, water, gas, or telephone and broadband bill (not older than 3 months)". | List IV, Sl. 20, 21, 22 and 25, each "not older than 3 months". The spec named only electricity, piped gas and water. |
| Property tax | Kept. Label changed to "Property tax receipt (not older than 1 year)". | List IV, Sl. 23. The spec said "current financial year". |
| Rent agreement | Kept. Label changed to "Rent, lease, or leave and licence agreement (registered or unregistered)". | List IV, Sl. 24: "registered or unregistered rent, lease agreement or leave and licence agreement". The spec required registration. |
| Recency check scope | Unchanged: only bank statement and utility bill are checked for a date. | The plan fixes this. Note: property tax receipts also have an age limit (1 year) but it is not checked in this prototype. |
| Other accepted documents | Not added. | List IV has more address proofs (driving licence, MGNREGA job card, insurance policy and others). The spec and plan fix the 7 types the simulator understands; the page footnote says the list is based on UIDAI's list. |
| Option 2 contrast | Option 2 uses ink text (not the muted or brand colours), measured at 4.70:1 after the 0.6 opacity. | `opacity: 0.6` is required; the muted colours would fall below 4.5:1 once dimmed. |
| Upload flow copy | Step 1 asks only "Name as on Aadhaar" (free text, kept in memory) and "Document type". No Aadhaar number, OTP, phone or other identifier anywhere. | PROMPT.md section 3 and CLAUDE.md. |
| Processing time on the upload flow | The flow repeats no processing time; the Update Address page shows "Up to 21 days" (see "Time badge" above). Nothing uses 30 days. | Citizens Charter 2026, section 6.4. |
| Thresholds | `BLUR_MIN = 100` and `INK_MIN = 0.002` (unchanged from the placeholders). Measured: blur score of passing fixtures 1573.9 to 1972.9 (low-res 5396.1), blurry 1.1; ink ratio of signed fixtures 0.00899 to 0.00935, unsigned 0 (blurry 0.00108). Values are in `tests/fixtures/fixtures.md`. | The plan asked for the halfway point (787 and 0.0045). Both placeholders already separate every fixture with a wide margin, and the midpoints would reject softer real phone photos and thin real signatures. |
| Signature heuristic | Passes on a PDF signature field (`/FT /Sig`) or when at least 0.2% of the lower third of page 1 is saturated blue-to-violet ink. Black or very dark ink, a signature in the upper part of the page, or a stamp in blue can give the wrong answer. Labelled "Signature (heuristic)". | Pen-ink colour is the only cheap signal that works in the browser without a model. |
| Name match limit | The per-token match rejects initials ("A. Verma") and dropped middle names (a document for "Asha Verma" against "Asha Kumari Verma"). | A false "name does not match" is safer than accepting a different person. |
| US Letter scans | A US Letter scan at 150 DPI (1275 by 1650 px) fails the resolution check: the short edge passes, the long edge is below 1754 px. | The plan defines the pass rule as A4 at 150 DPI in either orientation. |
| Scanned PDFs | Page 1 of a scanned PDF is rasterised at 150 DPI, so its pixel size reflects the page size, not the resolution of the image inside. A low-resolution image embedded in a PDF is not caught by the DPI rule (the blur rule may still catch it). | pdf.js renders the page; reading the embedded image's own size is out of scope. |
| Text-layer PDFs | Page 1 of a PDF with a text layer is still rendered (150 DPI) to measure the ink ratio for the signature check. Its resolution check passes by rule. | Most real PDFs (and Chromium's) have no signature field, so without the render the signature check would always fail. |
| Property tax age | The 1-year limit on property tax receipts (UIDAI List IV, Sl. 23) is not enforced; the date check runs only for bank statements and utility bills. | The plan fixes the recency scope. |
| E2E clock | `tests/e2e/upload.spec.ts` pins the page clock with `page.clock.setFixedTime` to the fixtures' generation date plus 1 day (2026-12-19). | The good bill is dated 20 days and the old bill 5 months before generation; without the pin the recency results drift with the calendar. If the fixtures are regenerated, move `NOW`. |
| OCR assets per run | Every validation creates a new tesseract worker and loads the language data again (`cacheMethod: "none"`, the browser HTTP cache still applies). | Nothing is written to IndexedDB or any other storage. |
| Telugu OCR | Out of scope. OCR loads only the English and Hindi traineddata (eng+hin), so Telugu-script documents cannot be read. The step 1 hint asks for the name as printed on the document, in English if the document is in English (it no longer says "as on your Aadhaar card"). | The Aadhaar card prints the name in English and the regional script, while most bills are in English; a name typed in Telugu could never match. |
| Low-resolution reason wording | The headline stays spec-verbatim, "Image resolution below 300 DPI (illegible)". The second sentence now states the rule actually applied, "The minimum is 150 DPI and this scan is about {dpi} DPI." (hi and te say the same). | The old second sentence only gave the measured DPI, so a 140 DPI scan was told "below 300" while a 200 DPI scan passed, which read as a contradiction. The check itself is A4 at 150 DPI (see "US Letter scans"). |
| Rasterised PDF edge tolerance | A scanned PDF page rendered at 150 DPI passes the edge rule within 1% (1238 by 1754 px for a 594 by 842 pt page). Uploaded images keep the exact 1240 by 1754 px minimum. | A4 at 150 DPI lands exactly on the minimum, so a MediaBox of 595 by 842 or 594 by 841 pt failed by a pixel whatever the scan quality. |
| Two-digit years | Dates such as 28/11/26 and 28-NOV-26 are read as 2000 to 2099. | Common on Indian bills and bank statements; a proof of address must be recent, so a 1900s reading is never useful. |
| Read timeout reason | A validation that runs out of its 60 s budget says so (`readTimeout`) and suggests a faster connection, instead of the generic could-not-read reason. | The first run downloads about 8 MB of OCR engine and language data inside that budget. |

## P6 decisions: search (2026-12-18)

| Topic | Decision | Reason |
|---|---|---|
| Search acceptance example | Acceptance item 1 searches "Moovalur" instead of "Naan Mudhalvan". The search must also find "Aadhaar". | "Naan Mudhalvan" is not on myScheme. "Moovalur Ramamirtham Ammaiyar Higher Education Assurance Scheme" is in `data/schemes/tamil-nadu.json`. (R2) |
| Search scope | The index holds scheme titles, service names and category names only. The 24 Aadhaar menu items are not indexed. Category names are matched in the page language; scheme titles and service names stay English. (R3) | Matches the spec; the menu items are reachable from the Aadhaar page. |
| Result links | A service other than Aadhaar links to its category tab (`/services?category=<slug>`), never to a missing page. Scheme results open the myScheme page in a new tab. | No dead ends. |
| Result count | Announced through a polite `role="status"` region, formatted from an ICU plural message with `intl-messageformat` (already a dependency of next-intl, now listed in `package.json`). | Server components cannot pass a formatting function to a client component, so the raw ICU string is passed instead. |

## P6 decisions: security headers (2026-12-18)

| Topic | Decision | Reason |
|---|---|---|
| CSP approach | Option 1 of the open decision above: a nonce-based CSP. `proxy.ts` makes a fresh nonce per request (`lib/security/csp.ts`), puts the CSP on the request (Next stamps the nonce on its own scripts) and on the response. `app/[locale]/layout.tsx` calls `connection()`, so every locale page now renders per request: `/[locale]`, `/schemes`, `/schemes/central`, `/schemes/state/[slug]`, `/services`, `/services/aadhaar`, `/update-address` and `/upload` are all dynamic (no SSG). `global-not-found` was already per request. (R1) | Next's documented pattern; a real `script-src` with no `'unsafe-inline'`. Cost: no static pages, every request renders on the server. Reverting to option 3 is a one-line CSP change plus removing `connection()`. |
| Page policy | `default-src 'self'; script-src 'self' 'nonce-…' 'strict-dynamic' 'wasm-unsafe-eval'; style-src 'self' 'nonce-…'; worker-src 'self' blob:; connect-src 'self'; img-src 'self' blob: data:; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`. Development adds `'unsafe-eval'` to `script-src` and uses `style-src 'self' 'unsafe-inline'` (no nonce). | Covers P5 (pdf.js and tesseract wasm and workers, all self-hosted). `style-src` stays nonce-based: the server HTML carries no inline `style` attributes, and client-side style changes go through the CSSOM, which the CSP does not restrict. No `style-src-attr` exception was needed. In development, Next's dev overlay injects `<style>` tags without a nonce (35 violations per page in a dev run), and browsers ignore `'unsafe-inline'` when a nonce is present, so only the dev policy drops the style nonce. |
| Unknown locale or state under per-request rendering | `proxy.ts` rewrites a URL with an unsupported locale (`/fr`, `/fr/services`) or an unknown state (`/en/schemes/state/goa`) to `/_/_unmatched`, a path no route can match, so Next serves `app/global-not-found.tsx` with a 404 at the same URL (localized when the locale is supported). A dotted first segment (`/fr.x/services`) counts as an unknown locale. The check is `lib/routing/unknown-params.ts`; its `GUARDED_DYNAMIC_ROUTES` list is compared by a unit test with the dynamic folders under `app/`, so a new dynamic segment fails CI until it is guarded. The proxy matcher skips only `/_next/static/`, `/_next/image`, `/_next/webpack-hmr`, `/vendor/` and `/favicon.ico` (changed from `/_next/`, `/api/` and `/_vercel/` by the security review, L2), not every path with a dot, so dotted URLs (`/en/schemes/state/goa.x`, `/en/nope.txt`) still get the CSP and the guard. A client-sent `x-next-intl-locale` header is dropped, so the 404 language comes from the URL only. `dynamicParams = false` and `generateStaticParams` stay. | Once the pages render per request, `dynamicParams = false` makes Next call notFound() inside `app/[locale]`, which it cannot server-render: `/fr/services` fell back to Next's bare default 404 and `/en/schemes/state/goa` returned 500. |
| zod without eval | Schema modules import `z` from `lib/data/zod.ts`, which sets `z.config({ jitless: true })`. | zod 4 probes for eval with `Function("")` the first time it parses an object; under the CSP that probe was reported as a `script-src` violation on `/services`. Jitless mode parses the same way without generated code. |
| Worker policy | Files under `/vendor` are sent with their own CSP: `default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; worker-src 'self' blob:`. | A dedicated worker started from a same-origin URL runs under the CSP of its own script response, not the page's, and `/vendor` files never pass through `proxy.ts`. Without this the pdf.js and tesseract workers ran with no policy. Under it, OCR of a scanned PDF still passes with zero violations: tesseract's `new Function` fallbacks are only reached when `globalThis` or `this` is missing, which does not happen in a classic worker. |
| Static headers | `next.config.ts` sends `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()` and `Cross-Origin-Opener-Policy: same-origin` on every response, plus `Cross-Origin-Resource-Policy: same-origin` on `/vendor`. `interest-cohort=()` was removed again by the security review: Chrome warns about it on every page and the FLoC feature it targeted no longer exists. | Plan Task 4. |
| No long cache on /vendor | `/vendor` keeps Next's default `Cache-Control: public, max-age=0`. | `scripts/copy-vendor-assets.mjs` keeps fixed file names (`worker.min.js`, `tesseract-core*.wasm.js`, `pdf.worker.min.mjs`) across library upgrades, so an immutable cache would serve a stale worker after an upgrade. |

## Security

The P6 security review, its findings and their status are in [`docs/security-review.md`](security-review.md). Changes it made to the behaviour above: `alternateLinks: false` in `i18n/routing.ts` (no hreflang `Link` header), `poweredByHeader: false`, no `interest-cohort` in `Permissions-Policy`, and the narrower proxy matcher.
