# V2 · Unified toolbar — section pages

**Status:** mockup, not implemented. **Scope:** the page head of the four section pages; the frozen shell (280/248 px sidebar, 76 px band, 24 px gutter, table frame) is rebuilt only so the toolbar can be judged in context. No `src/**` file was touched, no dependency was added, nothing loads from the network. All layout numbers below are read from the rendered PNGs/`measure.json`, not from CSS arithmetic; the two counterfactual figures are labelled as such.

**Screens:** Vaccinations (pet scope, Bella, 8 rows) and Appointments (pet scope, Bella, Upcoming, 1 visit) at 1440×900 light + dark and 1024×768 light, deviceScaleFactor 1, rendered from `file://`.

## The idea

One row owns the page head:

```
1440  [ h1 ]  Status [All statuses]  Vaccine [All vaccines]   8 doses · 1 pet · 1 overdue …… [ + Add vaccination ]
1024  [ h1 ] ………………………………………………………………………………………………………………………………………… [ + Add vaccination ]
      Status [All statuses]  Vaccine [All vaccines] ………………………………………… 8 doses · 1 pet · 1 overdue
```

The band keeps its nav-02 job (it says where you are); the toolbar puts the content's identity, its secondary controls, its count and its one primary action on one axis. The table starts immediately under it.

## Files

| File | What it is |
|---|---|
| [`index.html`](./index.html) | Self-contained mockup. Tokens copied from `src/styles/tokens.css`; Lucide geometry inlined as an SVG sprite; the shipped PetLog mark embedded as a base64 PNG; all CSS/JS inline. State via `?page=vaccinations|appointments&theme=light|dark` |
| [`screenshots/vaccinations-1440-light.png`](./screenshots/vaccinations-1440-light.png) | Vaccinations, 1440×900, light |
| [`screenshots/vaccinations-1440-dark.png`](./screenshots/vaccinations-1440-dark.png) | Vaccinations, 1440×900, dark |
| [`screenshots/vaccinations-1024-light.png`](./screenshots/vaccinations-1024-light.png) | Vaccinations, 1024×768, light — the wrapped state |
| [`screenshots/vaccinations-1024-wrap.png`](./screenshots/vaccinations-1024-wrap.png) | 1024×260 crop of the same frame: band + two-line toolbar + table top |
| [`screenshots/appointments-1440-light.png`](./screenshots/appointments-1440-light.png) | Appointments, 1440×900, light |
| [`screenshots/appointments-1440-dark.png`](./screenshots/appointments-1440-dark.png) | Appointments, 1440×900, dark |
| [`screenshots/appointments-1024-light.png`](./screenshots/appointments-1024-light.png) | Appointments, 1024×768, light — one row, tabs inline |
| [`measure.json`](./measure.json) | Every rect below at both widths, both pages, both themes |
| [`_build/render.mjs`](./_build/render.mjs) / [`_build/measure.mjs`](./_build/measure.mjs) | Playwright render + measurement (build-time only) |
| [`_build/inline.py`](./_build/inline.py) | Builds the self-contained `index.html` from the sprite + mark |
| [`_build/verify.mjs`](./_build/verify.mjs) | Read-only check: exact PNG sizes, measurement contract, no-network self-containment |

Re-render (from `pet-health-react/`):

```bash
PLAYWRIGHT_BROWSERS_PATH=0 node docs/design/section-pages/v2-toolbar/_build/render.mjs
PLAYWRIGHT_BROWSERS_PATH=0 node docs/design/section-pages/v2-toolbar/_build/measure.mjs
node docs/design/section-pages/v2-toolbar/_build/verify.mjs   # 81/81 checks
```

## The 1440 row, measured

Band bottom `y = 76`; content top `y = 100`; content column `x = 304…1416` (1112 px). All rects are viewport px at deviceScaleFactor 1.

