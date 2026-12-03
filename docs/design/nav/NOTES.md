# Active-state pass (t7) — NOTES

**Status:** mockup only, not implemented. **Scope:** the three bands under review — `01-title-band`, `02-weight-air`, `04-scope-band` — with Home, Appointments and Vaccinations current on household routes. No `src/**` edit, no git command, no CDN/webfont, no network.

**Deliverables**

| File | What it is |
|---|---|
| `01-title-band/active-appointments-1440.png` | Appointments current, Home and the rest at rest, 1440×900 light |
| `01-title-band/active-vaccinations-1440.png` | Vaccinations current, 1440×900 light |
| `02-weight-air/active-appointments-1440.png`, `02-weight-air/active-vaccinations-1440.png` | same two states |
| `04-scope-band/active-appointments-1440.png`, `04-scope-band/active-vaccinations-1440.png` | same two states |
| `compare-active.png` | Contact sheet, rows = 01 / 02 / 04, columns = Home / Appointments / Vaccinations, identical crop, no scaling (3840×444) |
| `_build/measure-active.json` | Every link’s x/width (and the hidden ones), h1 x/width/text width, gaps, row/nav widths, computed type/colour, per state |

The active states are opened with `?screen=home&active=appointments` and `?screen=home&active=vaccinations`. The household Appointments and household Vaccinations pages were added to 01/02/04 as the state context (`_build/page-appointments.html`, `_build/page-vaccinations-household.html`); they reuse the existing toolbar/table components and the seeded demo data. `03-masthead` is not in this series. **No earlier frame changed:** all 25 pre-existing PNGs (01–04 home/pet/dark/1024/hover) are SHA-256-identical before and after this pass.

**Measurement method.** Playwright/Chromium from `file://`, 1440×900, light, reduced motion; `getBoundingClientRect()` on the h1, the nav and every `[data-nav]` link. `x`/`width` are CSS pixels, one decimal. “Non-active” means the link had no `aria-current="page"` in both compared states. For 01 the current section is the h1, so all four nav links qualify as non-active. The JSON also records hidden links at x=0/width=0.

## Measured states

### 01 · Title Band

| State | h1: text, x, block width / text width | Nav row: x, width | Visible links: x / width (all 13 px / 500) |
|---|---|---|---|
| Home | `Home`, x **327**, block **149.6** / text **64.2** | **496.6**, **502.8** | Appointments 496.6/128.9 · Vaccinations 627.5/142.9 · Health Records 772.4/136.8 · Journal 911.3/88.2 |
| Appointments | `Appointments`, x **327**, block **151.8** / text **151.8** | **498.8**, **452.3** | Home 498.8/78.5 · Vaccinations 579.3/142.9 · Health Records 724.2/136.8 · Journal 863.0/88.2 |
| Vaccinations | `Vaccinations`, x **327**, block **149.6** / text **137.1** | **496.6**, **438.4** | Home 496.6/78.5 · Appointments 577.1/128.9 · Health Records 708.0/136.8 · Journal 846.8/88.2 |

- The current section is **not in the nav at all** — it is the h1 (hidden link, no `aria-current` in the nav). 4 visible links in every state; 3 different orderings.
- Gaps between the 4 links are 2 px in every state; the row itself is not stable.
- **Max shift of a non-active link: 80.5 px** — Appointments x 496.6 (Home state) → 577.1 (Vaccinations state), width unchanged 128.9. Cause: in Home, Appointments is first because Home is in the title; in Vaccinations, Home is first, so Appointments is second.
- **Row/nav width changes: 64.4 px** — 502.8 / 452.3 / 438.4. Different four-link sets, not a weight effect.
- h1 x is fixed at 327; the h1 *block* width moves only 2.2 px (149.6 / 151.8 / 149.6) because the `HOUSEHOLD · 6 PETS` overline controls the column width. The visible **title text** changes much more: 64.2 / 151.8 / 137.1 (87.6 px).

### 02 · Weight & Air

