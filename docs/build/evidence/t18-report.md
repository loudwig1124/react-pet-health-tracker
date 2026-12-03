# t18 · Verification — new Home composition (two rows, one chart)

| | |
| --- | --- |
| Task | t18 — Verify the plan-11 Home composition (t17) on fresh bytes |
| Verdict | **PASS** — on the rendered page Home is now two content rows: **Next appointments + Logging** both exactly **280 px** with equal tops/bottoms at 1440 and 1280, then **Needs attention + Recent journal**; the due forecast and Next visit cards are gone and exactly one chart remains (the Logging sparkline). Next appointments follows plan 11 (4 of 6 rows, soonest-first, `When · Pet · Status`, count chip 6, `All appointments`, status chip reused from the app, the designed empty state). KPI strip, greeting, Quick log, band and sidebar are unchanged (deltas below), the dead-code grep is clean, and first load stays level at 185.2 vs 185.1 kB. All 54 browser checks pass; no product repair applied. |
| Snapshot | Gate build **21:15:58** (t17 completed). Frozen build copy `/tmp/t18-t17-dist-4G66Kc` used for all rendered evidence. During verification the implementer started **t19** (dead-code cleanup: `nextVisitDay`, unrelated to the composition) and the queue holds t20/t22; those bytes are out of scope. |
| Harness | [`t18-verify.mjs`](./t18-verify.mjs) — composition + Next appointments + logging + empty state + band/sidebar; raw [`t18-home.json`](./t18-home.json) (54/54 checks); run log [`t18-verify-run.log`](./t18-verify-run.log). |
| Rule | No git commands were run; the verifier wrote only `docs/build/shots/t18-home-*` and `docs/build/evidence/t18-*`; no app-code edits. |

## 1 · Gate table (t17 tree, build 21:15:58)

| Step | Command | Result | Numbers |
| --- | --- | --- | --- |
| Typecheck | `pnpm typecheck` | **PASS** (exit 0) | `tsc -b`, 0 errors |
| Lint | `pnpm lint` | **PASS** (exit 0) | 0 errors, 8 warnings — all pre-existing in `docs/design/**`, none in `src/`/`e2e/` (325 files, 117 rules) |
| Format | `pnpm format:check` | **PASS** (exit 0) | 275 files clean |
| Unit/integration | `pnpm test` | **PASS on rerun** (first attempt exited 1 on one load-dependent timeout) | 69 files / **540 tests** passed on the canonical rerun. The first attempt timed out (5 s) on the pre-existing DOM test `src/app/__tests__/desktop-shell.test.tsx:46` under machine load average 9.19; that file passes 7/7 in isolation, the full suite passes with a 20 s timeout (540/540), and a subsequent canonical `pnpm test` run passed 540/540 — a load-dependent timing flake, not a t17 regression ([`t18-vitest-attempt3.log`](./t18-vitest-attempt3.log), [`t18-vitest-longtimeout.log`](./t18-vitest-longtimeout.log), [`t18-vitest-attempt4-1.log`](./t18-vitest-attempt4-1.log)) |
| Build + size gate | `pnpm build` | **PASS** (exit 0) | first load **185.2 / 200.0 kB**, initial CSS **16.7 / 35.0 kB**, all JS **343.8 kB gzip / 85 files** (was 345.7 kB / 84) |
| Playwright (all specs) | `PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=4551 pnpm exec playwright test --workers=1` | **PASS** (exit 0, 4.4 min) | **111/111 passed**, 0 failed, 0 skipped; Playwright-managed fresh `vite preview`. Perf in the suite: **LCP 68 ms**, **236 DOM nodes**, no long tasks; route swaps 39.2 / 27.6 / 15.3 / 29.3 ms (heavy host load at the time). |

Logs: [`t18-gate-summary.txt`](./t18-gate-summary.txt), [`t18-typecheck.log`](./t18-typecheck.log), [`t18-lint.log`](./t18-lint.log), [`t18-format.log`](./t18-format.log), [`t18-vitest.log`](./t18-vitest.log), [`t18-build.log`](./t18-build.log), [`t18-playwright.log`](./t18-playwright.log).

## 2 · Two rows, four cards (rendered)

Fixture: 2 pets (Bella, Miso), 6 upcoming visits (+1…+6 days), 2 attention doses, 6 journal entries; frozen clock `today 09:00`.

