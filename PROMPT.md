# Claude Code Build Prompt: Government Schemes & Services Portal (Aadhaar Update Address flow)

This file has two parts:

- **Part A**: one-time setup you run yourself in Claude Code (plugins, MCP servers).
- **Part B**: the master prompt. Open Claude Code in this folder and paste everything inside the Part B block.

Files that must sit in this folder before you start:

```
Aadhar/
├── PROMPT.md                      (this file)
├── DETAILED DOCUMNET..docx        (the full spec)
└── reference/
    ├── 01-umang-utility-services.png   (17 Utility & Bill Payment cards)
    ├── 02-uidai-services-menu.png      (UIDAI Services mega-menu, 5 groups)
    └── 03-flow-diagram.jpg             (hand-drawn flow)
```

---

## Part A: One-time setup (run these inside Claude Code)

```text
# 1. Superpowers: brainstorm -> plan -> TDD -> review workflow
/plugin marketplace add obra/superpowers-marketplace
/plugin install superpowers@superpowers-marketplace

# 2. UI/UX Pro Max: design system generator (auto-activates on UI work)
/plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill
/plugin install ui-ux-pro-max@ui-ux-pro-max-skill

# 3. claude-mem: memory across sessions (restart Claude Code after this)
/plugin marketplace add thedotmack/claude-mem
/plugin install claude-mem

# 4. wshobson agents: specialist subagents
/plugin marketplace add wshobson/agents
/plugin install javascript-typescript@claude-code-workflows
/plugin install security-scanning@claude-code-workflows
/plugin install developer-essentials@claude-code-workflows
```

Run these in a normal terminal (PowerShell) in this folder:

```bash
# 5. Context7: up-to-date library docs (Next.js, Tailwind, pdf.js, tesseract.js)
npx ctx7 setup --claude

# 6. Task Master: turns the PRD into a tracked task list
claude mcp add taskmaster-ai -- npx -y task-master-ai

# 7. claude-code-templates: optional extra agents/commands/hooks browser
npx claude-code-templates@latest

# 8. Optional, for the end only (SEO + copy polish):
#    github.com/AgricIDaniel/claude-seo and github.com/coreyhaines31/marketingskills
#    install per their READMEs. github.com/hesreallyhim/awesome-claude-code is a
#    reading list, nothing to install.
```

Restart Claude Code once after all installs, then paste Part B.

---

## Part B: Master prompt (paste everything in this block)

````text
You are building an ACADEMIC PROTOTYPE web portal that simulates how an Indian citizen
discovers government schemes and services, with one fully working end-to-end flow:
Services -> Utility & Bill Payments -> Aadhaar -> Update Services -> Update Address
-> upload proof of address -> simulated validation -> pass/fail result.

==================================================================
0. SOURCES OF TRUTH (read ALL of these before writing any code)
==================================================================
1. ./DETAILED DOCUMNET..docx  : full functional + UI spec. Extract it to
   ./docs/spec.md first (use pandoc or a docx reader) and read it end to end.
2. ./reference/01-umang-utility-services.png : exact 17 Utility & Bill Payment cards.
3. ./reference/02-uidai-services-menu.png    : exact UIDAI "Services" menu, 5 groups.
4. ./reference/03-flow-diagram.jpg           : my hand-drawn flow. Where it disagrees
   with the docx, THE DIAGRAM WINS (see section 2, "Resolved conflicts").
5. Live reference sites (open them with WebFetch / a browser before designing):
   - https://india.gov.in/                          overall look, header, trust cues
   - https://www.myscheme.gov.in/search             scheme taxonomy, counts, filters
   - https://web.umang.gov.in/landing/services      category pills + service card grid
   - https://uidai.gov.in  and  https://myaadhaar.uidai.gov.in   Update Address page
6. Library docs: append "use context7" whenever you look up Next.js, Tailwind,
   shadcn/ui, pdf.js, tesseract.js, Playwright APIs. Do not code from memory.

==================================================================
1. HOW TO WORK (tools and workflow, follow in this order)
==================================================================
a. Use the superpowers `brainstorming` skill FIRST. Ask me only questions whose
   answers change what you build. Keep it short; most answers are in this prompt.