| Element | Vaccinations | Appointments |
|---|---|---|
| Toolbar | `304, 100 → 1416, 148` — **48 px high** | `304, 100 → 1416, 148` — 48 px |
| h1 | `304, 112 → 405.77, 136` — 101.77×24, **17/600**, ink | `304, 112 → 416.67, 136` — 112.67×24 |
| Controls block | `429.77 … 792.42` — 362.66 wide | `440.67 … 740.83` — 300.16 wide |
| Control 1 | `Status` caption 429.77…466.05 + `All statuses` select `474.05, 108 → 593.05, 140` (119×32) | `Upcoming|Past` group `440.67…579.08` (138.41×32) |
| Control 2 | `Vaccine` caption 609.05…653.42 + `All vaccines` select `661.42, 108 → 792.42, 140` (131×32) | 1 px rule `591.08…592.08`; `Table|Calendar` group `604.08…740.83` (136.75×32) |
| Count | `816.42, 115 → 978.45, 133` (162.03×18, 13 px muted) | `764.83, 115 → 801.14, 133` (36.31×18) |
| Action | `1266.58, 108 → 1416, 140` — **149.42×32**, right edge = content right | `1307.69, 108 → 1416, 140` — 108.31×32 |
| Table top | **172** (card 304…1416, 401.5 high for 8 rows) | **172** (card 304…1416, 86.5 high for 1 row) |
| Gaps | band→toolbar 24; title→controls 24; controls→count 24; count→action 288.13; toolbar→table 24 | title→controls 24; controls→count 24; count→action 323.55 |

One-row demand (a counterfactual: the four measured child widths + 3 × 24 px column gap): **847.88 px** of the 1112 px column on Vaccinations, **629.45 px** on Appointments. The primary action's right edge and the table's right edge both land on `1416` in every state (`actionToColumnRightPx = 0`, `tableToColumnRightPx = 0`).

### What this replaces (read off `t24-pet-section-1440-light.png`)

| | Shipped page | V2 at 1440 | Δ |
|---|---|---|---|
| Page head above the table | action row `100…132`, then the filter row (label ink `157…168`, selects `174…205`) | one row `100…148` | −58 px |
| Table top | **230** | **172** | **−58 px** |
| Header stack (content top → table) | 130 px | 72 px | −58 px |
| Left of the top-right action | empty air `x = 304…1200`, `y = 100…132` | h1 + 2 captions + 2 selects + count occupy `304…978.45` | filled |
| Count's right edge | `1415` (pinned to the table edge) | `978.45` | **436.55 px left** |
| Filter captions | above the selects (`y = 157…168`) | inline, left of each select (`y = 116…132`) | same words, same 12/16 muted step |

## The 1024 wrap — deliberate, and only where it is needed

At 1024 the column is `272…1000`, **728 px**. The Vaccinations row needs **847.88 px** (119.88 px more than the column), so that toolbar opts into the two-line masthead (`data-wrap="masthead"`). Appointments needs **629.45 px** and therefore keeps its single line; the tabs never leave the row.

**Order when the row wraps** (grid areas `"title action" / "controls count"`, 24 px column gap, **8 px row gap**):

| Line | Items | Measured |
|---|---|---|
| 1 | `h1` left, primary action right | title `272, 104 → 373.77, 128`; action `850.58, 100 → 1000, 132`; gap 476.81 |
| 2 | captions + filters left, count right | controls `272, 140 → 634.66, 172`; count `837.97, 147 → 1000, 165`; gap 203.31 |

- **The filters do not split.** Each caption + select is one `.filter-field`; the whole controls block is one grid item, so it moves as a unit. The tabs, likewise, are two `.segmented` groups plus a 1 px rule in one block; a group never breaks across lines.
- **The count stays on the control line.** It is `justify-self: end` in the second row, right edge exactly `1000` — the table's right edge. It is no longer an orphan right fragment: the controls anchor the left of that line. At 1440 the count is instead the quiet middle item (`816.42…978.45`), 437.55 px from the column edge.
- **The action keeps the top-right corner** and the table's right edge in both layouts; it never drops below the filters.
- **Toolbar height:** 48 px at 1440, **72 px** at 1024 on Vaccinations. Table top: **196** at 1024 (−34 px vs the shipped 230) — the gain is smaller at the floor because the masthead costs a line.
- **Appointments at 1024:** toolbar stays **48 px**, table top **172** (−58 px). Its row is `h1 272…384.67`, tabs `408.67…708.83`, count `732.83…769.14`, action `891.69…1000`; one-row demand 629.45 of 728 (98.55 px slack).
- **Breakpoint:** 1180 px, not the 1024 floor. The one-row demand (847.88) plus the shell (248 sidebar + 48 gutters = 296) needs a viewport ≥ 1143.88 px; 1180 keeps ≥ 36 px of margin, so the one-line form never runs against the column edge between 1180 and 1279.
- **If the owner prefers one masthead rule for every section page**, opt Appointments in as well (`data-wrap="masthead"`): the tabs and count move to line 2 as a unit and the only cost is the projected +24 px (toolbar 48→72, table top 172→196). It is not the recommendation because 629.45 px fits 728 px comfortably.

