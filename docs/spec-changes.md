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

- [ ] Update Address fee (spec: Rs 75) and SLA (spec: up to 30 days) against uidai.gov.in. Fee confirmed: uidai.gov.in homepage showed "Address Update ... ₹75 fee" on 2026-12-18; SLA still to verify in P5.
- [ ] PoA document list against UIDAI's current supporting documents list
- [x] Tamil Nadu schemes: each of the 10 verified on myscheme; replacements listed in "P2 data decisions"
      (watch: "Innisai Karangal", "Uzhavar Santhai & Crop Insurance Assistance" is two things)

## P1 decisions (2026-12-18)

| Topic | Decision | Reason |
|---|---|---|
| Deploy target | Vercel (Node server). Static export is not possible. | `proxy.ts` (locale routing) and the server-rendered 404 need a server. |
| Cache Components | Off (`cacheComponents`, `partialPrefetching` removed from the scaffold) | Under it, request-time 404s stream an empty 200 shell, and its resume scripts complicate a strict CSP. Locale pages stay static (SSG). |
| 404 handling | Every dynamic segment sets `dynamicParams = false`; unknown URLs reach `app/global-not-found.tsx`, which is server-rendered and localized from next-intl's `x-next-intl-locale` header. | Next 16 cannot server-render a segment `not-found.tsx` under a dynamic root layout (`app/[locale]`). |
| Language switcher | Three links (English, हिंदी, తెలుగు) instead of a select. | A select that navigates on change fails WCAG 3.2.2 On Input. |
| Cookies | `localeCookie: false`, `localeDetection: false`. `/` always goes to `/en`. | Project rule: no cookies. |

### Open decision for P6: Content Security Policy

App Router pages always carry inline bootstrap scripts (`self.__next_f.push(...)`), so `script-src 'self'` alone breaks hydration. Options, to choose in P6:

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

**Impact on acceptance item 1:** PROMPT.md expects landing search to find "Naan Mudhalvan", but it is not on myScheme and cannot be shown without inventing it. P6 needs a decision: change that test term (for example to "Pudhumai Penn" via the scheme's alias, or "Moovalur").

## P4 decisions (2026-12-18)

| Topic | Decision | Reason |
|---|---|---|
| "Go to official UIDAI" target | Every one of the 23 inactive items links to `https://uidai.gov.in/` (new tab). | UIDAI's own per-service links currently point at `myaadhaarbeta.uidai.gov.in` and may move; the homepage is stable and was opened on 2026-12-18. |
| Link names | Each official link has an explicit accessible name, "Go to official UIDAI: <item> (opens in new tab)", starting with its visible text. | 23 links share one visible label; screen-reader users need to tell them apart (WCAG 2.4.4, 2.5.3). |
| Menu labels | Group and item labels are translated (hi, te), using आधार / ఆధార్; e-KYC, PVC, EID, SID and Virtual ID stay in Latin script. | They are generic actions, not brand names; unlike service names in P3. |
| Highlight | "Update Services" is highlighted with the site's `brand-50` background and a `brand-700` top border, not image 2's pink. | Keep the design system's palette. |
| Layout | 5 columns from 1280px, 2 at 768px, stacked on mobile. | Diagram wins: all 5 groups (spec.md had 2 columns). |
