# REVIEW — section pages design round (Vaccinations + Appointments, pet scope)

**Reviewer:** evaluator · **Date:** 2026-12-03 · **Round:** section pages (Appointments / Vaccinations / Health Records / Journal)
**Inputs:** [V1 page head](./v1-page-head/index.html), [V2 unified toolbar](./v2-toolbar/index.html), [V3 content-first](./v3-content-first/index.html) — mockups only; no app source changed.
**Deliverables:** [compare-1440-light.png](./compare-1440-light.png), [compare-1440-dark.png](./compare-1440-dark.png), [compare-1024-light.png](./compare-1024-light.png).
**Evidence:** [`_eval/measure-eval.json`](./_eval/measure-eval.json) (my measurements), [`_eval/render-report.json`](./_eval/render-report.json) (36 rendered frames), [`_eval/pixel-checks.json`](./_eval/pixel-checks.json) (band/still diffs), [`_eval/frames/`](./_eval/frames/) (raw PNGs), [`_eval/compare-today-1440-light.png`](./_eval/compare-today-1440-light.png) (today vs the three), [`_eval/compare-900-light.png`](./_eval/compare-900-light.png) (below-floor probe), [`_eval/band-fidelity-1440.png`](./_eval/band-fidelity-1440.png) (band pixel diff strip).

## Verdict