## Appointments: tabs are not a second class of citizen

The two shipped `ToggleGroup`s (Upcoming/Past, Table/Calendar) are massaged into the same row rather than restyled into something new: same 32 px item height, 10 px radius, 2 px intra-group gap, 10 px padding, `--text-body` 14/20. Two changes beyond a straight move:

1. **A 1 px rule** (`591.08…592.08`, 16 px tall, `--hairline`) separates status from view. With four words in one row the pair needs a boundary; a caption ("Status", "View") would have cost two more labels and ≈80 px (the measured 36.28 px `Status` caption + 8 px gap, plus ≈35.5 px for `View` + gap).
2. **The unselected item is muted, selected is ink** (selected keeps the shipped `bg-muted`). The shipped toggle only changes the fill from paper `#faf8f5` to paper-raised `#f5f1eb`; with the controls inline at 14 px that 4 % step is not enough to read at a glance. Text colour does the work; the fill remains as a second, redundant cue. (This is the one place the mockup departs from the shipped component styling.)

The count ("1 visit") sits after the tabs at 1440 (`764.83…801.14`) and is not pushed to the right; at 1024 it stays inline at `732.83…769.14` because this page does not wrap.

## What it fixes

- **The top-left air is gone.** The old row had one 149 px control at `x = 1267…1416` and nothing to its left for ~963 px; V2 puts six elements (h1, two captions, two selects, count) across `x = 304…978` on the same axis.
- **Two right-stacked fragments become one row.** The orphan action (old `y = 100…132`, right edge 1416) and the separate filter row (old label ink `y = 157…168`, selects `174…205`, count pinned at `1254…1415`) collapse into one 48 px row; the count's ink ends 436.55 px further left (`1415 → 978.45`), and its box sits 437.55 px from the column edge.
- **The table gains 58 px at 1440 and at 1024 on Appointments, 34 px at 1024 on Vaccinations.** Table top: 230 → 172 / 172 / 196.
- **The hovered/visited action no longer floats alone.** Every state keeps the action's right edge on the content column and the table's right edge (`0 px` gap in all 6 measured states).
- **The filter names survive.** Rather than deleting the `Status` / `Vaccine` captions, V2 moves them from above the select to its left at the same 12/16 muted step (36.28 px and 44.38 px wide); no information is lost and the row still fits at 1440.
- **Appointments proves the pattern is not "two dropdowns".** The tabs variant fits in one line at 1440 and at 1024; only the select variant needs the masthead.

## What it costs