| Viewport | Row 1 (Next appointments / Logging) | Row 2 (Needs attention / Recent journal) | Chart count | Forecast / Next visit |
| --- | --- | --- | --- | --- |
| **1440 light** | both **324 → 604 (280.0)**, equal tops/bottoms Δ0.0 | both **628 → 814 (186.0)**, attention wide 711.4 + journal 384.6 stretched to 186.0 | **1** | 0 / 0 |
| **1440 dark** | both **324 → 604 (280.0)** | both **628 → 814 (186.0)** | **1** | 0 / 0 |
| **1280 light** | both **324 → 604 (280.0)** | both **628 → 795 (167.0)** | **1** | 0 / 0 |
| **1024 light** | Next appointments **491 → 761 (270.0)**; Logging **hidden 0×0** | Needs attention **785 → 952 (167.0)**; Recent journal **hidden 0×0** | 1 in the DOM (the hidden Logging island) | 0 / 0 |

At 1024 the established `<1200` secondary-slot behaviour hides Logging/Recent journal (0×0), so the two-card 280 px row exists at ≥1200; Next appointments stays visible and the frame follows plan 11. Row 1's top is 324 and its pinned height is 280 at 1440/1280; the row 2 top is 628 (16 px grid gap). No document overflow at any width.

## 3 · Next appointments card (plan 11)

- **Rows:** 4 rendered of 6 upcoming (`NEXT_APPOINTMENTS_LIMIT = 4`), **soonest-first** — Fri 04 Dec 09:00 Bella, Sat 05 Dec 09:00 Miso, Sun 06 Dec 09:00 Bella, Mon 07 Dec 09:00 Miso.
- **Columns:** exactly 3 spans per row — `When` (date+time, 9.5 rem), `Pet`, `Status`; clinic and purpose do **not** appear in the card (“Paws & Claws” / “Home visit” absent), as plan 11 requires (trimmed set).
- **Count chip:** `6` (`dashboard-next-appointments-count`), hidden when zero.
- **Link:** `All appointments` → `/appointments`.
- **Status badges:** 4 badges using the app's single `AppointmentStatusChip` (`data-testid="appointment-status-scheduled"`, visible text “Scheduled”) — the same component/vocabulary as the Appointments page.
- **Empty state:** with no upcoming visits the card shows “No upcoming visits” and the `Book visit` action (href `/appointments?new=1`), no rows and no count chip; screenshot [`t18-home-empty-1440.png`](../shots/t18-home-empty-1440.png).

## 4 · Logging card and its derivation still work

The one chart remains the ten-week sparkline: **10 points** (`circle[r="2.4"]`), **3 axis labels** (“28 Sept · 02 Nov · This week”), and the derived stats line: **6 entries · 90 days**, **6 this week**, **0 last week**, **0.5 / week** (matches the 6-entry fixture). With no journal entries the card shows its designed empty state (“Nothing logged yet” + “Open the journal”), visible in the empty-state frame.

## 5 · No dead code

