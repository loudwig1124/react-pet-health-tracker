# t9 · Verification — Home chart-row height fix (t8)

| | |
| --- | --- |
| Task | t9 — Verify the Home chart-row height fix at 1920/1600/1440/1280 |
| Verdict | **PASS** for the chart-row fix: equal card bottoms at all four widths (Δ0.0 px), no clipped chart content, untouched rows pixel-identical to the pre-fix build, 1024/900 unchanged. No product repair applied; no git commands. Two pre-existing test-infrastructure flakes and the concurrent t12/t13/t15 churn are recorded in §8. |
| Green-gate snapshot | t5+t8+t10 tree: `pnpm build` **19:53:34**, gate steps 19:53–19:54:20, canonical serial suite **20:00:00–20:02:49 → 100/100**. The chart-row harness ran twice — **19:48:24** against the build produced by the first gate, and **20:04:00** against the then-current `dist` — with identical 152/152 results. From ~20:03 the shared tree is being edited by t12 (`ui-implementer`) and t13/t15 (`page-head-implementer`), which are **out of t9's scope**; a 20:04 consolidated re-gate is red only for those tasks (see §8.3). |
| Verifier writes | Only `docs/build/shots/t9-home-*.png` and `docs/build/evidence/t9-*`. No app code touched, no `src/**` edits, no dependency, no CDN/webfonts. |
| Harness | [`t9-verify.mjs`](./t9-verify.mjs) — same deterministic `CHART_ROW_DATA` fixture and measurement as `e2e/dashboard.spec.ts`, run standalone against `pnpm preview`; raw output [`t9-home-charts.json`](./t9-home-charts.json) (152/152 checks pass), run logs [`t9-verify-run.log`](./t9-verify-run.log) (19:48) and [`t9-verify-run-final.log`](./t9-verify-run-final.log) (20:04). |

## 1 · Gate table (green snapshot)

| Step | Command | Result | Numbers |
| --- | --- | --- | --- |
| Typecheck | `pnpm typecheck` | **PASS** (exit 0) | `tsc -b`, 0 errors |
| Lint | `pnpm lint` | **PASS** (exit 0) | `oxlint`: **0 errors**, 8 warnings — all pre-existing in `docs/design/**`, none in `src/`/`e2e/` (315 files, 117 rules) |
| Format | `pnpm format:check` | **PASS** (exit 0) | `oxfmt`: all 268 matched files formatted |
| Unit/integration | `pnpm test` | **PASS** (exit 0) | **67 files / 536 tests**, 0 failed |
| Build + size gate | `pnpm build` | **PASS** (exit 0) | first load **185.1 / 200.0 kB**, initial CSS **16.7 / 35.0 kB**, largest lazy chunk **24.3 / 90.0 kB** (`write-helpers`), all JS 345.6 kB gzip across 84 files |
| Playwright (all specs) | `PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=4496 pnpm exec playwright test --workers=1` | **PASS** (exit 0, 3.1 min) | **100/100 passed**, 0 failed, 0 skipped; Playwright-managed fresh `vite preview` (`reuseExistingServer: false`). Includes the new chart-row test. |

The project's canonical gate (`scripts/gate.sh`) runs Playwright with `--workers=1`; the serial run above is that run. A default-parallel run and one serial attempt hit two different pre-existing flaky assertions (both recorded with exact numbers in §8.1/§8.2); both tests pass in isolation and the canonical serial rerun is 100/100. Logs: [`t9-gate-final-summary.txt`](./t9-gate-final-summary.txt), [`t9-final-typecheck.log`](./t9-final-typecheck.log), [`t9-final-lint.log`](./t9-final-lint.log), [`t9-final-format.log`](./t9-final-format.log), [`t9-final-vitest.log`](./t9-final-vitest.log), [`t9-final-build.log`](./t9-final-build.log), [`t9-playwright-serial-2.log`](./t9-playwright-serial-2.log).

## 2 · Chart-row bottoms (measured from the rendered page)