b. Write the PRD to .taskmaster/docs/prd.txt from this prompt + spec.md, then use
   Task Master to parse it into tasks (parse_prd), expand complex ones, and work
   strictly task by task with `next`, updating status as you go.
c. Use the superpowers `writing-plans` skill to turn each phase into small steps,
   then `subagent-driven-development` (or `executing-plans`) to implement.
d. Use `test-driven-development` for all logic: data loaders, routing guards,
   the file validator, the validation engine. Red -> green -> refactor.
e. Let the ui-ux-pro-max skill generate the design system (gov / civic / trust,
   accessible, high contrast) BEFORE building screens. Save it to docs/design-system.md.
f. After each phase: run `requesting-code-review`, the security-scanning agent, and
   `verification-before-completion`. Never mark a task done without running it.
g. Create CLAUDE.md in the repo root with: stack, folder map, commands, the
   "Rules" in section 7 below, and "use context7 for library docs".
h. Commit after every completed task with a clear message (git init if needed).

==================================================================
2. RESOLVED CONFLICTS (docx vs diagram), apply these exactly
==================================================================
| Topic                     | docx says                     | BUILD THIS                                  |
|---------------------------|-------------------------------|---------------------------------------------|
| Total / Central counts    | 5,273 / 772                   | Fetch LIVE counts from myscheme at build    |
|                           | (diagram: 5,272 / 771)        | time; show "as of <date>". If fetch fails,  |
|                           |                               | fall back to 5,272 / 4,501 / 771.           |
| Central schemes view      | summary modal only            | Show 10 central scheme cards (diagram)      |
| State/UT breakdown        | 5 southern states only        | 5 southern states + 2 UTs: Puducherry and   |
|                           |                               | Lakshadweep, 10 schemes each (diagram)      |
| Aadhaar menu              | 2 columns (Enrol, Update)     | ALL 5 groups from image 2 (diagram says     |
|                           |                               | "mention all"); only Update Address active  |
| Scheme data per state     | only Tamil Nadu listed        | Pull real schemes for every state/UT from   |
|                           |                               | myscheme.gov.in (see section 4)             |

==================================================================
3. SCREENS AND ROUTES
==================================================================
Global layout (every page):
- Tricolor top strip: Saffron #FF9933, White #FFFFFF, Green #128807.
- Header: portal title "Citizen Services Portal (Academic Prototype)", a generic
  civic logo you design yourself, language switcher English / हिंदी / తెలుగు
  (i18n with JSON dictionaries; English complete, Hindi + Telugu for all
  navigation, headings, buttons and the whole Update Address flow).
- Persistent notice banner (cannot be dismissed): "Academic prototype. Not an
  official Government of India website. For real services use the official
  portals linked on each page."
- Breadcrumbs on every inner page (Home > Services > Utility & Bill Payments > ...).
- Footer: links to the three reference portals, accessibility statement, disclaimer.

/  (Landing)
- Hero with centered global search: placeholder "Search for government schemes
  and services". Search works across all scheme titles, service names, and
  category names (client-side, fuzzy, e.g. Fuse.js), grouped results.
- Exactly 2 primary cards:
  A. "Government Schemes" : "Explore and verify eligibility across 5,000+ central
     and state-sponsored benefit programs."  CTA "Explore Schemes ->" -> /schemes
  B. "Government Services" : "Access integrated citizen workflows, utility bill
     payments, identity management, and statutory forms."  CTA "Access Services ->"
     -> /services

/schemes  (ref: myScheme)
- Metric banner "Total Schemes: <N>" + two segmented buttons with count badges:
  "State / UT Schemes <4,501>" (default active) and "Central Schemes <771>".
- State/UT view: 7 cards (Tamil Nadu, Kerala, Karnataka, Andhra Pradesh,
  Telangana, Puducherry, Lakshadweep) each with its live scheme count
  (fallback counts: TN 234, Kerala 81, Karnataka 56, AP 54, Telangana 22).
