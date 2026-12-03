# t11 · Verification — F1 head spacing now matches the approved V1 mockup

| | |
| --- | --- |
| Task | t11 — Verify the F1 spacing repair (t10) against the approved V1 mockup |
| Verdict | **PASS** — on the rendered page at 1440 and 1024 the head now spends the mockup's spacing exactly: title→meta **8.0 px**, head→secondary **24.0 px**, secondary top **180**, table tops **254 (Vaccinations) / 236 (Appointments)**, and every compared mockup coordinate is **0 px delta** at both widths. All 134 head checks and 16 chart-row checks pass; no regression in count placement, action alignment, 1024 meta wrapping or the gutter. |
| Snapshot | Gate build **20:16:51** (tree: t5 + t8 + t10 + t12 completed + t13 completed). Full gate green including the canonical serial suite **109/109**. The tree then moved on: t15 completed (calendar view only — the default Appointments page t11 measures is untouched) and t16 is in flight (Due forecast/Logging row, which will require its own re-verification of t8). Evidence is bound to a frozen copy of the gate `dist` (`/tmp/t11-dist-qjZIMj`, copied 20:17:50). |
| Harness | [`t11-verify.mjs`](./t11-verify.mjs) (head frames + chart-row re-check), [`t11-mockup-pixels.py`](./t11-mockup-pixels.py) (geometry detected from the PNGs, not CSS). Raw: [`t11-head-measure.json`](./t11-head-measure.json), [`t11-chart-row.json`](./t11-chart-row.json), [`t11-mockup-pixels.json`](./t11-mockup-pixels.json); run log [`t11-verify-run.log`](./t11-verify-run.log). |
| Rule | No git commands were run; the verifier wrote only `docs/build/shots/t11-*` and `docs/build/evidence/t11-*`; no app-code edits. |

## 1 · Gate table (gate build 20:16:51, fresh bytes)

| Step | Command | Result | Numbers |
| --- | --- | --- | --- |
| Typecheck | `pnpm typecheck` | **PASS** (exit 0) | `tsc -b`, 0 errors |
| Lint | `pnpm lint` | **PASS** (exit 0) | `oxlint`: **0 errors**, 8 warnings — all pre-existing in `docs/design/**`, none in `src/`/`e2e/` (320 files, 117 rules) |
| Format | `pnpm format:check` | **PASS** (exit 0) | `oxfmt`: all 271 matched files formatted |
| Unit/integration | `pnpm test` | **PASS** (exit 0) | **68 files / 546 tests**, 0 failed |
| Build + size gate | `pnpm build` | **PASS** (exit 0) | first load **185.1 / 200.0 kB**, initial CSS **16.7 / 35.0 kB**, largest lazy chunk **24.3 / 90.0 kB** (`write-helpers`), all JS 345.7 kB gzip / 84 files |
| Playwright (all specs) | `PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=4511 pnpm exec playwright test --workers=1` | **PASS** (exit 0, 3.5 min) | **109/109 passed**, 0 failed, 0 skipped; Playwright-managed fresh `vite preview` (port 4511). Includes the 7 `page-head.spec.ts` tests and the Home chart-row test. |

Logs: [`t11-gate-summary.txt`](./t11-gate-summary.txt), [`t11-typecheck.log`](./t11-typecheck.log), [`t11-lint.log`](./t11-lint.log), [`t11-format.log`](./t11-format.log), [`t11-vitest.log`](./t11-vitest.log), [`t11-build.log`](./t11-build.log), [`t11-playwright.log`](./t11-playwright.log).

Note: the gate suite collected 109 tests at 20:17, before t15's new `e2e/appointments-calendar.spec.ts` existed (mtime 20:23:24). A later re-run of the **frozen** gate build with the newer suite collected 111 and failed only t15's two brand-new calendar tests, because that feature post-dates the frozen build — an expected snapshot mismatch, not a t10/F1 regression ([`t11-playwright-frozen.log`](./t11-playwright-frozen.log)).

## 2 · Head spacing measured from the render (8 frames: four sections × 1440/1024 light)

Fixture: the page-head fixture (Bella + Miso, 8 doses · 1 overdue, 3 visits, 4 notes, 3 entries), deviceScaleFactor 1, after the page-in animation settles. **The 1440 and 1024 values are identical.**

