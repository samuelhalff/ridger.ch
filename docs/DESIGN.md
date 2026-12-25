# Ridger — design direction (25.12.2026)

Source of truth for fonts, colours, spacing and components. Nothing outside this file.

## 1. What the business is made of
A Geneva multi-family office that consolidates, oversees and coordinates; it does not manage assets.
Its characteristic artefact is **the consolidated statement (le relevé)**: one sheet, ruled lines,
a name on the left, figures aligned on the right, a quiet header. Everything the site shows is
a line on that statement: a service, a commitment, a question.

Reader: a principal or a family member with several banks, property and structures. Anxious about
conflicts of interest, discretion and losing control to an intermediary. The hierarchy answers in
that order: independence (no assets managed, no retrocession), what we do, how we keep it private,
how to start.

## 2. Direction in six lines
- **Colours (3 + neutrals):** Lake ink `oklch(0.25 0.03 250)` (text; the one ink surface is the platform band); Paper `oklch(0.985 0.004 240)` (page) with Paper-2 `oklch(0.958 0.007 240)` for the
  alternate band; Bronze `oklch(0.60 0.07 75)` (the existing brand accent: rules, signature mark,
  link underline; text uses Bronze-dark `oklch(0.45 0.07 75)` for AA). Neutrals are tinted with the
  ink hue, never pure grey, never #000/#fff.
- **Type:** Source Serif 4 (optical sizes, 380–600) for display and headings: the voice of a
  printed report, sober and Swiss-annual-report rather than fashion. Instrument Sans (kept from the
  brand) for text and UI. Figures `tabular-nums lining-nums`. IBM Plex Mono only inside the platform
  illustration (it is a screen), never as decoration.
- **Layout idea:** the statement. Strong left edge, a 12-column frame (max 1240 px), headings in
  the left third on desktop and content on the right two thirds; lists are ruled rows, not cards.
- **Signature detail:** the bronze statement rule: a 2 px bronze rule, 40 px long, that opens each
  statement block (hero, ledger, FAQ, contact) like the header line of a report. Used once per block.
- **Motion:** still. No reveal-on-scroll (`Reveal` renders children in their final state); hover changes colour or background only.
- **Photography:** none. No stock; the only image is the platform illustration (labelled
  "données fictives").

## 3. Scale and rhythm
- Type scale (fluid, ratio ~1.25 mobile, ~1.333 desktop): display `clamp(2.5rem, 1.6rem + 4.2vw, 4.75rem)`
  / leading 1.04; h2 `clamp(1.875rem, 1.4rem + 2vw, 2.875rem)` / 1.1; h3 `1.25rem → 1.5rem` / 1.25;
  lede `1.125rem → 1.3125rem` / 1.55; body 17 px / 1.65; small 14 px / 1.5. Measure 60–68ch.
- Spacing on an 8 px base: block padding 64 px mobile / 112 px desktop; inner gaps 16 / 24 / 40.
- Radius: 4 px on buttons and inputs, 0 on blocks. No shadows except the focus ring.

## 4. Components
- **Header:** paper background, hairline bottom in ink 10 %, wordmark left, text nav, one ink button.
- **Buttons:** primary = ink fill, paper text, 4 px radius, 48 px tall; secondary = text link with a
  bronze underline. One primary per screen.
- **Ledger (services):** full-width rows; service name (serif h3) left, description right, arrow at
  the far right; 1 px rules; hover tints the row with Paper-2.
- **Commitments:** a three-line statement (term on the left, line on the right), not cards.
- **FAQ:** editorial accordion: native `<details>/<summary>`, full-width rows, 1 px rule, + / −
  glyph, summary ≥ 48 px tall, works without JS, no cards, no shadows.
- **Forms:** sit on Paper-2 inside the contact block; labels above, 48 px inputs, 4 px radius.
- **Footer:** Paper-2 band under a 15 % ink rule; the address block opens with the bronze rule; group titles in sentence case (no tracked capitals); links in Bronze-dark with an underline.

## 5. Deliberate exceptions
- Instrument Sans is kept because it is the brand's existing text face (continuity with print
  and the OG images); the display face changes.
- Bronze is kept: it is the brand accent already on the logo mark.

## 6. Slop audit (25.12.2026)
Checked on home and /services at 390 and 1440 px (captures in the PR): no gradient, no glass, no
card grid, no tracked capitals eyebrow, no icon tiles, no fade-up. Remaining by design: the
platform illustration keeps its own screen styling (rounded panel, mono figures) because it depicts
an app screen; inner service pages still use the shared page hero and will follow this file.