- Central view: 10 central scheme cards.
/schemes/state/[slug] and /schemes/central
- 10 scheme cards each with: Title, Administering Ministry/Department,
  2-line summary, eligibility tag chips (Students, Women, BPL, Farmers...),
  "Check Details & Apply" button linking to that scheme's myscheme.gov.in page
  (opens in new tab, rel="noopener noreferrer").
- Filter chips by eligibility tag within the 10.

/services  (ref: UMANG)
- Horizontally scrollable pill bar with ALL 15 categories visible (arrow buttons +
  keyboard scroll), in this order:
  1 Utility & Bill Payments (default active, the target), 2 Mera Ration,
  3 Transport, 4 Health & Wellness, 5 Police and Legal,
  6 Education, Skills & Employment, 7 Travel, 8 e-District,
  9 Social Security & Pensioners, 10 BFSI, 11 Direct Benefit Transfer (DBT),
  12 Women, Child & Senior Citizens, 13 Agriculture & Rural Development,
  14 Environment & Sustainability, 15 General Services.
- Categories 2-15: exactly 3 static preview cards each with a "Coming Soon" badge.
  Use the card names from section 4.2 of spec.md.
- Utility & Bill Payments: grid of EXACTLY these 17 cards, in this order, matching
  image 1 (name + small category chip "Utility & Bill Payments"):
  Aadhaar, DIGIPIN, eSampark Chandigarh, HP Gas, Indian Oil,
  Jammu & Kashmir Hospitality & Protocol, Ministry of Petroleum and Natural Gas,
  MP e-Nagar Palika, MP RCMS, Municipal Administration and Urban Development,
  Passport Seva, PHED (Haryana), Prasar Bharati (Doordarshan), Shram Sewa,
  Telangana MeeSeva, Telecom Regulatory Authority of India, Uttarakhand Power
  Corporation Limited.
  Only Aadhaar is clickable (primary border, hover lift) -> /services/aadhaar.
  The other 16: disabled look, "Coming Soon" badge, aria-disabled, tooltip.
  Logos: do NOT copy official logos/emblems. Use neutral icons (lucide) or
  monogram tiles. Same rule everywhere.

/services/aadhaar  (ref: image 2, UIDAI Services menu)
- Show ALL 5 groups as columns (stack on mobile), with every item from image 2:
  1. Plan Enrolment: Book an Appointment, Locate Enrolment Centre
  2. Update Services: Update Address, Update Biometrics, Update Date of Birth,
     Update Documents, Update Email, Update Mobile Number, Update Name,
     Report Death for Deactivation of Aadhaar
  3. Get Aadhaar: Download Aadhaar, Download Offline e-KYC, Order Aadhaar PVC Card,
     Retrieve Aadhaar Number / EID / SID
  4. Keep Aadhaar Secure: Download Masked Aadhaar, Generate / Retrieve Virtual ID,
     Lock / Unlock Aadhaar, Lock / Unlock Biometrics
  5. Check Status: Check Aadhaar PVC Card Order Status, Check Aadhaar Status,
     Check Bank Seeding Status, Check Email / Mobile Link,
     Check Enrolment / Update Status, Check Grievance / Feedback Status
- Visually highlight the "Update Services" group (as in image 2).
- ONLY "Update Address" is active -> /services/aadhaar/update-address.
  All 23 others: disabled, "Coming Soon", each with a "Go to official UIDAI"
  external link icon. Update Biometrics shows "Requires in-person visit".

/services/aadhaar/update-address  (ref: spec section 7)
- Title "Update Address"; subtitle "Update your new address on Aadhaar using your
  documents or your family member's Aadhaar."
- Badges: "₹ 75 Fee" and "Up to 30 days". (Verify both against uidai.gov.in;
  if different, use the official values and note it in docs/spec-changes.md.)
- Question: "How do you want to update your address on Aadhaar?"
  Option 1 "Using your document" (active): "Provide a recent proof of address with
  your name and new address." CTA "Start ->".
  Option 2 "Using your family member's Aadhaar" (disabled, opacity 0.6).
- "List of supporting documents" link that expands inline accordion with the 7 PoA
  documents from spec 7.3. Cross-check this list against UIDAI's current list of
  supporting documents and correct it if needed (log the change).

