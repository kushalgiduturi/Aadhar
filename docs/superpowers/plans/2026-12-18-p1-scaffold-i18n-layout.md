# P1: Scaffold, i18n and Global Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A running Next.js 16 app with en/hi/te locale routing and the global layout (tricolor strip, header with logo and language switcher, academic notice, breadcrumbs, footer), covered by unit and E2E smoke tests.

**Architecture:** App Router with a single `[locale]` segment that is the root layout. next-intl 4 provides routing (`proxy.ts`), messages and locale-aware `Link`. Layout pieces are small server components; only the language switcher is a client component.

**Tech Stack:** Next.js 16.5, React 19, TypeScript strict, Tailwind CSS 4, shadcn/ui (init only), lucide-react, next-intl 4.17, Vitest 4 + Testing Library + jsdom, Playwright 1.66 + @axe-core/playwright 4.14.

**Spec:** `PROMPT.md` Part B sections 3 (Global layout), 6, 7; `docs/design-system.md`; `CLAUDE.md`.

## Global Constraints

- Portal title: "Citizen Services Portal (Academic Prototype)".
- Notice text (en, not dismissible): "Academic prototype. Not an official Government of India website. For real services use the official portals linked on each page."
- Tricolor: Saffron #FF9933, White #FFFFFF, Green #128807. Decorative only, `aria-hidden`.
- Languages: English, हिंदी, తెలుగు. Locales `en`, `hi`, `te`; default `en`; prefix always (`/` redirects to `/en`).
- Fonts: Noto Sans, Noto Sans Devanagari, Noto Sans Telugu via `next/font/google`.
- External links: `target="_blank"`, `rel="noopener noreferrer"`, lucide `ExternalLink` icon, visually hidden "(opens in new tab)".
- Footer links: https://india.gov.in/, https://www.myscheme.gov.in/search, https://web.umang.gov.in/landing/services.
- No emblem or official logos, no cookies, no analytics, no em dashes in copy.
- Color tokens exactly as in `docs/design-system.md` section 1.

## Review Focus

1. Unknown locale such as `/fr/services` must give a 404, not crash or fall back silently. (Task 2, E2E test)
2. Switching language on an inner page keeps the same path and query, e.g. `/en/services?category=transport` to `/hi/services?category=transport`. (Task 3, E2E test)
3. `<html lang>` must match the active locale so screen readers and the `:lang()` font stack work. (Task 2, E2E test)
4. At 360px wide the header (logo, long title, switcher) must not cause horizontal scroll. (Task 3, E2E test)
5. Hindi and Telugu dictionaries drifting from English (missing key shows a raw key in UI). (Task 2, unit test)

---

### Task 1: Scaffold the app and test tooling

