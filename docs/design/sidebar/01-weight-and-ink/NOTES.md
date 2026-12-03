# D1 · Quiet column — weight + ink

**Folder:** `docs/design/sidebar/01-weight-and-ink/` · **Scope:** left column + pets list (t2, direction 1 of 3)
**Mockup only.** No app source edited, no CDN, no webfont, no network, no git. The shell around the column is context (a scoped “Bella” overview page); the three columns under **Row states** are the specimen.

**Not in this direction:** the top bar is neutral context, and the collapse toggle stays in the brand row. Moving the toggle into the navbar and letting the nav carry the page heading are the separate top-nav exploration, so this mock does not pre-judge them.

## Intent

The owner reads the active pill as heavy. The measured reason (REFERENCES §0) is that the pill is a **large area at only 1.09:1** against paper in light and **1.81:1** in dark — it has visual mass without carrying information. This direction removes the container entirely and makes selection typographic: a **wider 280 px column**, **24 px gutters**, **52 px single-line rows** with a **6 px gap**, and an active label that steps **14.5 px / 500 / muted → 15 px / 700 / ink**. One 2 px accent ring on the avatar is the non-colour cue. Hover is the same ink lift with a 1.5 px muted ring. **No row background is painted in any state.**

This is the most “quiet” of the three and the cleanest test of the owner’s own hypothesis (`OWNER-REFERENCES.md`: “bold weight as the selection signal”).

## The row, state by state

| State | Name | Status | Avatar | Row fill |
|---|---|---|---|---|
| **Default** | 14.5 px / 500, `--muted` | 11.5 px / 450, `--muted` + 6 px status dot | plain tint | **none** |
| **Hover** | 14.5 px / 550, `--ink` | unchanged | 1.5 px `--muted` ring, 2 px offset | **none** |
| **Selected** | **15 px / 700**, `--ink` | 11.5 px / 500, `--muted` | **2 px `--accent` ring**, 2 px offset | **none** |

All rows are links; the selected row carries `aria-current="page"`. Status is always **text + dot** (never colour alone). The mock’s specimen rows are `div`s (not focusable); the live column rows are anchors.

### Brand, All pets, Add pet

- **Brand row (64 px):** the owner’s mark at 32 px + wordmark **18 px** (“Pet” 400 ink, “Log” 700 accent) as one link home. A quiet 28 px `PanelLeft` toggle sits at the right with 24 px air; no fill at rest.
- **All pets:** a 44 px destination row at the top of the list — 18 px grid icon, “All pets” 13.5 px / 550, count “6” at the right. Hover raises the label to ink and the icon to accent. It is not a chip or a button box.
- **Add pet:** a quiet 44 px text row under the last pet (`+` 16 px, “Add pet” 13 px / 500, 20 px below the list). It scrolls with the list, matching the current product decision. Hover goes ink; no outline appears.

## Density and type decisions (measured in the mock)

| Item | Value |
|---|---|
| Expanded column / rail | **280 px / 72 px** |
| Brand row | 64 px, padding-inline 24 px |
| Sidebar gutter | **24 px** (brand, overline, avatars, All pets all register at x = 24) |
| Section overline | 10.5 px / 700, tracking 0.16 em, uppercase, muted |
| All pets row | 44 px tall, 13.5 px / 550 |
| Pet list top offset | 16 px after All pets |
| **Row height** | **52 px** |
| **Row gap** | **6 px** |
| Row surface inset | 12 px (transparent; exists only for the hover/selected hit area) |
| Avatar | 32 px |
| **Name** | **14.5 px / 500 → 15 px / 700 selected** |
| **Status** | **11.5 px / 450 → 500 selected**, 6 px dot, 6 px gap |
| Add pet | 44 px tall, 13 px / 500, 20 px above |
| Rail | 40 px tiles, 16 px gutters, 4 px gap, 7 px status dot with a 2 px paper ring |

**Rail arithmetic:** 72 = 16 + 40 + 16. The selected rail tile is the same 32 px avatar with the same 2 px accent ring; the status dot rides the avatar. The rail carries `aria-label` + `title` (“Bella — 1 overdue”) because the label is not visible.

**Alignment:** the sidebar’s text column is 24 px, matching the app’s 24 px page gutter, so the brand, overline, avatars and All pets icon share one edge. There is no 16-vs-24 step inside the column.

## What feels less cramped — and what might not