Fixture: `e2e/dashboard.spec.ts CHART_ROW_DATA` (3 pets; 1 overdue dose + 6 doses next month; 10 journal entries; 1 visit), frozen clock `todayMorning`, deviceScaleFactor 1. Each width loaded with a full navigation and measured after the 200 ms page-in.

| Width × height | Due forecast bottom | Logging bottom | Chart row bottom | Forecast/logging height | Δ forecast−logging | gap under cards |
| --- | --- | --- | --- | --- | --- | --- |
| **1920×1080** | **604.0** | **604.0** | **604.0** | 280.0 / 280.0 | **0.0** | 0.0 / 0.0 |
| **1600×1000** | **604.0** | **604.0** | **604.0** | 280.0 / 280.0 | **0.0** | 0.0 / 0.0 |
| **1440×900** | **604.0** | **604.0** | **604.0** | 280.0 / 280.0 | **0.0** | 0.0 / 0.0 |
| **1280×800** | **604.0** | **604.0** | **604.0** | 280.0 / 280.0 | **0.0** | 0.0 / 0.0 |

Row top is 324.0 at every width; the cards are flush with the row's bottom edge (no page-background strip). Against the archived pre-fix build the forecast card was 342.9 px tall at 1920 (bottom 666.9) and 286.9 at 1600 (bottom 610.9); the fix removes **62.9 px** and **6.9 px** of overhang respectively, and leaves 1440/1280 at the already-correct 604. Logging was 280 px in both builds. Dark theme at 1920 and 1440: chart row 324→604, both cards bottom 604 (same geometry).

## 3 · No chart content is clipped (all widths, light + dark)

| Check (per width) | Result |
| --- | --- |
| Forecast bars | **7**, value labels `["1","0","6","0","0","0","0"]`, 7 axis labels `Overdue · Dec · Jan · Feb · Mar · Apr · May` |
| Gridlines | **4 value gridlines (0/2/4/6)** + 1 baseline = 5 `<line>`; tick labels `["0","2","4","6"]` |
| Legend + insight | “1 overdue dose · 2 due soon · months ahead · January is the heavy month — 6 doses.” present; the “Doses due, next six months” `<title>`/`<desc>` sentence complete |
| Logging | **10 sparkline points** (`circle[r="2.4"]`), 3 axis labels, 10-week total / this week / last week / average text |
| Geometry | every text/path bbox inside the forecast SVG; every point/text inside the logging SVG; each SVG inside its card; `preserveAspectRatio` attribute **null** (default uniform scaling); `scrollHeight − clientHeight` = **0** on both cards |
| Page overflow | document and `app-scroll` horizontal overflow = **0** at every width |

The SVG plot now fills the fixed 280 px card: at 1920/1600/1440/1280 it is y363→567 (204 px) and its uniform scaling keeps all content inside. At 1440 the plot's top moved from 373.6 (pre-fix) to 363 and its height grew from 182.8 to 204 — intended by the height rule, no content lost (see §8.5).

## 4 · Nothing else moved (KPI strip, greeting, quick log)

Measured y boxes vs the archived pre-fix build (`t8-home-charts-before.json`, captured 19:24–19:25 from the pre-fix build), all four wide widths:

| Fact | 1920 | 1600 | 1440 | 1280 |
| --- | --- | --- | --- | --- |
| Greeting top / bottom | 100 / 174 | 100 / 174 | 100 / 174 | 100 / 174 |
| KPI strip top / bottom | 198 / 300 | 198 / 300 | 198 / 300 | 198 / 300 |
| Quick log top / bottom | 120 / 174 | 120 / 174 | 120 / 174 | 120 / 174 |
| Chart-row top | 324 | 324 | 324 | 324 |
| **Δ vs pre-fix** | **0 / 0 / 0 / 0** | **0 / 0 / 0 / 0** | **0 / 0 / 0 / 0** | **0 / 0 / 0 / 0** |