**Files:**
- Create (via create-next-app in scratchpad, then copied in): `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `postcss.config.mjs`, `app/globals.css`, `public/*`
- Create: `vitest.config.mts`, `vitest.setup.ts`, `playwright.config.ts`, `components.json` (shadcn init), `lib/utils.ts` (shadcn `cn`)
- Test: `tests/unit/smoke.test.ts`

**Interfaces:**
- Produces: npm scripts `dev`, `build`, `start`, `lint`, `test` (`vitest run`), `test:watch`, `test:e2e` (`playwright test`); `cn(...classes)` in `lib/utils.ts`; path alias `@/*` to repo root.

- [ ] **Step 1:** Run `npx create-next-app@latest scaffold --ts --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-npm --yes` in the scratchpad. Copy everything except `node_modules`, `.git`, `README.md` into the repo. Merge `.gitignore` entries.
- [ ] **Step 2:** In `tsconfig.json` keep `strict: true` and add `"noUncheckedIndexedAccess": true`. Exclude `tests/e2e` from Vitest.
- [ ] **Step 3:** `npm i lucide-react next-intl zod` and `npm i -D vitest @vitejs/plugin-react vite-tsconfig-paths jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event @playwright/test @axe-core/playwright`. Run `npx playwright install chromium`.
- [ ] **Step 4:** `npx shadcn@latest init` (base color neutral, CSS variables on). Components are added in later phases as needed.
- [ ] **Step 5:** Vitest config: environment `jsdom`, setup file imports `@testing-library/jest-dom/vitest`, include `tests/unit/**/*.test.{ts,tsx}`.
- [ ] **Step 6:** Playwright config: `testDir: tests/e2e`, `webServer: { command: "npm run build && npm run start -- -p 3100", url: "http://localhost:3100/en", reuseExistingServer: !process.env.CI, timeout: 180000 }`, `baseURL` http://localhost:3100, projects: chromium desktop 1280x800 and chromium mobile 360x740.
- [ ] **Step 7:** Write `tests/unit/smoke.test.ts` asserting `cn("a", false && "b", "c") === "a c"`. Run `npm test`. Expected: 1 passed.
- [ ] **Step 8:** `npm run lint` and `npm run build`. Expected: both succeed.
- [ ] **Step 9:** Commit `chore: scaffold Next.js 16 app with Vitest, Playwright, shadcn`. Task Master: set task 2 done.

### Task 2: i18n with next-intl (en, hi, te)

**Files:**
- Create: `i18n/routing.ts`, `i18n/request.ts`, `i18n/navigation.ts`, `proxy.ts`, `messages/en.json`, `messages/hi.json`, `messages/te.json`, `app/[locale]/layout.tsx`, `app/[locale]/page.tsx` (placeholder), `app/[locale]/not-found.tsx`, `app/[locale]/[...rest]/page.tsx` (calls `notFound()`)
- Modify: `next.config.ts` (wrap with `createNextIntlPlugin()`), `app/globals.css` (tokens, font stacks)
- Delete: `app/layout.tsx`, `app/page.tsx` from scaffold
- Test: `tests/unit/messages.test.ts`, `tests/e2e/i18n.spec.ts`

**Interfaces:**
- Produces: `routing` (`locales: ["en","hi","te"] as const`, `defaultLocale: "en"`, `localePrefix: "always"`); type `Locale = (typeof routing.locales)[number]`; `Link`, `redirect`, `usePathname`, `useRouter`, `getPathname` from `@/i18n/navigation`; message namespaces `meta`, `nav`, `header`, `notice`, `breadcrumbs`, `footer`, `common`, `landing` (P1 keys only; later phases add namespaces in all three files).
- `proxy.ts`: `export default createMiddleware(routing)`; matcher `['/((?!api|_next|_vercel|.*\\..*).*)']`.

- [ ] **Step 1: Write the failing test** `tests/unit/messages.test.ts`:
  - `flattenKeys(hi)` equals `flattenKeys(en)` and same for `te` (helper in the test file, sorted dotted keys).
  - No value in any locale is an empty string.
  - No value in any locale contains "—" (em dash).
  - `en.header.title === "Citizen Services Portal (Academic Prototype)"`.
  - `en.notice.text` equals the Global Constraints notice text exactly.
- [ ] **Step 2:** Run `npm test -- messages`. Expected: FAIL (cannot find `messages/en.json`).
- [ ] **Step 3:** Write the three dictionaries. Hindi and Telugu are real translations of every key (title, notice, nav labels Home / Schemes / Services, footer headings and accessibility statement, breadcrumb "Home", language switcher label "Language", skip link "Skip to main content", 404 copy).
- [ ] **Step 4:** Run `npm test -- messages`. Expected: PASS.
- [ ] **Step 5:** Implement routing, request config (pattern: `hasLocale(routing.locales, requested) ? requested : routing.defaultLocale`, messages via dynamic import of `../messages/${locale}.json`), navigation, proxy, plugin in `next.config.ts`.
- [ ] **Step 6:** `app/[locale]/layout.tsx`: `generateStaticParams` returns all locales; validate with `hasLocale` else `notFound()`; `setRequestLocale(locale)`; `<html lang={locale}>`; load the three Noto fonts as CSS variables `--font-latin`, `--font-deva`, `--font-telu` on `<html>`; `generateMetadata` title from `meta.title`. Wrap children in `NextIntlClientProvider`.
- [ ] **Step 7:** `globals.css`: Tailwind `@theme` tokens from design-system section 1 (`--color-brand-900` ... `--color-warning-bg`), body font `var(--font-latin)`, `:lang(hi)` uses `var(--font-deva), var(--font-latin)`, `:lang(te)` uses `var(--font-telu), var(--font-latin)`, `line-height` +0.05 for those, `prefers-reduced-motion` block disabling transitions and animations.
- [ ] **Step 8: Write E2E** `tests/e2e/i18n.spec.ts`:
  - `GET /` ends at `/en`.
  - `/hi` has `html[lang="hi"]` and `/te` has `html[lang="te"]`.
  - `/fr/services` returns status 404.
  - `/en/does-not-exist` shows the localized not-found heading.
- [ ] **Step 9:** Run `npm run test:e2e -- i18n`. Expected: all pass on both projects.
- [ ] **Step 10:** Commit `feat(i18n): next-intl routing with en, hi, te`. Task Master: set task 3 done.

### Task 3: Global layout components

**Files:**
- Create: `components/layout/tricolor-strip.tsx`, `components/layout/site-logo.tsx`, `components/layout/site-header.tsx`, `components/layout/language-switcher.tsx` (`"use client"`), `components/layout/notice-banner.tsx`, `components/layout/site-footer.tsx`, `components/layout/skip-link.tsx`, `components/ui/breadcrumbs.tsx`, `components/ui/external-link.tsx`
- Modify: `app/[locale]/layout.tsx` (compose: SkipLink, TricolorStrip, SiteHeader, NoticeBanner, `<main id="main">`, SiteFooter)
- Test: `tests/unit/external-link.test.tsx`, `tests/unit/breadcrumbs.test.tsx`, `tests/unit/notice-banner.test.tsx`, `tests/e2e/layout.spec.ts`

**Interfaces:**
- Consumes: `Link`, `usePathname`, `useRouter` from `@/i18n/navigation`; `routing.locales`.
- Produces:
  - `ExternalLink({ href: string; children: ReactNode; className?: string; newTabLabel: string })`; renders `<a>` with `target="_blank"` and `rel="noopener noreferrer"`, `ExternalLink` icon `aria-hidden`, and `<span class="sr-only">{newTabLabel}</span>`.
  - `Breadcrumbs({ items: { label: string; href?: string }[]; ariaLabel: string })`; renders `<nav aria-label={ariaLabel}><ol>`; the last item has no link and `aria-current="page"`. Later phases pass items from each page.
  - `NoticeBanner({ text: string })`; `role="note"`, no button.
  - `SiteLogo()`: inline SVG "CS" monogram in a rounded square, brand-700, `aria-hidden`, beside the visible title.
  - `LanguageSwitcher()`: native `<select>` with label, options `en` "English", `hi` "हिंदी" (`lang="hi"`), `te` "తెలుగు" (`lang="te"`); on change `router.replace({ pathname, query }, { locale })` keeping current search params.

- [ ] **Step 1: Write failing unit tests:**
  - external-link: anchor has `target="_blank"`, `rel="noopener noreferrer"`, `href` as given, and text contains the `newTabLabel`.
  - breadcrumbs: with items Home(/), Services(/services), Aadhaar; `nav` has `aria-label`; 2 links; last item text "Aadhaar" has `aria-current="page"` and is not a link.
  - notice-banner: element with role `note` contains the text; `queryByRole("button")` is null.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL (modules not found).
- [ ] **Step 3:** Implement the three components. Breadcrumbs use plain `next/link` paths given by callers (callers pass locale-prefixed hrefs via `getPathname`), keeping the component free of i18n context for testing.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Implement TricolorStrip (3 equal bands, 4px total, `aria-hidden`), SiteLogo, SiteHeader (logo + title linking to `/`, switcher; wraps on narrow screens), LanguageSwitcher, SkipLink (visible on focus), SiteFooter (three ExternalLinks to the reference portals, accessibility statement paragraph, disclaimer paragraph). Focus style: `focus-visible:outline-2 outline-offset-2 outline-brand-700` on every interactive element.
- [ ] **Step 6:** Compose them in `app/[locale]/layout.tsx`. Placeholder `app/[locale]/page.tsx` renders an `<h1>` from `landing.heading` only (P2/P6 fill it).
- [ ] **Step 7: Write E2E** `tests/e2e/layout.spec.ts`:
  - `/en` shows the title text, the notice text, and 3 footer links each with `target="_blank"` and `rel="noopener noreferrer"`.
  - Selecting हिंदी on `/en/services?category=transport` navigates to `/hi/services?category=transport` (route may 404 until P3; assert URL only) and on `/en` changes the `h1` to the Hindi heading.
  - At 360px, `document.documentElement.scrollWidth <= 360`.
  - Tab from page start: first focus is the skip link.
  - axe (`@axe-core/playwright`, tags wcag2a, wcag2aa, wcag21a, wcag21aa) on `/en`, `/hi`, `/te`: zero violations with impact serious or critical.
- [ ] **Step 8:** Run `npm run test:e2e`. Expected: all pass on both projects.
- [ ] **Step 9:** `npm run lint`, `npm test`, `npm run build`. Expected: all succeed.
- [ ] **Step 10:** Commit `feat(layout): header, notice, breadcrumbs, footer, language switcher`. Task Master: set task 4 done.

### Phase gate (after Task 3)

- [ ] `superpowers:requesting-code-review` on the P1 diff; fix findings.
- [ ] `superpowers:verification-before-completion`: re-run lint, unit, E2E, build and read the output.
- [ ] Update `CLAUDE.md` commands if anything changed. Commit.