- **A visible page title returns, and it repeats the band.** "Vaccinations" now renders twice in the viewport: as the band's current link (16/700) and as the content h1 (17/600). That is the price of the left anchor the owner asked for. It also has a semantic cost: the band's sr-only `h1`/`page-title` must yield to this visible h1 (or become the pet name), and the route's document-title logic needs a decision. The mockup proposes one h1 per page, in the content; the hidden inactive section is `display:none`, so only one is exposed.
- **The 1024 masthead is 24 px taller than the one-row form.** Vaccinations pays 34 px less gain than 1440; the table still moves up 34 px vs the shipped page.
- **The 1024 wrap is 119.88 px of real overflow, not a taste call.** You cannot keep the current captions + full count + action on one 728 px line; something has to move.
- **The inline captions cost 96.66 px.** Without them the one-row demand at 1024 drops to 751.22 px — still 23.22 px over the column. Adding the `· 1 pet` cut below is what actually makes one line possible.
- **The count's "1 overdue" carries colour.** It is text, not colour alone, so 1.4.1 holds; but the row's only status signal is that red fragment (the table's chips are far below).
- **The tab divider and the muted unselected text are new pixels** in the Appointments row, i.e. a small styling drift from the shipped ToggleGroup (reason above).
- **Appointments' table is a fixture with one visit** because the page is pet-scoped and Upcoming. The full table behaviour (sort, manage dialog) is untouched and not mocked.

## What it leaves alone

- **The frozen band.** Rebuilt from nav 02: 76 px high (border at `y = 75`), 280 px sidebar (248 at 1024), 24 px gutter, breadcrumb `Household › Bella` (degrading to `HOUSEHOLD` at 10 px below 1280), five text links, current 16/700 + 6 px accent dot, right cluster Search · theme · avatar at `1244…1415`. The band's health badge data follows the 1440 reference frame (Vaccinations 3); the both-badges 1024 frame was used as the band-width ceiling while building the shell.
- **The sidebar.** 280/248 px, 52 px rows + 6 px gap, 32 px avatars with the 2 px accent ring + 2 px offset, status dots, All pets count, Add pet.
- **The table.** 16 px card radius, 1 px hairline border, 40 px header (sort chevrons in 14 px, active in ink), 44 px rows + 1 px rules, 12 px chips with icons, 28 px outline Manage buttons. The 8 Vaccinations rows are the shipped ones; Appointments is a one-visit Upcoming/Scheduled fixture (a shipped purpose string, shortened so the six columns fit 728 px without a horizontal scroll).
- **Tokens, type and font.** System stack; 17/24 600 `--text-heading` for the h1, 12/16 caption labels, 14/20 controls, 13/18 count, `--radius` 10, `--accent-soft`, status pairs; dark palette identical to `tokens.css` (primary `#57c7b6` on `#0d1113`, etc.).
- **No app source, no dependencies, no external request, no webfont.**

## What I would cut first if it must be tighter

Measured, in order:

1. **`· 1 pet` in the count — 38.92 px.** Redundant on a pet-scoped page: the breadcrumb already says Bella. One-row demand falls to **808.96 px** — still 80.96 px over the 1024 column.
2. **The two visible captions — 96.66 px.** With both cuts the demand is **712.3 px**, which fits the 728 px column with 15.7 px slack: one 48 px row at 1024 and the table rises from 196 to 172. I would not take this one: the filter names are worth more than 24 px. Captions alone (pet fragment kept) leave **751.22 px**, still 23.22 px over.
3. **If the owner wants a single line at 1024 without losing the captions**, the honest alternative is to drop the count on the 1024 Vaccinations page and let the table's chips carry status; that is a product decision, not a spacing one.

If the owner wants *more* title authority instead, `--text-title` (24/600) still fits the row at 1440 (measured slack is 264.12 px; the larger title projects to +42 px) and row 1 at 1024; the 17 px choice here is what makes V2 read as a toolbar rather than a reinstated page head.

## Checks / evidence

- Six PNGs, exact sizes: 1440×900 and 1024×768, deviceScaleFactor 1; the 1024 wrap crop is 1024×260.
- `render-report.json`: every frame `issues: []`, `externalRequests: []`, document `scrollWidth == viewport` (no horizontal overflow), band nav `scrollWidth == clientWidth` (no band overflow), no page errors.
- `measure.json`: `overlaps: 0` (toolbar slots), `horizontalOverflow: 0` and table `overflowPx: 0` in all six states; action right edge = table right edge = content column right edge (0 px) in all six. Band bottom is 76 in every state.
- The shell was checked against the reference PNG by pixel runs: sidebar avatar rows at `x = 34` land on identical y runs (`181…210`, `239…268`, …); the content column is `304…1416` at 1440 and `272…1000` at 1024; the band's overline ink is `363…505` and the right cluster `1244…1415`, both identical to the reference.
- **Known fidelity caveat:** the five band links follow the current `AppTopNav` padding/gap classes, so by Journal they sit ≤16 px right of the reference PNG's links (the band frame, the overline and the right cluster are pixel-aligned). The band is frozen and was not re-tuned; this is a mock-only drift.

## Implementation sketch (what a real change would be)

- `PageToolbar` grows the two slots V2 uses: a `title` (the page's h1) and `controls`; the count stays in the existing `meta` slot, the action in `actions`. The container becomes the 4-area grid above.
- The wrap is one class: `data-wrap="masthead"` on a toolbar whose measured row exceeds its column; the CSS swaps `grid-template-areas` at ≤1180 px. In the app this can be a page-level prop (Vaccinations `true`, Appointments `false`) or a `ResizeObserver` on the toolbar — the mockup demonstrates the former because it is the honest static equivalent.
- Vaccinations: lift the two `<Label>`s/`<NativeSelect>`s into `.filter-field`s in the controls slot; delete the stacked filter row and its 24 px section gap.
- Appointments: move the two `ToggleGroup`s into the controls slot; add the divider; keep the aria labels and `aria-pressed` values. The Pet column stays (the table is unchanged).
- Band: drop the sr-only `h1` (or move it to the pet name) and move `data-testid="page-title"` to the content h1; the e2e text assertions that read the band title need one update. `document.title` can keep using `band.documentTitle`.
