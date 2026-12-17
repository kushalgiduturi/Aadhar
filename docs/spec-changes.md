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

- [ ] Update Address fee (spec: Rs 75) and SLA (spec: up to 30 days) against uidai.gov.in
- [ ] PoA document list against UIDAI's current supporting documents list
- [ ] Tamil Nadu schemes: each of the 10 verified on myscheme; replacements listed here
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
