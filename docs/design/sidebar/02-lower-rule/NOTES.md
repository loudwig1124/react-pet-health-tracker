# D2 · Ledger — lower rule

**Folder:** `docs/design/sidebar/02-lower-rule/` · **Scope:** left column + pets list (t2, direction 2 of 3)
**Mockup only.** No app source edited, no CDN, no webfont, no network, no git. The shell around the column is context (a scoped “Bella” overview page); the three columns under **Row states** are the specimen.

**Not in this direction:** the top bar is neutral context, and the collapse toggle stays in the brand row. Moving the toggle into the navbar and letting the nav carry the page heading are the separate top-nav exploration, so this mock does not pre-judge them.

## Intent

A two-line messenger row ruled like a ledger: the resting row is already a line, so the selected row does not need a container — it becomes a **2 px accent lower rule**. The column is **264 px** with **20 px gutters**, rows are **58 px with no gap** and a **1 px hairline separator**, and the type is a two-line pair (14 px name / 12 px status). Hover only deepens the line and lifts the name to ink. **No row background is painted in any state.**

The current app row is already two lines (name + status in `AppSidebar.tsx`), so this is the direction with the least DOM churn: the shape stays; the selection mechanism and rhythm change.

## The row, state by state

| State | Name | Status | Separator | Row fill |
|---|---|---|---|---|
| **Default** | 14 px / 500, `--muted` | 12 px / 450, `--muted` + 6 px dot | 1 px `--hairline` | **none** |
| **Hover** | 14 px / 600, `--ink` | unchanged | deepens to ink at 26% (`color-mix`) | **none** |
| **Selected** | **14 px / 700, `--ink`** | 12 px / 500, `--muted` | **2 px `--accent` rule** (inset bottom shadow, no reflow) | **none** |

All rows are links; the selected row carries `aria-current="page"`. Status is text + dot. The specimen applies each state to all six rows so the state can be judged across statuses; in the live column only Bella is selected.

### Brand, All pets, Add pet

- **Brand row (64 px):** mark 32 + wordmark **17.5 px**, one link home; quiet 28 px toggle at the right, 20 px air.
- **All pets:** an **inline link in the section header** (`PETS ───── All pets →`, 12.5 px / 550) rather than its own row. This keeps the ledger uninterrupted and makes “All pets” read as a scope switch, not a seventh pet. Hover ink + accent arrow.
- **Add pet:** a quiet 44 px row under the last pet (`+` 16 px, “Add pet” 13 px / 530, 16 px below the list). Hover ink; no box.

## Density and type decisions (measured in the mock)

| Item | Value |
|---|---|
| Expanded column / rail | **264 px / 72 px** |
| Brand row | 64 px, padding-inline 20 px |
| Sidebar gutter | **20 px** (brand mark, overline, avatars, Add pet all register at x = 20) |
| Section overline | 10.5 px / 700, tracking 0.16 em, uppercase, muted, with a 1 px rule to the “All pets” link |
| All pets | 12.5 px / 550 inline link + 12 px arrow |
| Pet list top offset | 4 px; list has a 1 px hairline top |
| **Row height** | **58 px** |
| **Row gap** | **0 px** (hairline separators do the rowing) |
| Row inset / pad | 8 px / 8 px; content x = 20 |
| Avatar | 34 px |
| **Name** | **14 px / 500 → 600 hover → 700 selected** |
| **Status** | **12 px / 450 → 500 selected**, 6 px dot, 6 px gap, 2 px between lines |
| Add pet | 44 px tall, 13 px / 530, 16 px above |
| Rail | 40 px tiles, 16 px gutters, 4 px gap, 7 px dot with 2 px paper ring |
| Rail selected | 2 px accent rule under the 40 px tile (`left/right: 8 px`), echoing the row rule |

**Rail arithmetic:** 72 = 16 + 40 + 16. The rail keeps the same lower-rule language: selected = a 2 px rule under the tile; hover = a 1 px ink rule. Status dots remain on the avatars.

**Alignment:** the brand mark, overline and avatar circles all sit at **x = 20**; the row surface begins at x = 12 (8 px inset) so the hairline starts 8 px left of the content and runs to the mirrored inset. The page content keeps the app’s 24 px gutter, so there is a deliberate 4 px difference between the sidebar gutter and the page gutter. D1 is the direction that matches the page gutter exactly.

## What feels less cramped — and what might not

