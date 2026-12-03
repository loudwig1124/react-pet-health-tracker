# D3 · Gutter — leading bar

**Folder:** `docs/design/sidebar/03-leading-bar/` · **Scope:** left column + pets list (t2, direction 3 of 3)
**Mockup only.** No app source edited, no CDN, no webfont, no network, no git. The shell around the column is context (a scoped “Bella” overview page); the three columns under **Row states** are the specimen.

**Not in this direction:** the top bar is neutral context, and the collapse toggle stays in the brand row. Moving the toggle into the navbar and letting the nav carry the page heading are the separate top-nav exploration, so this mock does not pre-judge them.

## Intent

A compact two-line row with a **shared 3 px marker lane** at the leading edge. The row surface is transparent; the lane is empty at rest, receives an **8 px muted tick on hover**, and an **20 px accent bar when selected**. The column is **256 px** with **20 px gutters**, rows are **48 px with a 6 px gap**, and the name/status pair is 13 px / 11.5 px. **No row background is painted in any state.**

This is the densest of the three and the one that most directly reuses the app’s existing `.app-nav-item[data-active]::before` bar — but decoupled from the heavy `background: var(--sidebar-accent)` that sits beside it today (`src/index.css:88–103`). It is also the direction with the closest rail parity: the rail tile gets the same 3 px bar in its leading gutter.

## The row, state by state

| State | Lane (3 px) | Name | Status | Row fill |
|---|---|---|---|---|
| **Default** | empty | 13 px / 500, `--muted` | 11.5 px / 450, `--muted` + 6 px dot | **none** |
| **Hover** | **8 px** tall, `--muted` | 13 px / 550, `--ink` | unchanged | **none** |
| **Selected** | **20 px** tall, `--accent` | **13 px / 700, `--ink`** | 11.5 px / 500, `--muted` | **none** |

All rows are links; the selected row carries `aria-current="page"`. Status is text + dot. The specimen applies each state to all six rows; in the live column only Bella is selected.

### Brand, All pets, Add pet

- **Brand row (64 px):** mark 32 + wordmark **17 px**, one link home; quiet 28 px toggle at the right, 20 px air.
- **All pets:** a **40 px compact destination row** under the overline — 16 px grid icon, 13 px / 550 label, count “6”. Hover ink + accent icon. The rail gets the same icon as a 40 px tile.
- **Add pet:** a quiet 44 px row under the last pet (`+` 15 px, “Add pet” 12.5 px / 500, 14 px below), with the same ink hover. No box.

## Density and type decisions (measured in the mock)

| Item | Value |
|---|---|
| Expanded column / rail | **256 px / 72 px** |
| Brand row | 64 px, padding-inline 20 px |
| Sidebar gutter | **20 px** (brand, overline, All pets, row content at x = 20) |
| Section overline | 10.5 px / 700, tracking 0.16 em, uppercase, muted |
| All pets row | 40 px tall, 13 px / 550 |
| Pet list top offset | 10 px after All pets |
| **Row height** | **48 px** |
| **Row gap** | **6 px** |
| Row surface inset / pad | 8 px / 8 px; the 3 px lane sits at x = 12, content at x = 20 |
| Avatar | 28 px |
| **Name** | **13 px / 500 → 550 hover → 700 selected** |
| **Status** | **11.5 px / 450 → 500 selected**, 6 px dot, 5 px gap, 1 px between lines |
| **Selection marker** | **20 × 3 px** accent bar, rounded 2 px |
| **Hover marker** | **8 × 3 px** muted tick |
| Add pet | 44 px tall, 12.5 px / 500, 14 px above |
| Rail | 40 px tiles, 16 px gutters, 4 px gap; selected = 3 × 20 px bar at the tile’s leading edge; hover = 3 × 8 px tick |
| Rail status dot | 7 px, 2 px paper ring |

**Rail arithmetic:** 72 = 16 + 40 + 16. The same 3 px bar lives at the leading edge of the 40 px tile at x = 16 (the rail’s own gutter), so the expanded and collapsed states speak the same language. The rail’s accessible name is “Name — status” with a native `title`; the bar is supplementary.

**Alignment:** the sidebar’s inner gutter is 20 px and the marker lane sits in the 8 px row inset (x = 12); the page keeps the app’s 24 px gutter, so there is a deliberate 4 px difference between the sidebar and page gutters. The lane costs **zero horizontal width** — it lives inside the row’s inset rather than taking a column.

## What feels less cramped — and what might not