- **Less cramped:** 24 px gutters (vs the current 16 px `px-4`), +40 px column width, 52 px rows with a 6 px gap, and a single-line row that uses the extra width for the status instead of stacking two small lines. The status never collides with the name at 280 px (measured in the mock: the longest name is 50.6 px and the widest status — dot + “due in 25 days” — is 92.6 px, with 231 px of usable row width).
- **Still not solved:** the selected name is **1 px larger**, so the name and the right-aligned status shift by a small amount when selection changes. If zero layout movement is a requirement, keep 14.5 px and use 700 only (the weight signal survives; the size step is the optional part). Also, a single-line row gives status less prominence than today’s two-line row; if status is the main reason the sidebar exists, D2/D3 are better.

## Accessibility (computed from the token hexes)

| Pair | Light | Dark | Use here |
|---|---|---|---|
| ink / paper | 16.41:1 | 15.97:1 | selected + hover name |
| muted / paper | 5.36:1 | 7.20:1 | default name, status, overline |
| accent / paper | 6.03:1 | 8.78:1 | selected ring, focus ring |
| accent-soft / paper | 1.09:1 | 1.81:1 | **removed** (the old pill) |
| hairline / paper | 1.16:1 | 1.43:1 | borders only — never state |
| overdue / paper | 6.17:1 | 7.09:1 | dot + text |
| due-soon / paper | 4.73:1 | 9.64:1 | dot + text |
| up-to-date / paper | 6.01:1 | 9.65:1 | dot + text |

- The pure ink-vs-muted text difference is **3.06:1 light / 2.22:1 dark**. That is not enough on its own, especially in dark, so the **2 px accent ring** is the state cue that meets WCAG 1.4.11 (6.03 / 8.78); the weight change is non-colour and the ring is a shape, so selection is never colour alone.
- **Focus** is a 2 px accent **row** outline at 2 px offset (keyboard only, not shown in the captures). It is distinct from the selected avatar-only ring; a selected+focused row shows both.
- Status is always **text + dot**; the dot is decorative reinforcement. 11.5 px status passes 4.5:1 at its worst in light (due-soon 4.73:1) — do not shrink it further.
- Rail tile accessible name is “Name — status”; the dot is not the accessible label. `aria-current="page"` stays on the selected rail tile.
- **Mock limitation:** the embedded mark is the light artwork. Its deep-green tile is 1.49:1 on the dark paper, so the dark capture understates the real brand tile (the app has a lighter `--mark-tile` in dark, `07 §4.4`). Production must use the dark mark token.

## Implementation cost

**S/M — CSS and one component.** No new dependencies, no new lazy islands.

- `src/components/layout/AppSidebar.tsx`: change the literal expanded width 240 → 280, increase the brand and list gutters to 24, set rows to 52 px / 6 px gap / 32 px avatars, make the name and status single-line, add the All-pets row (reuse the existing `sidebar-all-pets` test id), and express the selected row as `text-ink font-bold` rather than `bg-sidebar-accent`. The status is already a text node, so aria-labels stay valid.
- `src/styles/tokens.css`: `--sidebar-width` 240 → 280; add row-height/gap tokens if the compact-density rule is kept (selection is density-invariant: only spacing changes).
- `src/index.css` or the row classes: add the avatar ring (selected/hover) and the 2 px focus outline; delete the `.app-nav-item[data-active]` fill branch.
- **e2e:** `layout.spec.ts` still passes — the toggle stays in the brand row with 24 px air, and the page title gutter is unchanged. Keep `sidebar-pet-*`, `sidebar-all-pets`, `sidebar-add-pet`, `sidebar-pets` test ids and `aria-current`. The one behavioural change to agree with the owner: this mock lets the rail appear at **1024** (`@media (max-width: 1024px)`), while the app currently forces rail only **below** 1024; adopting the mock’s breakpoint touches `FORCED_RAIL_BELOW`/`resize.spec`. That is a supersession, not a free change.
- Risk: the selected 1 px size step can cause a tiny layout shift; dropping it is a one-line change.

## Verification

- `index.html` — inline CSS, base64 mark, system fonts only; no network requests, no JavaScript.
- Captures (all verified by reading the PNG header): `01-1440-light.png` **1440×900**, `02-1440-dark.png` **1440×900**, `03-hover-1440-light.png` **1440×900** (real pointer hover on Miso), `04-rail-1024-light.png` **1024×900** (media-query rail).
- 1440 and 1024 rendered in headless Chrome at DPR 1; dark via `prefers-color-scheme: dark`.
- No file outside `docs/design/sidebar/**` was written; no git command was run.
