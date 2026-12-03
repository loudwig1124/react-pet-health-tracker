# V1 · Page head — Vaccinations + Appointments

Mockup: [`index.html`](index.html) · screenshots: `screenshots/` · measurements: [`measure.json`](measure.json)

## The move

The section pages lost the left half of their header when nav 02 moved the page
title into the band as an sr-only `h1`. What was left was the primary action
alone at the top right — `Add vaccination` at y 100–132, `Book visit` at
1266.6–1416 — with nothing to its left, and then a second row below (filters or
tabs) whose count was pushed to the far right. Two right-aligned fragments, no
left anchor.

V1 puts a content page head back at the top of the page, using the pet-home
header anatomy without repeating the band:

- **left** — the page names itself: `h1` at `--text-title` (24/30, 600, ink,
  −0.01em), and one meta line (13/18, muted) carrying scope + count:
  `Bella · 8 doses · 1 overdue`. The overdue part is a 6 px `--status-overdue`
  dot + word, so status is never colour-only. Household form:
  `All pets · 40 doses · 2 overdue`.
- **right** — the page's one primary action (32 px, `h-8`), centred on the
  title block; measured centre delta **0.0 px**.
- **below** — the page's existing secondary row (Vaccinations: Status/Vaccine
  filters; Appointments: the two ToggleGroups), re-anchored to the same 24 px
  left edge. The count now lives in the meta line, so the secondary row has no
  orphan right fragment.

The head does not repeat the band: no breadcrumb, no tab strip, no second
navigation. It names the page and states scope + count.

## Measured result (rendered from `file://`, deviceScaleFactor 1)

| | Vaccinations 1440 light | Appointments 1440 light |
|---|---|---|
| band | 0 → 76 (border 1 px at 75) | 0 → 76 |
| first content row | head top **100** (h1 100–130, meta 138–156) | head top **100** (h1 100–130, meta 138–156) |
| action rect | **1266.6–1416 × 112–144** (149.4 × 32) | **1307.7–1416 × 112–144** (108.3 × 32) |
| secondary row | **180–230** (50 tall: 14 label + 4 + 32 select) | **180–212** (32 tall, two 32 px groups) |
| table top | **254** | **236** |
| table card | 304–1416 × 254–655.5 (401.5 tall, 8 rows) | 304–1416 × 236–322.5 (86.5, 1 row) |
| left edge of title / meta / secondary / table | **304 / 304 / 304 / 304** | **304 / 304 / 304 / 304** |
| right edge action vs table | **1416 vs 1416** | **1416 vs 1416** |
| head height | 56 (30 title + 8 + 18 meta) | 56 |

At 1024 (248 px sidebar): everything re-anchors to **272** on the left and
**1000** on the right; the head still fits in 728 px (title block 182.7 +
149.4 action), the table is 726 wide with the same column proportions, and the
band is the shipped 1024 form (breadcrumb degraded to `HOUSEHOLD`, 12/15 px nav,
38 px icon-only search).

Type and colour are the tokens, not new values: title `rgb(27,26,24)` on
`rgb(250,248,245)`, meta `rgb(107,102,96)`, overdue `rgb(179,38,30)`, primary
`rgb(14,107,95)` / white; dark paper `rgb(20,23,26)`, card `rgb(29,34,39)`,
title `rgb(244,241,236)`, primary `rgb(87,199,182)` with `rgb(13,17,19)` text.

## What it fixes

- **The top-left is no longer air.** The page has a 137.1 px title at x 304 and
  a scope/count line under it, both on the same 24 px edge as the filters and
  the table.
- **One anchor, one action.** The action's right edge (1416) is the table's
  right edge; its centre is the head's centre (0.0 px off). No more orphan
  button floating at the top right.
- **One count, not two.** `8 doses · 1 overdue` appears once, in the head meta;
  the old row's far-right count (`8 doses · 1 pet · 1 overdue`) is gone, so the
  secondary row no longer ends in a right-aligned fragment. `1 pet` is dropped
  because the pet is named.
- **It works above tabs.** On Appointments the same head sits above the
  segmented control: `Upcoming | Past` and `Table | Calendar` at 304–603.2, the
  action at 1307.7–1416, the table at 236. The head is not select-dependent.

## What it costs