| Section | h1 | meta | head | title→meta | head→first secondary block | secondary row top | first control top | table/feed top |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Appointments | “Appointments” | “3 visits”, 1 line | 100→**156** (56 tall) | **8.0** | **24.0** | **180** | segmented “Upcoming” at **180** | **236** |
| Vaccinations | “Vaccinations” | “8 doses · 1 overdue”, 1 line | 100→**156** | **8.0** | **24.0** | **180** | select at **198** (label at 180) | **254** |
| Health Records | “Health Records” | “4 notes”, 1 line | 100→**156** | **8.0** | **24.0** | **180** (search card 180→258) | **193** (inside the card) | **282** = card bottom 258 + 24 |
| Journal | “Journal” | “3 entries”, 1 line | 100→**156** | **8.0** | **24.0** (quick-log row 180) | **258** (filter toolbar; quick-log 180→234 then 24) | **258** | **306** = toolbar bottom 290 + 16 |

Title 24/30 @600 with −0.24 px tracking, on the 24 px gutter (left 304 at 1440 / 272 at 1024); head top is 24 px below the 76 px band. The meta baseline → first control distance is now **28 px** for Appointments and Vaccinations (was 12 px before t10) — the mockup's value.

## 3 · Deltas versus the approved V1 mockup

Mockup source: `docs/design/section-pages/v1-page-head/measure.json` (the mockup's own rendered geometry) and the screenshots `screenshots/{vaccinations,appointments}-{1440,1024}-light.png`. The mockup records: head 100→156, title bottom 130, meta top 138, secondary top 180, controls 198 (Vaccinations select) / 180 (Appointments tabs), table 254 / 236.

| Coordinate | Vaccinations 1440 | Vaccinations 1024 | Appointments 1440 | Appointments 1024 |
| --- | --- | --- | --- | --- |
| head top / bottom | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| title bottom | 0 | 0 | 0 | 0 |
| meta top | 0 | 0 | 0 | 0 |
| secondary top | 0 | 0 | 0 | 0 |
| first control top | 0 | 0 | 0 | 0 |
| table card top | **0 (254 = 254)** | **0 (254 = 254)** | **0 (236 = 236)** | **0 (236 = 236)** |

**Screenshot-derived check (not CSS):** [`t11-mockup-pixels.py`](./t11-mockup-pixels.py) detects geometry directly from the PNGs and compares shipped vs mockup: the page-title ink bbox (left/top/bottom), the table-card top border row and the first secondary-control row all have **0 px deltas** at 1440 and 1024 for both pages. The table card begins on row **254 / 236** in both the shipped page and the mockup. ([`t11-mockup-pixels.json`](./t11-mockup-pixels.json))

The mockup's meta copy includes the pet name (“Bella · 8 doses · 1 overdue”); the shipped meta is “8 doses · 1 overdue” per plan 09 §Meta (the band breadcrumb names the pet) — a text difference by design, not a geometry difference.

## 4 · No regression

All eight frames:

- **Count only in `page-meta`**: the count node is inside the meta (`inMeta=true`), not in the secondary row (`inSecondary=false`, 0 count testids there), exactly 1 instance in the document; secondary rows no longer carry a right-hand count fragment.
- **Action**: 32 px high (149.4 Vaccinations, 108.3 Appointments, 117.2 Records, 106.7 Journal), vertically centred on the head (centre delta **0.0**), right edge **1416 / 1000** = the table card's right edge for the three table pages; Journal (no table) aligns to the content/secondary right edge 1416 / 1000 (its feed is the 1080-wide middle grid column at 1440, full-width at 1024).
- **1024**: meta on **one line** in all four sections; same left/right edges (272 / 1000).
- **Gutter**: the secondary row starts on the 24 px gutter (304 / 272) in all four; Vaccinations/Appointments' first controls also start at the gutter; Records' search card and Journal's toolbar inset their own controls (by their own padding), as before.
- **Head ownership**: 1 `h1`, 0 headings in the band, visible `page-title` on all four.
- **No horizontal overflow** (document/clientWidth difference 0) in any frame.

Records and Journal are coherent with their own implemented geometry: Records search card 180→258 with the table at 282 (= card bottom + 24); Journal quick-log row 180 (24 below the head), filter toolbar 258, feed 306 (= toolbar bottom 290 + 16).

## 5 · t8 chart-row fix still holds (same frozen build)

| Width | Due forecast bottom | Logging bottom | Chart row bottom | Δ bottom | Greeting top | KPI top | Quick log top |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1920×1080 | 604.0 | 604.0 | 604.0 | **0.0** | 100 | 198 | 120 |
| 1600×1000 | 604.0 | 604.0 | 604.0 | **0.0** | 100 | 198 | 120 |
| 1440×900 | 604.0 | 604.0 | 604.0 | **0.0** | 100 | 198 | 120 |
| 1280×800 | 604.0 | 604.0 | 604.0 | **0.0** | 100 | 198 | 120 |

7 bars + 10 logging points in every frame; no document overflow; greeting/KPI/quick-log boxes equal to the pre-fix baseline (deltas 0). **16/16 chart checks pass** ([`t11-chart-row.json`](./t11-chart-row.json)). Note: t16 (“Due forecast: fill the card width, stretch Logging”) is in flight and will change this row by design; it needs its own verification after it lands — this check covers the t8 state t11 was asked to re-confirm.

## 6 · Screenshots (fresh, exact viewports)

| Section | 1440 light | 1024 light |
| --- | --- | --- |
| Appointments | [`t11-head-1440-light-appointments.png`](../shots/t11-head-1440-light-appointments.png) | [`t11-head-1024-light-appointments.png`](../shots/t11-head-1024-light-appointments.png) |
| Vaccinations | [`t11-head-1440-light-vaccinations.png`](../shots/t11-head-1440-light-vaccinations.png) | [`t11-head-1024-light-vaccinations.png`](../shots/t11-head-1024-light-vaccinations.png) |
| Health Records | [`t11-head-1440-light-records.png`](../shots/t11-head-1440-light-records.png) | [`t11-head-1024-light-records.png`](../shots/t11-head-1024-light-records.png) |
| Journal | [`t11-head-1440-light-journal.png`](../shots/t11-head-1440-light-journal.png) | [`t11-head-1024-light-journal.png`](../shots/t11-head-1024-light-journal.png) |

The stills were opened and inspected: the filter labels/controls now sit 24 px below the head (previously 8), matching the approved frame; the table card begins at 254 / 236.

## 7 · Changed assertions

t10's own list (from its completion output; all in `e2e/page-head.spec.ts`, nothing else):

- table-top gate **250 → 256** with `TABLE_TARGET { vaccinations: 254, appointments: 236 }`;
- new **title→meta 8 px** and **head→secondary 24 px** assertions for all four sections (Journal measured at its quick-log row);
- the generic ≤250 check replaced by ±2 target checks for Vaccinations/Appointments and own-geometry checks for Records (`secondary.bottom + 24`) and Journal (`secondary.bottom + 16`);
- the type-decision JSON rule/note/threshold updated to the revised mockup tolerance; the frames payload gained the spacing summary and now writes `t10-head-spacing.json`.

No existing assertion was weakened or deleted. Grep over `e2e/` and `src/` finds **no `.only`, `.skip` or `.fixme`**. The gate suite (109/109) includes the updated `page-head.spec.ts` tests and t10's measured frames. t15's new calendar spec is a separate task's changed assertion (verified by t15's own gate), not part of this repair.