/services/aadhaar/update-address/upload  (stepper: 1 Details, 2 Upload, 3 Result)
- Step 1: "Name as on Aadhaar" (text) + "Document type" (select from the 7 PoA).
  NEVER ask for an Aadhaar number, OTP, phone or any real identifier.
- Step 2: drag-and-drop zone + Browse button. Accept .pdf .jpg .jpeg .png only,
  hard cap 5.0 MB (check MIME AND magic bytes, not just extension). Show preview
  (image thumbnail or first PDF page via pdf.js), file name, size, and a
  "Delete / Re-select" button. "Validate Document" button.
- Step 3: run the validation engine (section 5) with a staged progress UI
  ("Checking format... Checking legibility... Reading text... Matching name...
  Checking signature...").
  FAIL: red banner #B91C1C, list every failed check with a specific reason, e.g.
    "Missing applicant signature on page 1", "Image resolution below 300 DPI
    (illegible)", "Document name does not match citizen record". Button
    "Re-upload Document" fully resets the file input and state.
  PASS: green #15803D success card: "Your Proof of Address document has been
    verified. Structure, signature, and legibility criteria satisfied." Next steps
    text telling the user to complete the real update and ₹75 payment on the
    official portal, and a button "Continue on official UIDAI portal" ->
    https://myaadhaar.uidai.gov.in (new tab).

==================================================================
4. SCHEME DATA (no invented schemes)
==================================================================
- Build a one-off script scripts/fetch-schemes.ts that gathers, for each of the 7
  states/UTs and for Central, 10 real schemes from myscheme.gov.in (title,
  ministry/department, short summary in your own words, tags, myscheme URL) plus
  live counts. Save to data/schemes/*.json with a "fetchedAt" date.
- If automated fetching is blocked, gather them manually with WebFetch, but every
  scheme MUST have a working myscheme.gov.in URL. Do not invent scheme names.
- Tamil Nadu: start from the 10 in spec.md section 3.3 and VERIFY each on myscheme;
  replace any that you cannot find (for example check "Innisai Karangal"; the TN
  road-accident scheme may be named differently) and log replacements in
  docs/spec-changes.md.
- Validate all JSON with a zod schema in a unit test (exactly 10 per state/UT and
  central, no duplicate titles, all URLs https).

==================================================================
5. VALIDATION ENGINE (client-side, explainable, deterministic)
==================================================================
Implement in lib/validation/ as pure, unit-tested functions. Everything runs in the
browser. The file is NEVER uploaded, stored, logged, or sent anywhere.
Checks, in order, each returning {id, passed, reason}:
1. Format: allowed MIME + magic bytes; size <= 5 MB; PDF not encrypted, <= 5 pages.
2. Resolution/legibility: images >= 1240x1754 px equivalent (A4 at 150 DPI) for a
   pass, flag "below 300 DPI" message when effective DPI < 150; blur check via
   Laplacian variance on a downscaled grayscale canvas (threshold tuned with test
   fixtures).
3. Text extraction: PDF text layer via pdf.js; if none (scanned) or image, OCR via
   tesseract.js (eng + hin) in a Web Worker. Fail if almost no text found.
4. Name match: normalized, fuzzy match (Jaro-Winkler or token-set ratio >= 0.85)
   between "Name as on Aadhaar" and extracted text.
5. Address presence: detect an Indian PIN code (^[1-9][0-9]{5}$) plus address
   keywords (Road, Street, Nagar, Colony, District, Mandal, Village, Dist., etc.).
6. Document type hint: keywords for the selected type (e.g. "Election Commission"
   for Voter ID, "Passport" for passport, bank names / IFSC for bank statement).
7. Recency: for bank statement / utility bill, find the latest date in the text;
   fail if older than 3 months.
8. Signature: heuristic only. For PDFs check for a signature field / digital
   signature; for images look for an ink-like dense stroke region in the lower
   third. Label this check "Signature (heuristic)" in the UI.
Show a "Simulated validation, not an official UIDAI verification" note on results.
Put sample pass/fail fixtures in tests/fixtures/ (generate them yourself) and
cover every failure branch with tests.

==================================================================
6. STACK
==================================================================
- Next.js (App Router, latest stable) + TypeScript strict + Tailwind CSS + shadcn/ui.
- Static data in /data JSON; no backend, no database (nothing to protect server-side).
- pdf.js and tesseract.js loaded lazily only on the upload page.
- next-intl (or equivalent) for i18n; fonts: Noto Sans + Noto Sans Devanagari +
  Noto Sans Telugu.
- Tests: Vitest for units, Playwright for E2E.
- Security headers in next.config: strict CSP (allow only self + the tesseract
  worker/wasm/language data you self-host in /public), X-Frame-Options DENY,
  Referrer-Policy, Permissions-Policy. Self-host tesseract language data, no CDN.
- Deploy target: Vercel (or a static export); add README deploy steps.

==================================================================
7. RULES
==================================================================
- Accessibility: WCAG 2.1 AA. Keyboard navigable pill bar and cards, visible focus,
  aria-disabled on disabled cards, alt text, color contrast >= 4.5:1, prefers-
  reduced-motion respected. Run axe in Playwright on every route.
- Responsive: 360px, 768px, 1280px, 1920px. Grid: 6 columns desktop like image 1,
  2 columns mobile.
- No official emblems, logos, or "Government of India" branding claims. The State
  Emblem may not be used on a non-government site. Use your own civic visual
  language inspired by, not copied from, india.gov.in.
- Do not collect or store personal data. No analytics, no cookies.
- Every external link: new tab + rel="noopener noreferrer" + external-link icon.
- No em dashes in any UI copy or docs you write.
- Keep components small; one data file per state; no hard-coded counts in JSX.

==================================================================
8. ACCEPTANCE TESTS (Playwright must prove each one)
==================================================================
1. Landing shows exactly 2 primary cards; both route correctly; search finds
   "Aadhaar" and "Naan Mudhalvan".
2. /schemes shows total + both counts; 7 state/UT cards; each opens 10 schemes;
   central shows 10.
3. /services shows 15 pills all reachable; each non-target category shows 3
   "Coming Soon" cards; Utility & Bill Payments shows exactly 17 cards in order and
   only Aadhaar is clickable.
4. Aadhaar page shows 5 groups / 24 items total; only Update Address is enabled.
5. Update Address: fee + SLA badges, Option 2 disabled, documents accordion opens.
6. Upload rejects .docx, a 6 MB file, and a renamed .exe; accepts a valid PNG/PDF.
7. A good fixture passes and shows the UIDAI link; a blurry fixture, a wrong-name
   fixture, and an old bill each fail with the specific reason; Re-upload resets.
8. axe reports zero serious/critical violations on all routes.
9. Language switch to Hindi and Telugu changes nav + the whole upload flow.

==================================================================
9. PHASES (each ends with tests green, review, commit)
==================================================================
P0  Read sources, brainstorm, PRD, Task Master tasks, CLAUDE.md, design system.
P1  Scaffold, layout, header/footer, i18n, routing, notice banner.
P2  Scheme data script + JSON + zod tests, then Schemes screens.
P3  Services pill bar + 15 categories + 17-card Utility grid.
P4  Aadhaar services menu (5 groups).
P5  Update Address page + upload stepper + validation engine (TDD) + results.
P6  Search, accessibility pass, security headers, security-scanning agent review.
P7  Full Playwright suite, README (setup, run, test, deploy, limitations), deploy.

Start with P0 now. Before writing code, show me: (1) the resolved route map,
(2) the design system summary, (3) the Task Master task list. Then proceed.
````

---

## Notes on choices made in this prompt

- **Diagram over docx** where they disagree: counts, central = 10 schemes, +2 UTs, all 5 Aadhaar groups. Change the table in section 2 if you meant otherwise.
- **The 2 union territories** were not named in your diagram. I picked Puducherry and Lakshadweep (the southern UTs). Swap in Andaman & Nicobar Islands if you prefer.
- **Live counts** on myScheme change often, so the prompt fetches them and shows an "as of" date instead of hard-coding 5,272 vs 5,273.
- **Academic banner, no emblem or official logos, no Aadhaar number collection**: keeps the project clearly a prototype rather than a look-alike of a government site, and avoids handling real identity data.