- **Less cramped:** +24 px column width and +4 px gutter over today, but most of the gain is vertical and typographic: 58 px rows, two lines with a 2 px gap, 12 px status over today’s 12 px caption on a 48 px row. The hairline separators replace boxes and give the column rhythm.
- **Still cramped?** The **264 px width** is only +24 px over today; the real gain is vertical and typographic. Both text lines fit with room (longest name 49.1 px, widest status 95.6 px at 12 px) because they stack. If the owner’s “cramped” means a visibly wider column, D1 is the stronger answer. If he dislikes rules as much as he dislikes fills, this whole direction fails on taste, not measurement.

## Accessibility (computed from the token hexes)

| Pair | Light | Dark | Use here |
|---|---|---|---|
| ink / paper | 16.41:1 | 15.97:1 | selected + hover name |
| muted / paper | 5.36:1 | 7.20:1 | default name, status, overline |
| accent / paper | 6.03:1 | 8.78:1 | selected 2 px rule, focus ring |
| accent-soft / paper | 1.09:1 | 1.81:1 | **removed** (the old pill) |
| hairline / paper | 1.16:1 | 1.43:1 | separator only — not state |
| **hover rule (ink 26% over hairline)** | **1.99:1** | **3.06:1** | supplement only |
| overdue / paper | 6.17:1 | 7.09:1 | dot + text |
| due-soon / paper | 4.73:1 | 9.64:1 | dot + text |
| up-to-date / paper | 6.01:1 | 9.65:1 | dot + text |

- The **selected 2 px accent rule** is the state cue that meets WCAG 1.4.11 (6.03 / 8.78) and is a shape, not colour alone; the selected name is also ink at 700. The ink-vs-muted text difference is only 3.06:1 light / 2.22:1 dark, so the rule is load-bearing.
- The **hover rule is 1.99:1 light / 3.06:1 dark**. Hover should not be the only state cue, so it is paired with the name going ink at 600 (text contrast 16.4 / 16.0). Deepening the hover rule to ink 32% would push it to 2.31 / 3.61, but that begins to compete with the accent rule; the present choice keeps hover quieter than current.
- **Focus** is a 2 px accent row outline at 2 px offset (keyboard only, not shown), distinct from the selected lower rule.
- Status is text + dot; 12 px passes AA normal text at its worst (due-soon 4.73:1 light). The hairline separators are decorative structure, not state.
- **Mock limitation:** the embedded mark is the light artwork; against the dark paper the tile is 1.49:1. Production should use the dark `--mark-tile` (`07 §4.4`).

## Implementation cost

**S/M — the lowest-churn of the three.** No new dependencies.

- `src/components/layout/AppSidebar.tsx`: keep the existing two-line row markup and test ids; change the literal expanded width 240 → 264, the row to 58 px, add the 1 px separators and the 2 px selected inset shadow, remove `hover:bg-sidebar-accent`, move “All pets” into the `PETS` header as a link, and make “Add pet” a text row rather than the bordered button. The current row already has name + status + dot, so no new data is needed.
- `src/index.css` / Tailwind classes: the lower-rule hover and selected pseudo/inset-shadow rules; keep `aria-current`.
- `src/styles/tokens.css`: `--sidebar-width` 240 → 264; add a row-height token if compact density stays.
- **e2e:** the existing `sidebar-pet-*` / `sidebar-all-pets` / `sidebar-add-pet` ids can be preserved; the aria-labels on rows stay. `layout.spec.ts` is unaffected (toggle air and the 24 px page gutter are unchanged). The 1024 capture uses a rail at `max-width: 1024px`, whereas the app currently forces the rail only below 1024 — adopting that would be a deliberate breakpoint change (`FORCED_RAIL_BELOW`, `resize.spec`).
- Risk: the separator colour deepens on hover only to 1.99:1 in light; if that is judged too quiet, deepen to ink 32% (2.31:1) or add a 1 px accent hairline on hover (but that begins to compete with selected).

## Verification

- `index.html` — inline CSS, base64 mark, system fonts only; no network requests, no JavaScript.
- Captures (verified by PNG header): `01-1440-light.png` **1440×900**, `02-1440-dark.png` **1440×900**, `03-hover-1440-light.png` **1440×900** (real pointer hover on Miso), `04-rail-1024-light.png` **1024×900** (media-query rail).
- 1440 and 1024 rendered in headless Chrome at DPR 1; dark via `prefers-color-scheme: dark`.
- No file outside `docs/design/sidebar/**` was written; no git command was run.
