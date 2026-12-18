# P4 Aadhaar services menu Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build `/services/aadhaar`: all 5 UIDAI service groups with 24 items, the "Update Services" group highlighted, and only "Update Address" active. The other 23 items are "Coming Soon", and each has a "Go to official UIDAI" link.

**Architecture:**
- The menu data lives in `data/services.ts`, as CLAUDE.md's folder map says. It is validated by zod in `lib/data/aadhaar-schema.ts`.
- The item and group labels are translated (they are generic action names, not proper nouns), unlike service names in P3.
- The page is a static server component. It has no client state.

**Tech Stack:** Next.js 16.5 App Router, next-intl 4, zod 4, Tailwind 4, lucide-react, Vitest + Testing Library, Playwright + axe.

**Spec:** `PROMPT.md` Part B `/services/aadhaar` and section 8 acceptance item 4 ("Aadhaar page shows 5 groups / 24 items total; only Update Address is enabled"). Also `docs/spec.md` section 6, `reference/02-uidai-services-menu.png` and `docs/spec-changes.md` (the diagram wins: all 5 groups, not the docx's 2 columns).

**Task Master mapping:** Tasks 1 and 2 together complete TM 10.

## Global Constraints

- **Groups and items, in this exact order (24 items):**
  1. **Plan Enrolment:** Book an Appointment, Locate Enrolment Centre
  2. **Update Services:** Update Address, Update Biometrics, Update Date of Birth, Update Documents, Update Email, Update Mobile Number, Update Name, Report Death for Deactivation of Aadhaar
  3. **Get Aadhaar:** Download Aadhaar, Download Offline e-KYC, Order Aadhaar PVC Card, Retrieve Aadhaar Number / EID / SID
  4. **Keep Aadhaar Secure:** Download Masked Aadhaar, Generate / Retrieve Virtual ID, Lock / Unlock Aadhaar, Lock / Unlock Biometrics
  5. **Check Status:** Check Aadhaar PVC Card Order Status, Check Aadhaar Status, Check Bank Seeding Status, Check Email / Mobile Link, Check Enrolment / Update Status, Check Grievance / Feedback Status
- **Only "Update Address" is active.** It links to `/services/aadhaar/update-address`, built in P5; until then it lands on the global 404.
- **The other 23 items:** each shows a "Coming Soon" badge inside a `<div aria-disabled="true">`. Next to that div (a sibling, not a child) is an `ExternalLink` to `https://uidai.gov.in/` with visible text "Go to official UIDAI" and an sr-only suffix naming the item.
  - This gives each link a unique name and passes label-in-name.
  - The single URL is a ruling: UIDAI's deep links currently point at `myaadhaarbeta.uidai.gov.in` and may move, while the homepage is stable and was verified on 2026-12-18.
- **Update Biometrics** also shows "Requires in-person visit".
- **Highlighted group:** "Update Services" gets a `brand-50` background and a `brand-700` top border, not image 2's pink. It also carries `data-highlight="true"`.
- **Layout:**
  - 1 column at 360px, 2 at 768px, 5 at 1280px and above
  - group headings are h2, below the page h1
  - each item has a lucide icon (`aria-hidden`); no UIDAI logo or emblem
- **Breadcrumbs:** Home > Services > Aadhaar, with locale-prefixed hrefs.
- No em dashes. WCAG 2.1 AA, with axe finding zero serious or critical issues. No page-level horizontal scroll at 360px in en, hi and te.

## Review Focus

1. **A screen-reader user on a disabled item** must hear the item name and "Coming Soon", and still be able to reach its official-UIDAI link. That link must be outside the `aria-disabled` element, so it is not announced as disabled.
2. **23 links with the same visible text:** each must have a unique accessible name that starts with the visible text.
3. **Long Telugu or Hindi item labels** (for example "Report Death for Deactivation of Aadhaar") in a 5-column layout and at 360px: they must wrap without overflowing.
4. **The Aadhaar card on `/services`** must actually lead here in every locale, and the breadcrumbs must lead back.
5. **Data drift:** any change that adds a second active item, or moves an item between groups, must fail a test.

---

### Task 1: Aadhaar menu data (TM 10, data)

**Files:**
- Create: `lib/data/aadhaar-schema.ts`
- Modify:
  - `data/services.ts` (add `AADHAAR_GROUPS`)
  - `messages/{en,hi,te}.json` (add `aadhaar.groups.<id>` and `aadhaar.items.<id>`)
- Test: `tests/unit/aadhaar-data.test.ts`

**Interfaces:**
- Produces in `lib/data/aadhaar-schema.ts`:
  - `AADHAAR_GROUP_IDS = ["plan-enrolment", "update-services", "get-aadhaar", "keep-secure", "check-status"] as const`, and `type AadhaarGroupId`
  - `AADHAAR_ITEM_IDS`, a readonly tuple of all 24 kebab-case ids in order:
    - `book-appointment`, `locate-centre`
    - `update-address`, `update-biometrics`, `update-dob`, `update-documents`, `update-email`, `update-mobile`, `update-name`, `report-death`
    - `download-aadhaar`, `download-ekyc`, `order-pvc`, `retrieve-uid`
    - `download-masked`, `virtual-id`, `lock-aadhaar`, `lock-biometrics`
    - `check-pvc-status`, `check-aadhaar-status`, `check-bank-seeding`, `check-email-mobile`, `check-update-status`, `check-grievance`
  - `type AadhaarItemId`
  - `aadhaarItemSchema`: `{ id: AadhaarItemId, href?: "/services/aadhaar/update-address", officialUrl?: "https://uidai.gov.in/", inPerson?: true }`. The rule "exactly one of `href` or `officialUrl`" is enforced with `.refine`.
  - `aadhaarGroupSchema`: `{ id: AadhaarGroupId, highlight: boolean, items: AadhaarItem[] }`
  - Types `AadhaarItem` and `AadhaarGroup`
- Produces in `data/services.ts`: `AADHAAR_GROUPS: AadhaarGroup[]`, parsed with zod at module scope.

- [ ] **Step 1: Write the failing test** `tests/unit/aadhaar-data.test.ts`:
  - Group ids equal `AADHAAR_GROUP_IDS`. Item ids, flattened, equal `AADHAAR_ITEM_IDS`.
  - Item counts per group are `[2, 8, 4, 4, 6]`, for 24 in total.
  - The English labels of the items, mapped through `messages/en.json` `aadhaar.items`, equal the Global Constraints names exactly, in order. Type the list into the test.
  - Exactly one item has `href`: `update-address`, with `href` `/services/aadhaar/update-address`. The other 23 have `officialUrl` `https://uidai.gov.in/` and no `href`.
  - Only `update-biometrics` has `inPerson`, and only `update-services` has `highlight: true`.
  - `aadhaarItemSchema` rejects an item with both `href` and `officialUrl`, and an item with neither.
  - Every group id and item id has a non-empty label in `en`, `hi` and `te`.
- [ ] **Step 2: Run the test and confirm it fails.** Run `npx vitest run tests/unit/aadhaar-data.test.ts`. Expected: FAIL, because the module cannot be resolved.
- [ ] **Step 3: Implement** the schema, the data and the labels in all 3 languages. Hindi and Telugu use the wording UIDAI uses in its own Hindi and Telugu interfaces where known. Otherwise use plain translations, keeping "Aadhaar", "e-KYC", "PVC", "EID", "SID" and "Virtual ID" in Latin script.
- [ ] **Step 4: Run the tests and confirm they pass.** Run `npx vitest run tests/unit/aadhaar-data.test.ts`, then `npm test`. Expected: all green, including key parity.
- [ ] **Step 5: Commit** with message `feat(data): Aadhaar services menu, 5 groups and 24 items`.

### Task 2: Aadhaar menu page (TM 10, UI)

**Files:**
- Create:
  - `components/aadhaar/item-icons.ts`
  - `components/aadhaar/menu-item.tsx`
  - `components/aadhaar/menu-group.tsx`
  - `app/[locale]/services/aadhaar/page.tsx`
- Modify: `messages/{en,hi,te}.json` (`aadhaar.heading`, `aadhaar.intro`, `aadhaar.officialLink`, `aadhaar.inPerson`; reuse `services.comingSoon` and `common.newTab`)
- Test: `tests/unit/menu-item.test.tsx`, `tests/e2e/aadhaar.spec.ts`

**Interfaces:**
- Consumes: `AADHAAR_GROUPS` and the types (Task 1), `ExternalLink`, `PageShell` (P2), `Link` and `getPathname` from `@/i18n/navigation`.
- Produces:
  - `ITEM_ICONS: Record<AadhaarItemId, LucideIcon>`. The exhaustive `Record` makes a missing icon a type error.
  - `MenuItem({ item: AadhaarItem, label: string, comingSoonLabel: string, officialLinkLabel: string, newTabLabel: string, inPersonLabel: string })`
    - Active item: one next-intl `Link` with the icon and the label, styled as a primary row.
    - Disabled item:
      - `<div aria-disabled="true">` holding the icon, the label (`ink-disabled`), the "Coming Soon" badge, and the in-person note when `inPerson` is set
      - followed by a sibling `ExternalLink` whose children are `officialLinkLabel` plus `<span className="sr-only">: {label}</span>`
  - `MenuGroup({ title: string, highlight: boolean, children })`
    - renders `<section aria-labelledby>` with an h2
    - when highlighted, adds `data-highlight="true"` and the highlight styles
- English copy:
  - heading: "Aadhaar Services"
  - intro: "Simulated UIDAI services menu. Only Update Address works in this prototype; other services link to the official UIDAI website."
  - officialLink: "Go to official UIDAI"
  - inPerson: "Requires in-person visit"

- [ ] **Step 1: Write the failing unit test** `tests/unit/menu-item.test.tsx`. Mock `Link` as `<a>`, as in P3.
  - Active `update-address`: one link with `href` `/services/aadhaar/update-address`, and no "Coming Soon".
  - Disabled `update-biometrics` with `inPerson`:
    - "Coming Soon" and "Requires in-person visit" are visible
    - the `aria-disabled` element contains the label but no link
    - exactly one link, with accessible name `Go to official UIDAI: Update Biometrics (opens in new tab)`, `href` `https://uidai.gov.in/`, `target="_blank"` and `rel="noopener noreferrer"`
    - that link is not a descendant of the `aria-disabled` element
  - All icons are `aria-hidden`.
- [ ] **Step 2: Run the unit test and confirm it fails.** Run `npx vitest run tests/unit/menu-item.test.tsx`. Expected: FAIL, because the module cannot be resolved.
- [ ] **Step 3: Implement** `ITEM_ICONS`, `MenuItem` and `MenuGroup`.
- [ ] **Step 4: Run the unit test and confirm it passes.** Run `npx vitest run tests/unit/menu-item.test.tsx`. Expected: PASS.
- [ ] **Step 5: Write the failing e2e test** `tests/e2e/aadhaar.spec.ts`. Expected values come from `AADHAAR_GROUPS` and `messages/en.json`.
  - On `/en/services/aadhaar`:
    - `main h2` texts equal the 5 group labels in order, and `main li` count is 24
    - `main section[data-highlight="true"]` is the single "Update Services" section
    - exactly 1 internal link inside the groups, "Update Address", with `href` ending `/en/services/aadhaar/update-address`
    - 23 `[aria-disabled="true"]` elements, each containing "Coming Soon"
    - 23 links named `^Go to official UIDAI: `, each with `target="_blank"`, `rel="noopener noreferrer"` and `href` `https://uidai.gov.in/`, and all 23 names unique
    - "Requires in-person visit" appears exactly once, inside the Update Biometrics item
  - From `/en/services`, clicking the Aadhaar card leads to `/en/services/aadhaar`. From `/hi/services`, it leads to `/hi/services/aadhaar`.
  - On `/te/services/aadhaar`, the breadcrumb links are `/te` and `/te/services`.
  - At 1280px, the 5 group sections share the same `top` (5 columns). At 360px, each section starts below the previous one.
  - At 360px, `/en`, `/hi` and `/te/services/aadhaar` have no page-level horizontal overflow, and no `li` child overflows its `li`.
  - axe finds zero serious or critical issues on `/en/services/aadhaar`, `/hi/services/aadhaar` and `/te/services/aadhaar`.
- [ ] **Step 6: Run the e2e test and confirm it fails.** Run `npx playwright test tests/e2e/aadhaar.spec.ts --project=desktop`. Expected: FAIL, because the route 404s.
- [ ] **Step 7: Implement the page and the copy in all 3 languages.**
  - Layout: `grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5`. At 1280px this needs `xl` to start at 1280px, which is Tailwind's default.
  - Breadcrumbs: Home > Services > Aadhaar. The h1 is `aadhaar.heading`, with the intro under it.
  - The page has a `generateMetadata` title.
  - No dynamic segment is added.
- [ ] **Step 8: Run the e2e test and confirm it passes.** Run `npx playwright test tests/e2e/aadhaar.spec.ts`. Expected: PASS on desktop and mobile.
- [ ] **Step 9: Run the full gate.**
  ```bash
  npm test && npx tsc --noEmit && npm run lint && npm run build && npx playwright test
  ```
  Expected: all green, and `/[locale]/services/aadhaar` is ● (SSG).
- [ ] **Step 10: Log the decisions and commit.** Add the P4 decisions table and the fee note described in the phase gate to `docs/spec-changes.md`. Then commit with message `feat(aadhaar): UIDAI services menu with 5 groups, only Update Address active`. Then set TM 10 to done.

## Phase gate

- Acceptance item 4 is proven: 5 groups and 24 items in total, and only Update Address is enabled.
- In `docs/spec-changes.md`, a P4 decisions table records:
  - the official-UIDAI link target, and why
  - the translated item labels
  - the highlight colour
- The checklist item "Update Address fee (spec: Rs 75)" gets a note: UIDAI's homepage showed a ₹75 fee on 2026-12-18. The SLA is still to be verified in P5.
- Known gap: "Update Address" leads to the global 404 until P5.