Pixel isolation at 1920: the greeting band (y90–190), the KPI strip (y190–310) and the quick-log area are **pixel-identical** to the pre-fix capture (mean 0.0, max channel diff 0). The only above-the-row paint difference in the 19:48 run was 37 px inside the Vaccinations attention badge (x817–822, y34–42) — the archived pre-fix capture shows badge **1** where the current build shows **3**; that is a data-state difference in the baseline (same cause as its forecast legend reading “0 due soon” vs the current “2 due soon”), not a layout move, and the fix changes no data or badge code. The 20:04 capture differs from the pre-fix frame in the same nav area only (the band/attention data state); the greeting/KPI/quick-log rows remain pixel-identical in that run too.

## 5 · 1024 and 900 remain unchanged

| Fact | 1024 pre-fix → now | 900 pre-fix → now |
| --- | --- | --- |
| Greeting top | 100 → **100** | 100 → **100** |
| KPI strip top | 264 → **264** | 264 → **264** |
| Quick log top | 186 → **186** | 186 → **186** |
| Chart row top → bottom | 491 → 754.3 (263.3 tall) → **identical** | 491 → 772.6 (281.6 tall) → **identical** |
| Chart SVG top / height | 530 / 187.3 → **identical** | 530 / 205.6 → **identical** |
| Logging card | rect **0×0**, parent `SecondarySlot` is `hidden` below 1200 → **hidden** | rect **0×0** → **hidden** |
| Next visit / Recent journal | rect **0×0** → **hidden** | rect **0×0** → **hidden** |
| Document / main overflow | 0 / 0 → **0 / 0** | 0 / 0 → **0 / 0** |
| Forecast card overflow | 0 → **0** | 0 → **0** |

The 1024 and 900 frames match the implementer's post-fix captures (900 pixel-identical; 1024 differs only in a handful of sub-pixel text AA pixels, max 1), and the measured values are exactly the pre-fix JSON values — the ≥1200 height rule is correctly scoped.

## 6 · Screenshots (fresh, `docs/build/shots/`)

| Frame | File |
| --- | --- |
| Home 1920 light / dark | [`t9-home-1920-light.png`](../shots/t9-home-1920-light.png) · [`t9-home-1920-dark.png`](../shots/t9-home-1920-dark.png) |
| Home 1440 light / dark | [`t9-home-1440-light.png`](../shots/t9-home-1440-light.png) · [`t9-home-1440-dark.png`](../shots/t9-home-1440-dark.png) |
| Home 1024 light (required narrow frame) | [`t9-home-1024-light.png`](../shots/t9-home-1024-light.png) |
| Extra widths, light | [`t9-home-1600-light.png`](../shots/t9-home-1600-light.png) · [`t9-home-1280-light.png`](../shots/t9-home-1280-light.png) · [`t9-home-900-light.png`](../shots/t9-home-900-light.png) |

All are exact viewports (`1920×1080`, `1600×1000`, `1440×900`, `1280×800`, `1024×768`, `900×800`); the dark frames have `html.dark` and the dark palette; the stills were opened and inspected (light/dark/1024).

## 7 · Changed assertions

t8's own list (from its completion output): **no existing assertion changed; one new e2e test** — `e2e/dashboard.spec.ts:195` “Home chart row: Due forecast and Logging share one bounded height (1280–1920)” — adds, per wide width: card-bottom/row-bottom equality, ≤1 px card-bottom difference, 280 px heights, no card overflow, chart content inside + counts (7 bars/labels/axis labels, 4 ticks + baseline, legend, 10 logging points/3 labels), default `preserveAspectRatio`, and greeting/KPI/quick-log pins; plus the 1024/900 pre-fix height pins (263.3 / 281.6) and hidden secondary card. The new test passed in the canonical green suite and in both t9 harness runs. No `.only`, `.skip` or `.fixme` exists anywhere in `e2e/` or `src/` (grep, 0 hits). t10's and the in-flight t12/t13/t15 test edits belong to their own tasks (t11/t14) and are not claimed here.