- `grep -rn "DueForecastCard\|buildDueForecast\|NextVisit" src e2e` → **no matches** (ripgrep tool and shell both).
- `nextVisitDay` / `NextVisitDay` are also absent from `src/`/`e2e/` at this snapshot (t17 left them; t19 is the dedicated cleanup and has removed them by verification time — outside t18's scope but reported for completeness).
- No `due-forecast`, `next-visit`, forecast bars/gridlines or “Due forecast” text exists on Home (harness checks: 0, 0, 1 chart).

## 6 · Nothing else moved

| Fact | Pre-change reference | Now | Delta |
| --- | --- | --- | --- |
| Greeting row (1440/1280) | 100 → 174 | **100 → 174** | 0 |
| KPI strip (1440/1280) | 198 → 300 | **198 → 300** | 0 |
| Quick log (1440/1280) | 120 → 174 | **120 → 174** | 0 |
| Greeting / KPI / quick log (1024) | 100 / 264 / 186 | **100 / 264 / 186** | 0 |
| Band header | 76 | **76** | 0 |
| Right cluster left | 1243.875 | **1243.9** | +0.025 (rounding) |
| Theme / avatar left | 1338 / 1380 | **1338 / 1380** | 0 / 0 |
| Nav container | 707 | **708** | +1 px (fixture text “Household · 2 pets” vs the reference's “6 pets” + rounding; no clipping) |
| Last nav link right | 1013.15625 (+ one badge) | **1028.7** | = reference + 16 px appointments badge − 0.46 px (same 1 px nav shift); badge-adjusted Δ −0.46 |
| Sidebar | 280 (1440) / 248 (1024) | **280 / 248**, 2 pet rows, brand + add pet | 0 |

Both household badges are present in the band (Appointments 6, Vaccinations 2); the nav fits (708/708, no clipped item). No document overflow.

**Budget:** first load **185.2 kB vs 185.1 kB baseline** (+0.1 kB — level; limit 200), total JS **343.8 kB** (down 1.9 kB from 345.7; 85 vs 84 files), initial CSS 16.7 kB; first-load DOM **236 nodes** (was 267); LCP 68 ms in this run. The forecast card and its derivation are gone, so nothing grew.

## 7 · Screenshots (fresh, exact viewports)

| State | File |
| --- | --- |
| Home 1440 light | [`t18-home-1440-light.png`](../shots/t18-home-1440-light.png) |
| Home 1440 dark | [`t18-home-1440-dark.png`](../shots/t18-home-1440-dark.png) |
| Home 1280 light | [`t18-home-1280-light.png`](../shots/t18-home-1280-light.png) |
| Home 1024 light | [`t18-home-1024-light.png`](../shots/t18-home-1024-light.png) |
| Next appointments empty state (1440) | [`t18-home-empty-1440.png`](../shots/t18-home-empty-1440.png) |

All were opened and inspected: two rows, one chart, trimmed appointments card, and the empty state render as planned in both themes.

## 8 · Changed assertions (t17's own list)

From t17's completion report (all listed there):

- `e2e/dashboard.spec.ts` — counters test's next-visit checks replaced by Next-appointments + 'Scheduled' + no-next-visit; deleted the t8/t16 chart-row test (+ fixture), the forecast-bars test and all due-forecast/next-visit assertions; the 1024 test renamed/rewritten for plan 11; the KPI test measures `nextAppointmentsTop` instead of `forecastTop`; **two new tests** (composition + empty state).
- Unit: dashboard-overview forecast/next-visit tests removed, empty state updated, composition + 4-row-cap added; home-signals tests trimmed to logging; new `upcoming-appointments` tests.
- It also fixed the recorded pre-existing **Manage-height rounding flake** in `e2e/schedule.spec.ts` (the exact `toBe(28)` sub-pixel assertion flagged by t9) because it twice blocked the required full gate.
- Grep over `e2e/` and `src/`: **no `.only`, `.skip` or `.fixme`**. The gate suite (111/111) includes the new plan-11 tests.

## 9 · Findings and notes

- **No defect** in the Home composition: row-1 equality is 0.0 px at 1440/1280 (both 280), row 2 is natural and the journal stretches, the forecast/Next visit are gone, one chart remains, and the pre-change geometry is unchanged.
- **N1 — load-dependent Vitest flake (recorded, not a t17 regression).** The first canonical `pnpm test` attempt timed out (5 s) on `src/app/__tests__/desktop-shell.test.tsx:46` at machine load average 9.19; the file passes 7/7 alone, the full suite passes with a 20 s timeout (540/540), and the canonical rerun passed 540/540. The failing test opens the command palette from Home under jsdom; a longer timeout or a quieter host is the fix. Flagged for the owner; the verifier cannot edit test files (out of scope).
- **N2 — shared-tree churn.** t19 (dead-code cleanup) started during verification; t20 will replace the Logging card with the calendar and t21 will verify it. t18's rendered evidence is bound to the frozen 21:15:58 build (the t17 composition), and the KPI/greeting/quick log/band/sidebar deltas above are from that build.
- **N3 — plan deviation disclosed by t17:** the card titles keep the existing `text-overline` card-title language instead of the plan's literal “title 14/600”, because plan 11 also requires the styling and surviving cards unchanged. The acceptance does not prescribe the title size; the one-card-language invariant is otherwise met (rounded-xl, hairline, card background, header link, count chip).
- **N4 — 1024 row 1:** only Next appointments is visible (Logging hidden by the established sub-1200 secondary-slot rule), so the 280 px two-card pair is asserted at 1440/1280; the 1024 composition is captured and matches the agreed responsive behaviour.

## 10 · Done?

- [x] Two rows, four cards: row 1 both **280 px** with equal tops/bottoms at 1440 light/dark and 1280; row 2 Needs attention + Recent journal (journal stretched); Next visit gone; exactly one chart
- [x] Next appointments: 4 of 6 rows, soonest-first, `When · Pet · Status`, count chip 6, `All appointments` link, app status chips, empty state with `No upcoming visits` + `Book visit`
- [x] No dead code: `DueForecastCard` / `buildDueForecast` / `NextVisit` grep = 0; Logging ten points + stats still derived
- [x] KPI strip, greeting, Quick log, band and sidebar unchanged (deltas 0 / +0.025 / +1 px nav text-width; sidebar 280/248)
- [x] Budget: first load 185.2 vs 185.1 kB (level), total JS −1.9 kB, DOM 236
- [x] Gate green on the t17 tree except a load-dependent Vitest timeout that passes on rerun (recorded); Playwright 111/111, 0 skipped; changed assertions listed; no skips/`.only`; no git commands; screenshots 1440 light/dark, 1280, 1024 and empty state