**Recommend V1 page head — 32/40**, conditional on three fixes before implementation (drop the duplicated pet scope from the meta line; correct the sidebar status typography; settle the band's `h1` handover). **V3 content-first 24/40** and **V2 unified toolbar 23/40** should not be implemented as delivered: V2 changes the frozen band and only appears to solve Appointments at 1024 because its fixture was shortened; V3 is the best 1024 layout but it leaves the section page headless, which is the problem this round exists to fix.

All paths below are relative to `pet-health-react/`.

---

## 1. The problem, in one paragraph

The shipped pet-scoped section page has no page-level identity: at 1440 its content column (x 304→1416, 1112 px) puts one 149.4×32 primary button at x 1266.6, y 100, and nothing to its left for 963 px; a separate filter row at y 156 then pushes the count ("8 doses · 1 pet · 1 overdue", 162×18) to the far right at x 1254–1416, y 188–206. At 1024 the same column (728 px) leaves the button at x 850.6 and the count at x 838–1000. Appointments repeats the pattern exactly (button 108.3×32 at 1307.7,100; tabs y 156; "1 visit" at 1379.7–1416, y 170–188). The frozen 76 px band already names the section (current nav) and the household/pet; the design task is to fill the top-left with information, restore a readable scan order, keep the primary action intact, work above selects **and** segmented tabs, survive 1024, and do all of that without changing the band.

## 2. Method — rendered and measured independently

- **Renders:** all three mockups were rendered from `file://` with Playwright Chromium **159.0.8154.6**, deviceScaleFactor 1, at **1440×900, 1024×768 and 900×800, light and dark, both pages**: 36 exact-viewport PNGs. Every frame is the exact viewport size; **0 external requests, 0 page errors, 0 console errors** in all 36 states ([render-report.json](./_eval/render-report.json)).
- **Measurements:** a separate live DOM pass (not the designers' JSON) at the same states; one record per state in [measure-eval.json](./_eval/measure-eval.json). Definitions: “table top” = table-card border-box top (same quantity as the app's 230/212 baselines); “first content” = first page block under the band; “secondary row” is `null` where the variant merged its controls into the first block (the controls rect is always recorded).
- **Today's pages:** the current production build (`dist/`, `vite preview`) was probed with the evaluator's own script ([probe-reference.mjs](./_eval/probe-reference.mjs)); the captures are [reference/live-app-vaccinations-1440-light.png](./_eval/reference/live-app-vaccinations-1440-light.png), `…-1024-light`, `live-app-appointments-1440-light.png`, `…-1024-light`, and the numbers are in [reference-app.json](./_eval/reference-app.json). The Vaccinations reference was validated against the t24 production still: **band, table card and filter row all mean diff 0.000**; only the sidebar differs (1.236 mean, 1.48 % of pixels > 8) because t24 predates the sidebar status-line fix. The live build is therefore the reference for both pages.
- **Designer stills were compared, not trusted:** all required stills are present at the right sizes. V1 and V2 stills are **pixel-for-pixel identical to my render** (mean diff 0.000 in all 12 checked states). V3's stills differ only at glyph-antialiasing level (mean 0.020–0.059, max 116) because V3 was captured in the branded Chrome channel (Chrome 158) rather than bundled Chromium 159 — no evidence of a stale frame or modified HTML. V2 additionally ships a 1024×260 wrap crop, which is a crop, not a viewport frame.

## 3. Today's real pages (the “before”, measured)

| Page / width | Band bottom | Action row | Secondary row | Count | Table card top | First row |
|---|---|---|---|---|---|---|
| Vaccinations 1440 | 76 | action 1266.6,100, 149.4×32 | filters y 156–206 (labels ~157, selects 174–205) | 1254–1416, y 188–206 | 230 | 271 |
| Vaccinations 1024 | 76 | action 850.6,100, 149.4×32 | filters y 156–206 | 838–1000, y 188–206 | 230 | 271 |
| Appointments 1440 | 76 | action 1307.7,100, 108.3×32 | tabs y 156–188 | 1379.7–1416, y 170–188 | 212 | 253 |
| Appointments 1024 | 76 | action 891.7,100, 108.3×32 | tabs y 156–188 | 963.7–1000, y 170–188 | 212 | 253 |

This matches the owner's description exactly (orphan action top-right, tabs row below, “1 visit” far right) and the t24 still. **Table-card top 212** for Appointments is the correct before-value; this matters for the deltas below.

---

## 4. Layout measurements by page type

### 4.1 Vaccinations — 1440×900 light

| Variant | Band bottom | First content | Secondary row | Table top | First row | Band→content | Action rect (x, y, w×h) | Left edges (title / meta / controls / table) | Action right − table right | Where the count sits |
|---|---|---|---|---|---|---|---|---|---|---|
| Today | 76 | 100 (action row) | 156 (filters) | **230** | 271 | 24 | 1266.6, 100, 149.4×32 | — / — / 304 / 304 | 0 | 1254–1416, y 188–206 (far right) |
| **V1** | 76 | 100 (page head) | 180 (filters) | **254** | 295 | 24 | 1266.6, 112, 149.4×32 | 304 / 304 / 304 / 304 | 0 | 304–486.7, y 138–156 — in the meta line, left |
| **V2** | 76 | 100 (toolbar) | — merged (controls 108–140) | **172** | 213 | 24 | 1266.6, 108, 149.4×32 | 304 / — / 429.8 group (first select 474) / 304 | 0 | 816.4–978.5, y 115–133 — between controls and action |
| **V3** | 76 | 100 (control row) | — merged (labels 100, selects 118–150) | **174** | 215 | 24 | 1266.6, 118, 149.4×32 | — / — / 304 / 304 | 0 | 1222.2–1407, y 183–207 — count chip in the table-card header |

Visible headings: Today 0 (band h1 is sr-only “Bella”); V1 1 = `h1` “Vaccinations” **24/30 600** at x 304; V2 1 = `h1` “Vaccinations” **17/24 600**; V3 0 (no visible heading in content).

### 4.2 Vaccinations — 1024×768 light

| Variant | First content | Secondary row | Table top | First row | Action (x, y) | Count | Overflow |
|---|---|---|---|---|---|---|---|
| Today | 100 | 156 | **230** | 271 | 850.6, 100 | 838–1000, y 188–206 | — |
| **V1** | 100 (head 56 tall) | 180 | **254** | 295 | 850.6, 112 | meta at 272–454.7, y 138–156 | doc 0; table 0 |
| **V2** | 100 (toolbar 72 tall, 2 lines) | — merged; filters on line 2 at y 140 | **196** | 237 | 850.6, 100 (line 1) | 838–1000, y 147–165 (line 2, far right again) | doc 0; table 0 |
| **V3** | 100 (control row 50 tall) | — merged (selects y 118) | **174** | 215 | 850.6, 118 | chip 848–991, y 183–207 (clears nearest header label by 31.5 px) | doc 0; table 0 |

### 4.3 Appointments — 1440×900 light

| Variant | Band bottom | First content | Secondary row | Table top | First row | Band→content | Action rect (x, y, w×h) | Left edges (title / meta / controls / table) | Action right − table right | Where the count sits |
|---|---|---|---|---|---|---|---|---|---|---|
| Today | 76 | 100 (action row) | 156 (tabs) | **212** | 253 | 24 | 1307.7, 100, 108.3×32 | — / — / 304 / 304 | 0 | 1379.7–1416, y 170–188 (far right) |
| **V1** | 76 | 100 (page head) | 180 (tabs) | **236** | 277 | 24 | 1307.7, 112, 108.3×32 | 304 / 304 / 304 / 304 | 0 | 304–455.8, y 138–156 — in the meta line, left |
| **V2** | 76 | 100 (toolbar) | — merged (controls 108–140) | **172** | 213 | 24 | 1307.7, 108, 108.3×32 | 304 / — / 440.7 / 304 | 0 | 764.8–801.1, y 115–133 — between tabs and action |
| **V3** | 76 | 100 (control row) | — merged (tabs 100–132) | **156** | 197 | 24 | 1307.7, 100, 108.3×32 | — / — / 304 / 304 | 0 | chip 1354.1–1407, y 165–189 — table-card header |

### 4.4 Appointments — 1024×768 light

| Variant | First content | Secondary row | Table top | First row | Action (x, y) | Count | Table behaviour |
|---|---|---|---|---|---|---|---|
| Today | 100 | 156 | **212** | 253 | 891.7, 100 | 963.7–1000, y 170–188 | table 770.4 px in a 726 px card → **44.4 px clipped** (app behaviour) |
| **V1** | 100 | 180 | **236** | 277 | 891.7, 112 | meta at 272–423.8, y 138–156 | same inherited clip (770.4 in 726 → 44.4 px) |
| **V2** | 100 (toolbar 48) | — merged (controls 108) | **172** | 213 | 891.7, 108 | 732.8–769.1, y 115–133 | measured 0 overflow **only with the mockup's shortened fixture**; with the shipped “Annual wellness check” the table becomes 765.1 px in a 726 px scroller → **39.1 px hidden** |
| **V3** | 100 (control row 32) | — merged (tabs 100–132) | **156** | 197 | 891.7, 100 | chip 938.1–991, y 165–189 | table 726/726 → **0 overflow**; the Clinic cell wraps to two lines (row still 45 px) |

All variants put the action's right edge on the table's right edge (**delta 0 px**) and align the table's left edge to the content column (304 at 1440, 272 at 1024); no variant overlaps the action with title, controls or count at 1440/1024 (overlap area 0 in all 24 required states).

---

## 5. Deltas against today

| Delta | V1 | V2 | V3 |
|---|---|---|---|
| Vaccinations table top, 1440 | **+24** (230→254) | **−58** (230→172) | **−56** (230→174) |
| Vaccinations table top, 1024 | **+24** (230→254) | **−34** (230→196) | **−56** (230→174) |
| Appointments table top, 1440 | **+24** (212→236) | **−40** (212→172) | **−56** (212→156) |
| Appointments table top, 1024 | **+24** (212→236) | **−40** (212→172) | **−56** (212→156) |
| First content block height | 56 px head (was 32) | 48 px toolbar (72 wrapped at 1024 Vaccinations) | 50 px Vaccinations / 32 px Appointments |
| Action top y, 1440 | 112 (**+12**, centred on the 56 px head) | 108 (**+8**) | 118 Vaccinations (**+18**, aligned to selects); 100 Appointments (0) |
| Action size | unchanged 149.4×32 / 108.3×32 | unchanged | unchanged |
| Count | moved from the far right into the left meta line at x 304/272 | moved to mid-row (816.4 at 1440; 764.8 Appointments); **at 1024 Vaccinations it is right-aligned again at 838–1000** | moved into the table-card header (1222.2 at 1440; 848 at 1024) |
| Visible page title | added, 24/30 600 | added, 17/24 600 | none |

**Discrepancy — V2's `measure.json` baseline:** its summary claims a **58 px** Appointments gain at both widths (`tableTopGainPx.appointments = 58`), which only holds against the Vaccinations baseline of 230. The shipped Appointments card is at **212** (live probe, and visible in the reference capture), so the real Appointments gain is **40 px**. The render and the live page agree; the designer's summary number is wrong. (V2's per-state table top of 172 is correct.)

---

## 6. Frozen band and frame fidelity (pixel evidence)

Mean absolute per-pixel difference (0–255) of the 1440×76 band and the 280 px pets column, against the live build (same state), plus the dark band against the t24 production still ([pixel-checks.json](./_eval/pixel-checks.json)):

| Variant | Band 1440 light | Pixels > 8 | Band 1440 dark | Sidebar 1440 light | Finding |
|---|---|---|---|---|---|
| **V1** | **0.045** | **0.16 %** | **0.031** | 0.472 | Band is pixel-faithful at the reference frame (residual is glyph AA). Sidebar differs: active status “1 overdue” uses ink (27,26,24) instead of muted (107,102,96), and the non-active status lines are weight 500 instead of 400 (the app uses 500 only on the active row). V2/V3 are 0.093/0.082 on the same region. |
| **V2** | **3.443** | **3.68 %** | **3.226** | 0.093 | The band's nav box was re-spaced: link padding 0 10 px (app 0 8 px) and nav gap 4 px (app 2 px), so item lefts drift **+6 px by Appointments and +14 px by Journal** (Journal 994.5 vs app 980.5); the Vaccinations badge is **3**, the app/t24 badge is **5**. This is a change to the frozen band, not AA. (V2's own NOTES admits “≤16 px” link drift, but calls it “mock-only”; it also claims the reference badge is 3 — it is 5.) |
| **V3** | **0.303** | **1.44 %** | **0.293** | 0.082 | Geometry is exact (0.0 px nav item lefts at 1440), but the four non-current links are recoloured **#4f4b47** (`--nav-link`) where the shipped band renders **#6b6660** (`text-muted-foreground`). It is a real, if subtle, band change; one CSS declaration fixes it. |

**Shared 1024 limitation:** all three reproduce the 1024 band with the overline/nav text **1.24 px left** of the live app (overline width 79.06 vs 80.3; nav starts 398.06 vs 399.3), which is why their 1024 band means are 3.8–5.0 even though the geometry is otherwise right. This is a reproduction imperfection common to the three variants, not a V1/V2/V3 design difference; at 1440 only V1 is pixel-clean.

**Dark theme:** the computed dark values match `src/styles/tokens.css` in all three variants — band `#14171a`/border `#2e343a`, ink `#f4f1ec`, primary `#57c7b6` with foreground `#0d1113`, card `#1d2227`, raised chip `#262c32`, muted `#a9a39b`. Dark band diffs repeat the light-theme band findings (V1 0.031, V2 3.226, V3 0.293). Contrasts computed from the tokens: primary label 6.39:1 light / 9.26:1 dark; muted on card 5.68:1 / 6.41:1; overdue 6.54:1 / 6.31:1 — all AA, no variant introduces a contrast failure.

---

## 7. 900×800 below-floor probe (all three keep the 1024 shell; the app would use the 72 px rail)

- **V1:** document 0 px overflow, no action/count overlap; the band clips nav text below 1024 as it does in all three (no rail implementation); table clipped inside the card (same as app).
- **V2:** **document overflow 14 px** at 900; the count and the primary action **overlap by 25.2 px²** (“1 visit” right edge 769.1 vs action left 767.7). Appointments has no wrap rule at this width, so the one-row promise fails below the floor.
- **V3:** doc 0 overflow, no action/count overlap, but the count chip **covers the visible “Vet” header ink by 22 px** at 900 (at 1024 it clears by 31.5 px; the chip hides “1 pet” there). Below-floor only.

Not disqualifying for the 1024 design floor, but V2 is the only variant that breaks the document at 900.

---

## 8. Scoring

Scale 0–5, equal weight. **5** = fully meets with no measured cost; **3** = meets with a measured cost; **1** = fails the criterion. The brief's core is the first two criteria, so treat the totals as advisory rather than a vote.

| Criterion | V1 | V2 | V3 | Measured basis |
|---|---|---|---|---|
| Fills the void without decoration | 4 | **5** | 4 | V2 fills x 304–978 at 1440 with six real elements (title, two captions, two selects, count) vs V1's 304–486 identity block and V3's 304–566 controls; no variant adds decorative art. |
| Restores hierarchy | **5** | 2 | 1 | V1 is the only visible page identity at 24/30 600 with a 13/18 meta line and a 56 px head; V2's title is 17/24 600, only 3 px above the 14 px controls on the same row; V3 has **0 visible content headings** (sr-only h1 is “Bella”). |
| Consistency with the pet-home header | **4** | 2 | 2 | Pet-home header = identity block + meta line on the left, actions on the right in the same 24 px gutter (the t24 action sits y 109–138), with the header block starting at y 100; V1 reproduces that anatomy (left title+meta, right 32 px action at y 112); V2/V3 have no meta/identity block. |
| Information added (not just moved) | **3** | 2 | 1 | No variant invents data; V1 adds a visible page name and co-locates the scope/count with it; V2 adds only the page name and relocates everything else; V3 adds no new visible information (count moved to the card header). |
| Works above segmented tabs as well as selects | 4 | 3 | **4** | V1 works structurally on both but inherits the app's 44.4 px Appointments clip at 1024. V2 works but its 1024 Appointments “fit” depends on a shortened fixture (39.1 px hidden with the shipped row). V3 handles both, with full shipped text and 0 overflow at 1024. |
| 1024 behaviour | 3 | 3 | **5** | V1: stable, table 254/236, no overflow, but least gain. V2: 72 px two-row masthead for Vaccinations, count re-floats to the far right, Appointments fixture-dependent, 900 overlap. V3: same layout at both widths, table 174/156, chip clears headers by 31.5 px, full text fits. |
| Theme fidelity (dark palette) | 4 | **5** | 4 | All dark surfaces/typography match tokens; V1 misuses ink vs muted on the sidebar status (both themes), V3 misuses `--nav-link` on the band's four links; V2's colour values are exact (its band defects are geometry/data, scored below). |
| Risk to the frozen band | **5** | 1 | 3 | V1: 0.045/0.16 % at 1440 and 0.031 dark, geometry exact. V2: 3.443/3.68 %, +6…+14 px nav drift, badge 3 vs 5 — a changed band. V3: 0.303/1.44 % from a deliberate nav-link colour, geometry exact. |
| **Total /40** | **32** | **23** | **24** | |

## 9. Disqualifying flaws — check

- **Duplicates the band:** none of the three recreates the band shell (no breadcrumb, no second nav, no search/theme duplicate). V1 and V2 repeat the section name that the band's current link already shows; V1 also repeats “Bella” from the band overline. That is a duplication *cost* (fixable — see §10), not the “second band” disqualifier.
- **Hides or shrinks the primary action:** none. Every required state has the action visible at 32 px high, 149.4 px (Vaccinations) / 108.3 px (Appointments) wide, right edge on the table's right edge (0 px delta). V2's 900 overlap is below the floor and does not hide the button.
- **Collapses at 1024:** none. All three render a complete 1024 page with document overflow 0; V2's Vaccinations wraps to a deliberate 72 px two-row toolbar, not an overflow/collapse. V1's Appointments table clip is inherited from the shipped app, not introduced by the head.
- **Only works on one page type:** none works on only one. Caveats: V2's Appointments 1024 “no overflow” is achieved with a shortened fixture (39.1 px hidden with the shipped purpose); V1 inherits the app's 44.4 px clip; V3 handles both with the shipped text.
- **Hard rule — the frozen band is not to be changed:** **V2 fails this rule** (nav spacing/padding and badge data), and **V3 fails on colour** (four nav links #4f4b47 vs #6b6660). V1 passes at the 1440 reference frame. If the owner waives a couple of pixels of band drift, V2 still cannot win on hierarchy/1024 and V3 still cannot win on the headless brief; the band finding only widens V1's lead.

## 10. Recommendation — V1 page head

**Why V1 wins:** it is the only variant that solves the brief's first problem — the page reads headless — while leaving the frozen band intact. It restores a true page hierarchy (24/30 600 title, 13/18 meta line, 32 px action centred on a 56 px head at centre delta 0.0), puts the count back with the page identity instead of at a far-right fragment, keeps the primary action exactly as shipped (149.4×32 / 108.3×32, right edge on the table's right edge in every state), works on selects and segmented tabs, holds both 1024 layouts without overflow, and its band is the only one that is pixel-faithful at the reference frame (0.045 mean / 0.16 % > 8; dark 0.031). Its cost is explicit and measurable: the table moves **+24 px** (230→254, 212→236), and it repeats the section name and pet scope already visible in the band.

**What I would change in V1 before implementation:**

1. **Drop the duplicated scope from the meta line.** The band overline already says “Household › Bella” and the sidebar row shows Bella. Change `Bella · 8 doses · 1 overdue` to `8 doses · 1 overdue`; keep the overdue dot+word in `status-overdue`. This removes one duplicated fact and shrinks the meta line from 182.7 px to 137.6 px (measured by removing the scope span and its separator).
2. **Fix the two sidebar token errors** so the frame matches the shipped app: the active pet status must be `text-muted-foreground` (not ink), and non-active status lines must be weight 400 (not 500). This should take the pets-column diff from **0.472 → ~0.08**, matching V2/V3.
3. **Decide the `h1` handover in the same change.** The band currently owns the sr-only `h1` (“Bella”); V1's visible `h1` is “Vaccinations”. Move `data-testid="page-title"` to the content `h1` (or demote the band heading to a non-heading) and keep exactly one `h1` per page; the band's visuals must not change. V1's NOTES already records this as an implementation decision.
4. **Do not "fix" the 1024 Appointments clip inside this design concept.** V1 inherits the app's 44.4 px clip; if the owner wants it gone, adopt V3's cell-wrapping approach (full shipped text, 726/726, 0 overflow) as a separate table change, not as part of the page-head commit.
5. **Optional density lever:** if the +24 px table penalty matters, reduce only the head's internal 8 px gap to 4 px and the meta to 12/16 (≈6 px saved) rather than compressing the 24 px section gaps or the 24 px band gutter, which are tokens.

**If the owner weights density over orientation:** V3 is the alternative — same layout at both widths, table 56 px higher, full appointments text fitting at 1024, band geometry exact. But it must add a visible section identifier (e.g. a 16 px section label in the table-card header beside the count chip) and change the four nav links back to `text-muted-foreground`; that added label costs some of its 56 px gain, and the result is no longer the V3 that was reviewed. **V2 is not recommended:** it changes the frozen band, its 17 px title does not restore hierarchy, the count returns to the far right at 1024 Vaccinations, its Appointments 1024 fit depends on a shortened fixture, and it is the only variant that breaks the document at 900.

---

## Appendix A — designer `measure.json` vs my render (trust the render)

| Claim | Designer | Evaluator render / reference | Verdict |
|---|---|---|---|
| V1 Vaccinations table top 254, Appointments 236; action 1266.6/1307.7, 112 | 254 / 236 / 149.4×32, 108.3×32 | same | ✅ agree |
| V2 Vaccinations table 172 (1440) / 196 (1024); Appointments 172 | 172 / 196 / 172 | same | ✅ agree |
| V3 Vaccinations card 174, first row 215; Appointments 156/197; chip 1222.2–1407 and 848–991 | same | same | ✅ agree |
| V2 “Appointments gains 58 px at 1440 and 1024” | +58/+58 | **+40/+40** (today's Appointments card is 212, not 230) | ❌ designer baseline wrong; render/reference used |
| V2 “band follows the 1440 reference frame (Vaccinations 3)” | badge 3 | **badge 5** in the live build and t24; nav drift +6…+14 px, band mean 3.443 | ❌ band changed |
| V2 “no table overflow in 1024 Appointments” | 0 | 0 with its shortened “Wellness check” fixture; **39.1 px hidden** with the shipped “Annual wellness check” | ⚠️ true only for changed data |
| V3 “band reproduced 1:1, max 0.0 px nav delta at 1440” | 0.0 px geometry | geometry 0.0 px, but nav colours #4f4b47 vs #6b6660 → band mean 0.303, 1.44 % > 8 | ⚠️ geometry true, pixel claim false |
| V1 “the pets column is a reproduction” | 0.51 Appointments / 1.39 vs t24 Vaccinations | measured **0.472** on Vaccinations vs the live build, but V2/V3 score 0.093/0.082 on the same crop: V1's active status is ink (not muted) and its non-active status lines are weight 500 (app 400) | ⚠️ magnitude disclosed, cause not |
| V1/V2 stills exactly match current HTML | — | mean 0.000 in all 12 checked states | ✅ stills current |
| V3 stills | — | mean 0.020–0.059 (Chrome channel vs Chromium 159), no geometry difference | ✅ stills current (AA only) |

## Appendix B — reproduction

```bash
cd pet-health-react
# mockups: 36 frames (1440×900 / 1024×768 / 900×800, light+dark, both pages)
PLAYWRIGHT_BROWSERS_PATH=0 node docs/design/section-pages/_eval/render.mjs
PLAYWRIGHT_BROWSERS_PATH=0 node docs/design/section-pages/_eval/measure.mjs

# comparison sheets + band/still pixel checks
/Users/daniel/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/python/bin/python3 \
  docs/design/section-pages/_eval/checks.py
/Users/daniel/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/python/bin/python3 \
  docs/design/section-pages/_eval/compare.py

# today's pages (needs the built app): one preview server, then the probe
node node_modules/vite/bin/vite.js preview --port 4818 --strictPort &
PLAYWRIGHT_BROWSERS_PATH=0 node docs/design/section-pages/_eval/probe-reference.mjs
```

Artifacts: `_eval/frames/` (36 stills), `_eval/reference/` (today's pages), `_eval/render-report.json`, `_eval/measure-eval.json`, `_eval/reference-app.json`, `_eval/pixel-checks.json`, `_eval/compare-900-light.png`, `_eval/compare-today-1440-light.png`, `_eval/band-fidelity-1440.png`. No `src/**` edits, no dependencies added, no CDN/webfonts, no git commands.