## 8 · Findings and notes

### 8.1 low — pre-existing test brittleness: exact float equality on a layout height

`e2e/schedule.spec.ts:253` asserts `expect(metrics.manageHeight).toBe(28)` on a `getBoundingClientRect().height`. Two full runs (one default-parallel, one serial) received **27.999969482421875** and failed; the same test passes in isolation (1.3 s) and in the canonical serial rerun. This is a test-infrastructure issue (an exact-equality assertion on a sub-pixel layout measure, measured right after a route change with the 200 ms page-in animation still possibly active), **not a defect of the chart-row fix**. Recommended follow-up (owner, outside t9's in-scope paths): round the measurement or use `toBeCloseTo(28, 1)`.

### 8.2 low — pre-existing test brittleness: frozen-band nav pin races the async attention badge

`e2e/page-head.spec.ts:694` pins the last nav link right edge to the t24 value 1042.6875 immediately after navigation. One default-parallel run measured **1026.6875** (exactly 16 px less = the width of the Vaccinations attention badge that had not rendered yet) and failed; later runs passed. A wait for `nav-badge-vaccinations` before measuring would make it deterministic. Separate cross-task note: the in-flight t13 work adds an **appointments** badge, which by design changes that frozen nav reference — its owner must update the pinned value/setup; not a t9 finding.

### 8.3 note — post-gate shared-tree churn (out of t9 scope)

From ~20:03 the shared tree carries in-flight t12 (theme toggle) and t13/t15 (appointments badge, segment heading) edits; a concurrent `dist` rebuild landed at 20:03:01/20:03:27. A verification re-gate at 20:04 is red **only** for those tasks: `oxfmt` on `e2e/theme-toggle.spec.ts`; 4 failing unit tests in `animated-theme-toggler.test.tsx` (theme one-click); 4 failing `e2e/theme-toggle.spec.ts` tests; and the page-head frozen-band test reported as “test not found in the worker process” because `e2e/page-head.spec.ts` was being edited during the run. The t8 chart-row code files (`DueForecastCard.tsx`, `LoggingRhythmCard.tsx`) are unchanged since 19:26:21, and the chart-row harness reproduces the same 152/152 results on both the 19:46/19:53 gate builds and the 20:03-era `dist`. The consolidated gate must be re-run after t12/t13/t15 land (t14/final delivery); this report does not claim their state.

### 8.4 note — the second-row mismatch reported by t8 is unchanged and out of scope

The attention card vs right stack (Next visit + Recent journal) can still differ in height with demo data; t8 reported it and deliberately left it untouched. t9's acceptance covers the chart row only. No change was made.

### 8.5 note — the chart plot itself grows inside the fixed card (intended)

At 1440/1280 the plot SVG moved from top 373.6/387.6 and heights 182.8/154.8 to **top 363 / height 204 at every wide width** while the card stayed 280 px. This is the chosen rule (SVG fills the flex box, uniform `preserveAspectRatio`), not a regression: every bar, value label, gridline, legend word and insight stays inside the plot (§3).

## 9 · Done?

- [x] At 1920/1600/1440/1280 both cards end on the row bottom (604.0), difference 0.0 px, no gap under either
- [x] No chart content clipped: 7 bars + labels, 4 gridlines + baseline, legend/insight, 10 logging points + axis labels, all inside their SVG and card, no scroll overflow
- [x] KPI strip, greeting and quick log top/bottom unchanged vs the pre-fix build at all four widths (deltas 0; pixel-identical rows)
- [x] 1024/900 unchanged: secondary cards hidden, pre-fix heights preserved (263.3 / 281.6), no new overflow
- [x] Gate green on the t9 snapshot (canonical serial suite 100/100); two pre-existing flakes recorded with numbers, and the concurrent-task churn listed
- [x] Changed assertions listed; no `.only`/`.skip`; minimal/no repairs; no git commands; verifier writes confined to `docs/build/shots/` and `docs/build/evidence/`