- **Less cramped:** 48 px rows with a 6 px gap and 20 px gutters are more generous than today’s 48 px rows with 16 px gutters and 4 px gap; the two-line stack (name over status) means the 13 px / 11.5 px sizes never compete on one line. The lane and the consistent 6 px gap give the column structure without adding boxes. Measured fit: the 231 px row leaves a 177 px text column; the widest line is the 91.6 px status, so the horizontal room is ample — the real constraint is the 48 px vertical pitch.
- **Still cramped:** this is the tightest type of the three (13 / 11.5 px), and 48 px for two lines is only just comfortable. If the owner’s “cramped” means “I want the labels larger”, D1 (14.5 / 15) or D2 (14 / 12) answers that better. The 3 px lane also adds a second leading cue near a 28 px avatar; it is legible in the captures but is the most “chrome-like” of the three mechanisms.

## Accessibility (computed from the token hexes)

| Pair | Light | Dark | Use here |
|---|---|---|---|
| ink / paper | 16.41:1 | 15.97:1 | selected + hover name |
| muted / paper | 5.36:1 | 7.20:1 | default name, status, overline, hover tick |
| accent / paper | 6.03:1 | 8.78:1 | selected bar, focus ring |
| accent-soft / paper | 1.09:1 | 1.81:1 | **removed** (the old pill) |
| hairline / paper | 1.16:1 | 1.43:1 | borders only — not state |
| overdue / paper | 6.17:1 | 7.09:1 | dot + text |
| due-soon / paper | 4.73:1 | 9.64:1 | dot + text |
| up-to-date / paper | 6.01:1 | 9.65:1 | dot + text |

- The **20 × 3 px accent bar** is the selected-state cue that meets WCAG 1.4.11 (6.03 / 8.78) and is a shape; the 8 px muted hover tick is 5.36:1 / 7.20:1. The ink-vs-muted name difference alone is 3.06:1 light / 2.22:1 dark, so the bar is load-bearing.
- **Focus** remains a 2 px accent **row** outline at 2 px offset (keyboard only, not shown). The 3 px bar is not a focus indicator and does not try to be one; WCAG 2.4.13’s 2 px perimeter is carried by the focus ring.
- Status is text + dot; 11.5 px passes AA normal text, but **due-soon / light is 4.73:1 — only 0.23 above the 4.5 threshold**. Do not shrink this text or lighten the due-soon token; if the owner wants larger status, move to D2.
- Rail tile accessible name is “Name — status” (`aria-label` + `title`); status is not carried by the dot alone.
- **Mock limitation:** the embedded mark is the light artwork; on dark paper its tile is 1.49:1. Production should use the dark `--mark-tile` (`07 §4.4`).

## Implementation cost

**S/M — one pseudo-element and spacing, no new dependencies.**

- `src/components/layout/AppSidebar.tsx`: keep the existing two-line row markup/test ids; change the literal expanded width 240 → 256, set the row to 48 px / 6 px gap / 28 px avatar, gutter to 20, and remove `hover:bg-sidebar-accent` and the active `bg-sidebar-accent`. The selected/hover marker can be a CSS `::before` on the existing anchor, so **no DOM change** is needed for the bar.
- `src/index.css`: replace `.app-nav-item[data-active='true']::before` + its sibling background rule with the lane rules (empty → tick → bar) and the 2 px focus outline; add the rail bar variant for the 40 px tile.
- `src/styles/tokens.css`: `--sidebar-width` 240 → 256; optionally name the lane (`--nav-marker: 3px`, `--nav-marker-selected: 20px`).
- **e2e:** keep `sidebar-pet-*`, `sidebar-all-pets`, `sidebar-add-pet`, `sidebar-pets`; `aria-current` stays. `layout.spec.ts` is unaffected (toggle in the brand row with 20 px air; page 24 px gutter). As with D1/D2, the 1024 capture shows the rail via `max-width: 1024px`, while the app currently forces the rail below 1024 — a breakpoint decision for the owner, not a silent change.
- Risk: the bar is close to the 28 px avatar (5 px of air); on very long names the name truncates (the mock uses short names), and the status at 11.5 px is the first thing to lose legibility. The bar shares the lane with the hover tick, so the transition must not leave a stale tick when a row loses hover while selected.

## Verification

- `index.html` — inline CSS, base64 mark, system fonts only; no network requests, no JavaScript.
- Captures (verified by PNG header): `01-1440-light.png` **1440×900**, `02-1440-dark.png` **1440×900**, `03-hover-1440-light.png` **1440×900** (real pointer hover on Miso), `04-rail-1024-light.png` **1024×900** (media-query rail).
- 1440 and 1024 rendered in headless Chrome at DPR 1; dark via `prefers-color-scheme: dark`.
- No file outside `docs/design/sidebar/**` was written; no git command was run.