| State | h1 (visually absent) | Nav zone / link row | Visible links: x / width (★ current) |
|---|---|---|---|
| Home | sr-only `Home`, x 239, 1×1 (text 77.7) | zone **910.4**; row x **377.6**, **491.6** | ★Home 377.6/**81.8** 16/700 · Appointments 461.4/104.9 · Vaccinations 568.3/119.9 · Health Records 690.2/112.8 · Journal 805.0/64.2 |
| Appointments | sr-only `Appointments`, x 239, 1×1 (text 186.3) | zone **910.4**; row x **377.6**, **503.5** | Home 377.6/54.5 · ★Appointments 434.1/**144.1** · Vaccinations 580.2/119.9 · Health Records 702.1/112.8 · Journal 816.9/64.2 |
| Vaccinations | sr-only `Vaccinations`, x 239, 1×1 (text 169.0) | zone **910.4**; row x **377.6**, **500.9** | Home 377.6/54.5 · Appointments 434.1/104.9 · ★Vaccinations 541.0/**156.5** · Health Records 699.5/112.8 · Journal 814.3/64.2 |

- 5 links in every state, same order (`home, appointments, vaccinations, records, journal`); 1 order variant; gaps 2 px in every state.
- **The active item enlarges from 13/500 to 16/700 and gains inline padding:** Home 54.5 → 81.8 (**+27.3**), Appointments 104.9 → 144.1 (**+39.2**), Vaccinations 119.9 → 156.5 (**+36.6**). The row is left-aligned at x=377.6; the extra width goes to the right and pushes the following links.
- **Max shift of a non-active link: 27.3 px** — Appointments x 461.4 (Home state) → 434.1 (Vaccinations state); its width stays 104.9. The Home active item is 27.3 px wider than Home at rest, so Appointments sits 27.3 px further right in Home than in Vaccinations. Max shift of *any* link: **39.2 px** (Vaccinations 580.2 → 541.0 when it becomes active; width 119.9 → 156.5).
- **Nav total width:** the flex zone stays **910.4 px** (it is `flex:1`), but the link row changes **11.9 px** (491.6 / 503.5 / 500.9). The row width is not stable even though the container is.
- **h1:** visually absent. The h1 is sr-only at x=239 with a 1×1 box; its text changes from Home to Appointments/Vaccinations for semantics (28 px / 700, clipped), but no title is visible in any state.

### 04 · Scope Band

| State | h1: text, x, block width / text width | Nav row: x, width | Visible links: x / width (★ current; rest 13/500, active 13/600) |
|---|---|---|---|
| Home | `Household`, x **304**, **141.8** / **116.1** | **533.0**, **614.0** | ★Home 533.0/80.2 · Appointments 621.2/129.9 · Vaccinations 759.1/144.9 · Health Records 912.0/137.8 · Journal 1057.8/89.2 |
| Appointments | `Household`, x **304**, **141.8** / **116.1** | **532.2**, **615.5** | Home 532.2/79.5 · ★Appointments 619.7/132.2 · Vaccinations 759.9/144.9 · Health Records 912.8/137.8 · Journal 1058.6/89.2 |
| Vaccinations | `Household`, x **304**, **141.8** / **116.1** | **532.4**, **615.3** | Home 532.4/79.5 · Appointments 619.8/129.9 · ★Vaccinations 757.8/146.9 · Health Records 912.6/137.8 · Journal 1058.5/89.2 |

- 5 links in every state, same order; 1 order variant; gaps 8 px in every state.
- **Max shift of a non-active link: 1.4 px** — Appointments x 621.2 → 619.8, width 129.9 unchanged. **Max shift of any link: 2.1 px** — Vaccinations when it becomes active (x 759.9 → 757.8, width 144.9 → 146.9). **Row/nav width changes: 1.5–1.6 px** (614.0 / 615.5 / 615.3; row 614.0 / 615.6 / 615.2).
- **h1:** fixed `Household` at x=304 in all states; block 141.8 and text 116.1 unchanged. The scope title does not follow the active item.

## The three questions, answered in numbers

### 1. Does the row keep its order and spacing when the current item changes?

| Direction | Order | Item count | Gaps | Max non-active shift | Row width change | Verdict |
|---|---|---|---|---|---|---|
| 01 · Title Band | **3 variants** — each state removes a different section | 4 every state | 2 px constant | **80.5 px** | **64.4 px** | **No.** The current section leaves the row; the surviving links refill the gap and shift up to 80.5 px. |
| 02 · Weight & Air | **1 variant** — fixed 5, fixed order | 5 every state | 2 px constant | **27.3 px** | **11.9 px** | **Order yes, spacing no.** The active item’s 16/700 + padding grows it by 27–39 px, pushing neighbours up to 27.3 px. |
| 04 · Scope Band | **1 variant** — fixed 5, fixed order | 5 every state | 8 px constant | **1.4 px** | **1.6 px** | **Yes.** The 600 weight adds ≤2.1 px to the active item itself; no non-active link moves more than 1.4 px. |

**Any jump over 2 px is called out:**

- **01 — 80.5 px non-active shift / 64.4 px row change → fail.** Verdict: 01 is not a stable row. If the owner wants a fixed five-link row, 01 cannot deliver it; the promotion is the movement.
- **02 — 27.3 px non-active shift / 11.9 px row change → fail the 2 px stability bar.** Verdict: the row order is fixed, but the 16/700 enlargement visibly pushes the neighbours. If 02 is selected, either reserve the active width (e.g. a fixed min-width per item) or keep 13 px and let weight/dot alone carry the selection; otherwise the row reflows on every navigation.
- **04 — 1.4 px non-active / 1.6 px row change → pass.** The largest movement anywhere is **2.1 px**, on the active Vaccinations item itself when its weight goes 500 → 600 (width 144.9 → 146.9); that is 0.1 px over the 2 px line and affects the active item only. Verdict: no material reflow; the five-link row is stable.

### 2. Does the title change, stay, or not exist?

| Direction | Visible title | h1 in the three states | h1 x / block width / text width | Verdict |
|---|---|---|---|---|
| 01 · Title Band | **Section title** in the band | `Home` → `Appointments` → `Vaccinations` | x **327** fixed; block 149.6 / 151.8 / 149.6 (2.2 px); text 64.2 / 151.8 / 137.1 (87.6 px) | **Changes with the active item.** The overline (household scope) stays put; the h1 is the current section; the matching nav link is hidden. |
| 02 · Weight & Air | **No visible title** | sr-only `Home` → `Appointments` → `Vaccinations` | x 239; 1×1 box in every state (text widths 77.7 / 186.3 / 169.0 are clipped) | **Does not exist visually.** There is a semantic h1 for the page, but nothing in the band changes size/position for it. |
| 04 · Scope Band | **Scope title** in the band | `Household` → `Household` → `Household` | x **304**, block **141.8**, text **116.1** in all states (0.0 px change) | **Stays fixed.** The section moves only inside the nav; the scope title is independent of the active item. |

### 3. In 01, when Appointments is current, do the four remaining links read as second-class beside the promoted 24 px title?

Yes — and the numbers show why.

- The active identity is the h1: **24 px / 600 / rgb(27, 26, 24)**, with the 2 px accent underline; text width 151.8; ink contrast 16.4:1 on paper.
- The four remaining nav links are **13 px / 500 / rgb(107, 102, 96)**, no `aria-current`, no underline: Home 78.5 px wide; Vaccinations 142.9; Health Records 136.8; Journal 88.2; muted contrast 5.4:1.
- Ratios: **24 / 13 = 1.85×** the size; **600 / 500 = +100 weight**; ink vs muted (**16.4:1 vs 5.4:1**). The active identity is not in the row at all.
- They are not *disabled* — they are the same 13/500 as 02’s and 04’s rest links, and one step heavier than today’s 13/400 rest links — but beside a promoted 24 px title they are visibly secondary. **Verdict: yes, they read second-class; this is exactly the owner’s concern, and 01’s promotion is the cause.**
- Context in the same Appointments state:
  - **02:** active Appointments **16 px / 700** ink; the four others **13 px / 500** muted; size ratio 1.23×, weight +200; the active stays in the row.
  - **04:** active Appointments **13 px / 600** ink with a 2 px underline; the four others **13 px / 500** muted; size ratio 1.00×, weight +100; the five stay peers.

## Contact sheet

`compare-active.png` is 3840×444. Rows are 01 / 02 / 04; columns are Home / Appointments / Vaccinations. Every cell is the **same crop** (`x 240–1440`, `y 0–100`) from the shipped 1440×900 light PNGs, with **no scaling**; the left 176 px gutter carries the row labels and the top strip the column labels. The footer repeats the headline numbers (max non-active shift 80.5 / 27.3 / 1.4 px; row width change 64.4 / 11.9 / 1.6 px). The sheet was composed by `_build/compare-active.py` from the nine PNGs, not re-rendered at a different size.

What it shows at a glance:
- **01** — the title word changes, the row loses the current item, and the four survivors shift a slot; the Home column has no Home link, the Appointments column has no Appointments link, the Vaccinations column has no Vaccinations link.
- **02** — the active word grows (16/700 + dot), and the row physically extends to the right; the same five labels remain, in the same order.
- **04** — the scope title is identical in all three columns; the underline moves across the five equal labels; the row is effectively still.

## Verification

- Build: `python3 docs/design/nav/_build/build.py`; render: `PLAYWRIGHT_BROWSERS_PATH=0 node docs/design/nav/_build/render.mjs` → **31 shipped frames** total (25 pre-existing + 6 active-state renders); every 1440 frame measured 1440×900; 0 external requests, 0 page errors, 0 topbar/nav overflow, `scrollWidth == viewport`.
- Measurement: `PLAYWRIGHT_BROWSERS_PATH=0 node docs/design/nav/_build/measure-active.mjs` → `_build/measure-active.json` (all five links per state, including the hidden one, plus h1/nav/row geometry and computed styles).
- Contact sheet: `python3 docs/design/nav/_build/compare-active.py` → `compare-active.png` (3840×444).
- **No earlier design changed:** SHA-256 of all 25 pre-existing PNGs was captured before the rebuild and is identical after it (`_build/prev-active-hashes.json`); the new pages are hidden in the old states.
- No `src/**` edits and no git command was run. The new state renders are light only, as requested; no dark pass was made for Appointments/Vaccinations.

## Not claimed / caveats

- The household Appointments and Vaccinations content pages are mockup context for the band states, built from the seeded data; they are not a re-spec of those pages.
- The h1 “width” is reported twice for 01: the element block width (over-constrained by the overline) and the text width (the real title width). The table quotes both so the 2.2 px block change is not mistaken for the 87.6 px title change.
- The 02 h1 is sr-only; its x/width are the clipped 1×1 box, and its 28 px font size is the user-agent default for an unstyled h1, not a visible design choice. The “title does not exist” answer is visual.
- Contrast ratios are computed from tokens (REFERENCES §0), not sampled from the PNGs. “Non-active” excludes a link that is current in either compared state; the JSON also reports a max over any visible link for context.
