# Design System: Citizen Services Portal (Academic Prototype)

Direction: civic, calm, trustworthy, high contrast. Inspired by the clarity of india.gov.in,
not copied from it. No State Emblem, no official logos, no "Government of India" claims.
Target: WCAG 2.1 AA everywhere.

## 1. Color tokens

| Token | Hex | Use | Contrast on #FFFFFF |
|---|---|---|---|
| `brand-900` | #13265C | Headings, header bar text | 14.6:1 |
| `brand-700` | #1D3A8A | Primary buttons, links, active pill | 10.0:1 |
| `brand-600` | #2449B0 | Hover on primary | 7.6:1 |
| `brand-100` | #DCE4F7 | Category chip background | (bg only) |
| `brand-50` | #EEF2FB | Section tint, hovered rows | (bg only) |
| `ink` | #0F172A | Body text | 17.9:1 |
| `ink-muted` | #475569 | Secondary text | 7.6:1 |
| `ink-disabled` | #64748B | Text on disabled cards (still AA) | 4.8:1 |
| `line` | #CBD5E1 | Borders, dividers | (non-text) |
| `surface` | #FFFFFF | Cards | |
| `canvas` | #F8FAFC | Page background | |
| `saffron` | #FF9933 | Tricolor strip, decorative accents only. Never text. | 2.1:1 |
| `india-green` | #128807 | Tricolor strip, decorative only | |
| `success` | #15803D | PASS result card, check icons | 5.0:1 |
| `success-bg` | #F0FDF4 | PASS card background | |
| `danger` | #B91C1C | FAIL banner, error text | 6.5:1 |
| `danger-bg` | #FEF2F2 | FAIL banner background | |
| `warning` | #B45309 | "Coming Soon", "heuristic" notes | 5.0:1 |
| `warning-bg` | #FFFBEB | Notice banner background | |
| `focus` | #1D3A8A ring + #FFFFFF 2px offset | Visible focus on every interactive element | |

Rule: saffron and india-green never carry information on their own and never sit behind text.

## 2. Typography

- Families: Noto Sans (Latin), Noto Sans Devanagari (Hindi), Noto Sans Telugu (Telugu), loaded via
  `next/font/google` and self-hosted at build. Stack switches by `lang` attribute.
- Scale (rem / line-height): `xs` 0.75/1rem, `sm` 0.875/1.25, `base` 1/1.5, `lg` 1.125/1.75,
  `xl` 1.25/1.75, `2xl` 1.5/2, `3xl` 1.875/2.25, `4xl` 2.25/2.5.
- Body minimum 16px. Indic scripts get +0.05 line-height to avoid clipped matras.
- Weights: 400 body, 600 labels and buttons, 700 headings.

## 3. Spacing, radius, elevation

- 4px grid: 4, 8, 12, 16, 24, 32, 48, 64.
- Radius: `sm` 6px (chips, badges), `md` 10px (buttons, inputs), `lg` 14px (cards), `full` (pills).
- Elevation: `card` = 1px `line` border + `0 1px 2px rgb(15 23 42 / 0.06)`;
  `card-hover` = `0 8px 24px rgb(15 23 42 / 0.10)` with `translateY(-2px)`.
- Max content width 1200px; gutters 16px (mobile), 24px (tablet), 32px (desktop).

## 4. Layout and breakpoints

| Breakpoint | Width | Utility grid | Scheme grid |
|---|---|---|---|
| mobile | 360 | 2 cols | 1 col |
| tablet | 768 | 3 cols | 2 cols |
| desktop | 1280 | 6 cols (matches image 1) | 3 cols |
| wide | 1920 | 6 cols, centered 1200px | 3 cols |

## 5. Components

- **Tricolor strip**: 3 equal bands, 4px tall total, `aria-hidden`.
- **Header**: own civic mark (abstract chakra-free monogram "CS" in a rounded square, brand-700),
  title, language switcher (`<select>` with lang-tagged options).
- **Notice banner**: warning-bg, warning-700 border-left 4px, info icon, not dismissible, `role="note"`.
- **Breadcrumbs**: `<nav aria-label="Breadcrumb">`, `aria-current="page"` on last item.
- **Primary card (landing)**: lg radius, icon tile, h2, body, full-width CTA button.
- **Service card**: icon or monogram tile 64px, name (2-line clamp), category chip.
  - Enabled: 2px brand-700 border, hover lift, whole card is one link.
  - Disabled: canvas background, ink-disabled text, dashed line border, "Coming Soon" badge,
    `aria-disabled="true"`, tooltip via `title` + visually hidden description, not focus-trapping.
- **Pill bar**: horizontal scroll, snap, left/right arrow buttons, `role="tablist"`,
  arrow-key roving focus, active pill brand-700 filled with white text.
- **Badge**: sm radius, 12px semibold. Variants: info (brand), success, warning, neutral.
- **Segmented control** (schemes): two buttons with count badges, `aria-pressed`.
- **Stepper**: 3 steps, `<ol>` with `aria-current="step"`.
- **Dropzone**: dashed 2px border, keyboard operable Browse button, `aria-describedby` with limits.
- **Result banners**: FAIL = danger-bg + danger border + list of reasons; PASS = success-bg card.
- **External link**: new tab, `rel="noopener noreferrer"`, lucide `ExternalLink` icon,
  visually hidden "(opens in new tab)".

## 6. Iconography

lucide-react only. Service cards use a neutral lucide icon or a 2-letter monogram tile.
No official logos or emblems anywhere.

## 7. Motion

- 150ms to 200ms, `ease-out`, transform and opacity only.
- Card hover lift, accordion height, progress stages.
- `prefers-reduced-motion: reduce` disables transforms and transitions.

## 8. Accessibility checklist

- Contrast at least 4.5:1 for text (tokens above verified).
- Visible focus ring on every interactive element.
- Touch targets at least 44x44px.
- `lang` attribute updates on language switch.
- axe run on every route in Playwright, zero serious or critical.
