# Citizen Services Portal (Academic Prototype)

Simulated Indian government schemes and services portal with one working flow:
Services > Utility & Bill Payments > Aadhaar > Update Services > Update Address > upload PoA >
client-side simulated validation > pass/fail.

Sources of truth: `docs/spec.md` (from the docx), `reference/*.png|jpg`, `PROMPT.md` Part B.
Where docx and the hand-drawn diagram disagree, the diagram wins (see PROMPT.md section 2).
Deviations from the spec are logged in `docs/spec-changes.md`.

## Stack

- Next.js (App Router) + TypeScript strict + Tailwind CSS + shadcn/ui + lucide-react
- next-intl (en, hi, te), Fuse.js search, zod for data validation
- pdf.js + tesseract.js (self-hosted worker, wasm, eng+hin traineddata in /public), lazy loaded
- Vitest (unit), Playwright + @axe-core/playwright (E2E)
- No backend, no database, no analytics, no cookies

## Folder map

```
app/[locale]/...            routes (see .taskmaster/docs/prd.txt for the route map)
components/                 small presentational components
lib/validation/             pure validation engine (TDD)
lib/data/                   data loaders + zod schemas
data/schemes/*.json         one file per state/UT + central, with fetchedAt
data/services.ts            categories, utility cards, aadhaar menu
messages/{en,hi,te}.json    i18n dictionaries
scripts/fetch-schemes.ts    one-off scheme data gatherer
tests/unit, tests/e2e, tests/fixtures
docs/                       spec.md, design-system.md, spec-changes.md
```

## Commands

```
npm run dev          # dev server
npm run build        # production build
npm test             # vitest
npm run test:e2e     # playwright
npm run lint
npx tsx scripts/fetch-schemes.ts
```

## Rules

- WCAG 2.1 AA: keyboard nav, visible focus, aria-disabled on disabled cards, alt text,
  contrast >= 4.5:1, respect prefers-reduced-motion. axe on every route.
- Responsive at 360, 768, 1280, 1920. Utility grid 6 cols desktop, 2 cols mobile.
- No official emblems, logos or "Government of India" branding claims.
- Never ask for Aadhaar number, OTP, phone, or any real identifier.
- Uploaded files never leave the browser: no upload, storage, logging or network send.
- No personal data collection, no analytics, no cookies.
- Every external link: new tab, rel="noopener noreferrer", external-link icon.
- No em dashes in UI copy or docs.
- Keep components small; one data file per state; no hard-coded counts in JSX.
- No invented schemes: every scheme has a working myscheme.gov.in URL.
- TDD for logic (loaders, guards, file validator, validation engine).
- Commit after every completed task.
- Every dynamic route segment exports `dynamicParams = false` plus `generateStaticParams`; never call `notFound()` for unknown slugs (Next 16 cannot server-render it under `app/[locale]`). Unknown URLs reach `app/global-not-found.tsx` through the proxy guard (`lib/routing/unknown-params.ts`): every new dynamic segment must be added to `GUARDS` there, or an unknown value returns 500 (a unit test enforces it).
- cacheComponents stays off (see docs/spec-changes.md, P1 decisions).
- Locale routing: Next 16 uses `proxy.ts` (not middleware.ts). next-intl reads the locale via `next/root-params`.
- use context7 for library docs (Next.js, Tailwind, shadcn/ui, pdf.js, tesseract.js, Playwright).