- **24 px of vertical rhythm.** The old page had the toolbar row (32 px) then a
  24 px gap; the head is 56 px tall, so the table moves from y 230 to **y 254**
  (+24). The 8-row Vaccinations card now ends at 655.5 instead of 631; at 768 px
  (the 1024 screen) the page still ends at 695.5 with the 40 px bottom pad, so
  nothing scrolls.
- **A visible title that mirrors the band's current section.** The band still
  marks `Vaccinations`; the content now prints the same word as the page name.
  That is the point of V1 (the title is content, not navigation), but it is one
  more word on screen.
- **The secondary row loses its right edge.** With the count moved up, the
  filter row ends after `All vaccines` (566) and the tab row after `Calendar`
  (603.2). The head carries the right edge instead.
- **One `h1` decision for implementation.** The band owns an sr-only `h1` today.
  Implementing V1 means either demoting the band's heading to a non-heading or
  keeping only one `h1` on the page; the mockup shows the visible title and
  leaves the band's visuals untouched.

## What it leaves alone

- **The frozen band, byte-for-byte.** Measured mean per-pixel difference against
  `docs/build/shots/t24-pet-section-1440-light.png`: **0.03/255** over the
  1440 × 76 band, with the nav current item at 706.4–865.7 (16/700, dot 6 px,
  badge 16 px) and the trailing cluster at 1243.9–1416.
- **The pets column** (280 → 248 at 1024), its 52 px rows, 32 px avatars, ring
  and status dots. Only difference from the t24 still: t24 predates the sidebar
  merge fix (`0b9b9ca`), so its `1 overdue` line renders at the inherited 16 px
  (ink 169–253); the shipped app renders the `text-caption` 12/16 (ink
  186–253). The mockup follows the shipped app.
- **The filter selects, the segmented control and the table.** Their labels
  (14/14), chips (14/20, 24 px tall) and sort headers are the app's *rendered*
  values — tailwind-merge drops the custom `text-caption` beside the colour
  utilities in the shipped bundle, so the render is 14 px even though the token
  says 12. The table's column proportions (89.6 / 155.5 / 164.3 / 169.3 / 211.1
  / 181.4 / 138.8 at 1440; the same ratios at 1024) are the app's.
- **Tokens, radii, gutters, the 16 px card radius.** No new colour, no new
  type size, no new spacing token.

## Fidelity of the frozen frame

Mean absolute pixel difference (0–255) against the shipped app, regions aligned
by content (`_build/compare-frame.py`, numbers in `measure.json`):

| region | Vaccinations (vs t24) | Appointments (vs current build) |
|---|---|---|
| band 1440 × 76 | 0.03 | 0.03 |
| pets column 280 × 824 | 1.39 | 0.51 |
| secondary row | 0.89 (filters) | 0.32 (tabs) |
| table card | 0.50 | 0.28 |

The Vaccinations pets-column delta is the stale t24 status line described
above; against the current build the same column scores 0.51. Everything the
brief calls "frozen" is a reproduction, not a redesign.

## Known limitation (not introduced by V1)

At **1024** the Appointments table needs 770.4 px inside a 726 px card, so its
last column (Manage) is clipped by the card — the shipped app does exactly the
same (the table scrolls horizontally inside the card). V1 does not touch the
table; Vaccinations at 1024 fits (726 px, 7 columns, last action at 990.4).

## Files

- `index.html` — one self-contained file. Tokens copied from
  `src/styles/tokens.css`, PetLog mark inlined as a PNG data URI, Lucide
  geometry inlined, system font, no CDN/webfont/network. States:
  `?page=vaccinations|appointments`, `?theme=light|dark`.
- `screenshots/` — 6 stills, exact viewports, deviceScaleFactor 1:
  `vaccinations-1440-light`, `vaccinations-1440-dark`, `vaccinations-1024-light`,
  `appointments-1440-light`, `appointments-1440-dark`, `appointments-1024-light`.
- `measure.json` — every value above, per page and state, plus the 85
  render/alignment/overflow checks and the reference-frame comparison.
- `_build/render.mjs` — renders + measures from `file://`
  (`PLAYWRIGHT_BROWSERS_PATH=0 node _build/render.mjs`).
- `_build/compare-frame.py` — frozen-frame diff against the references.
- `_build/probe-real-frame.mjs` — the probe used to measure the shipped app
  (needs `pnpm preview --port 4817` and the demo household); the two Appointments
  reference captures in `_build/diagnostics/` come from it.