## 8 · Findings and notes

No defect in the F1 repair: every mockup coordinate compared is within 0 px (tolerance was 2 px), and the screenshot-derived geometry confirms it independently of CSS.

- **N1 — snapshot / concurrent churn (not a defect).** The gate/build snapshot is 20:16:51. t15 completed after it (calendar view heading removal; the default Appointments page measured here is untouched — t15's report pins tabs top 180 and the table view unchanged), and t16 is in flight (Due forecast/Logging row) — t16 will require a new t8-style re-check after it lands. The later frozen-build suite run (111 tests) failed only t15's two new calendar tests because the frozen build predates that feature.
- **N2 — text, not geometry.** The mockup meta includes the pet name; the shipped meta deliberately does not (plan 09 §Meta). This accounts for the only visible difference in the head at 1440, and it is intended.
- **N3 — band badge differences** in the stills (Appointments count) come from the completed t13 feature, not from the head repair.

## 9 · Done?

- [x] At 1440: title→meta **8.0 px**, head→secondary **24.0 px** (all four sections), secondary top 180 (Journal toolbar 258/quick-log 180)
- [x] Table tops 254 (Vaccinations) / 236 (Appointments) ≤ 256, and the 1024 counterparts are identical (254 / 236; Records 282, Journal 306)
- [x] Spacing matches the approved mockup within 2 px at 1440 — every compared coordinate delta 0 — confirmed from the mockup render geometry and by pixel-detecting the shipped screenshots against the mockup PNGs
- [x] No regression: count only in `page-meta`, action centred/right-aligned to the table edge, 1024 meta one line, secondary rows on the 24 px gutter, Records/Journal coherent with their own geometry
- [x] t8 chart row still holds (both cards bottom 604 at 1920/1600/1440/1280, Δ0) with greeting/KPI/quick log unmoved
- [x] Gate table green on the gate snapshot; changed assertions listed; no `.only`/`.skip`; no git commands; verifier writes only in `docs/build/shots/` and `docs/build/evidence/`
