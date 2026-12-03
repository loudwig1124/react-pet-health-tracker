# t21 · Verification — Home calendar (marked days, deep link, caption) — attempt 2

| | |
| --- | --- |
| Task | t21 (attempt 2) — Verify the calendar-for-logging change (t20, plan 12) on fresh bytes |
| Verdict | **PASS** — the Home row 1 is `Next appointments` + the shared `Calendar` (both 280 px, equal tops/bottoms) with no Logging chart; the calendar marks exactly the scheduled-visit days (fixture 6: 4–9 Dec; demo 6: 5, 7, 10, 14, 19, 24 Dec), navigates months with **real mouse clicks and keyboard** (t21's attempt-1 blocker was fixed by t29 and re-verified by t30), deep-links a day into the Appointments page's `?day=` state and returns unchanged, the one-line caption matches the journal numbers (6/6 fixture, 60/14 demo; Journal page 60), 1024 keeps Next appointments + Needs attention with no overflow, and the gate is green. 44/44 harness checks. |
| Snapshot | Gate build **23:32:18** (t29 fix in; frozen copy `/tmp/t21b-dist-18G8CN` used for all rendered evidence). The tree was stable through the date checks (no `src/`/`e2e/` edits after the build); mobile work (t24) is in progress and out of scope. |
| Harness | [`t21-verify.mjs`](./t21-verify.mjs) — 44 checks; raw [`t21-home-calendar.json`](./t21-home-calendar.json); run log [`t21-verify-run2.log`](./t21-verify-run2.log). |
| history | Attempt 1 (failed) found the month arrows were pointer-dead (caption overlay). t29 fixed the shared `AppointmentCalendar` (`nav z-10`, chevrons `pointer-events-none`); t30 proved the fix. This attempt re-ran the whole t21 matrix on the fixed build. |
| Rule | No git commands were run; the verifier wrote only `docs/build/shots/t21-*` and `docs/build/evidence/t21-*`; no app-code edits. |

## 1 · Gate table (build 23:32:18, fresh bytes)

| Step | Command | Result | Numbers |
| --- | --- | --- | --- |
| Typecheck | `pnpm typecheck` | **PASS** (exit 0) | 0 errors |
| Lint | `pnpm lint` | **PASS** (exit 0) | 0 errors, 8 pre-existing docs/design warnings (339 files) |
| Format | `pnpm format:check` | **PASS** (exit 0) | 282 files clean |
| Unit | `pnpm exec vitest run --maxWorkers=2` | **PASS** (exit 0) | **71 files / 552 tests** passed. The canonical default-parallel `pnpm test` flaked under the very loaded host (load average 12–17): 7 → 6 → 2 failures across runs, all lazy-chunk/Suspense timing tests that pass in isolation (desktop-shell palette, appointments-page lazy calendar, first-run, shell routing); `--maxWorkers=2` passed 552/552 (the t30 gate convention on the loaded machine). Logs: `t21-vitest.log`, `t21-vitest-gate2-retry*.log`, `t21-vitest-gate2-max2-1.log`. |
| Build + size gate | `pnpm build` | **PASS** (exit 0) | first load **187.4 / 200.0 kB**, CSS **17.1 / 35.0 kB**, all JS **344.9 kB gzip / 85 files** |
| Playwright (serial) | `PW_PORT=4611 pnpm exec playwright test --workers=1` | **PASS** (exit 0, 4.7 min) | **125/125 passed**, 0 failed, 0 skipped; Playwright-managed fresh `vite preview`; perf LCP 92 ms, 320 DOM nodes, no long tasks. |

Logs: [`t21-gate2-summary.txt`](./t21-gate2-summary.txt), [`t21-typecheck.log`](./t21-typecheck.log), [`t21-lint.log`](./t21-lint.log), [`t21-format.log`](./t21-format.log), [`t21-build.log`](./t21-build.log), [`t21-playwright.log`](./t21-playwright.log).

## 2 · Composition (rendered)

Fixture: 2 pets, 6 upcoming visits (+1…+6 days), 2 doses, 6 journal entries; frozen clock today 09:00.

| Viewport | Next appointments | Calendar | Row 1 | Row 2 | Chart / Logging |
| --- | --- | --- | --- | --- | --- |
| **1440 light** | 324 → 604 (**280.0**) | 324 → 604 (**280.0**) | 324 → 604 (280) | 628 → 814 (186), attention + journal | **0 / 0** |
| **1440 dark** | 280.0 | 280.0 | equal bottoms | natural | 0 / 0 |
| **1280 light** | 324 → 604 (**280.0**) | 324 → 604 (**280.0**) | 280 | natural | 0 / 0 |
| **1024 light** | 491 → 761 (270.0, natural) | **hidden 0×0** | — | attention 785→952; journal hidden | 0 / 0 |

No `logging-rhythm` card and no `svg[role="img"]` anywhere on Home; no due-forecast/Next-visit nodes; document overflow 0 at every width.

## 3 · Calendar (shared component, marked days, month navigation)

- **Shared, one implementation:** Home renders exactly one `[data-testid="appointments-calendar"]`, imported from `src/components/app/AppointmentCalendar.tsx` by `HomeCalendarCard` (the same module the Appointments page uses; only the optional `compact` class set differs).
- **Current month:** `data-month="2026-12-01"`; caption “December 2026”.
- **Marked days equal scheduled-visit days** (computed from the IndexedDB appointments — scheduled + future — and compared to the rendered dot cells):
  - fixture: **6** — `2026-12-04, 05, 06, 07, 08, 09` (chip 6);
  - demo household: **6** — `2026-12-05, 07, 10, 14, 19, 24` (chip 6), matching the appointments data read back from IndexedDB.
- **Month navigation (real mouse clicks):** `elementFromPoint` at both arrow centres returns the **BUTTON** (`Go to the Next/Previous Month`); clicks drove `2026-12-01 → 2027-01-01 → 2026-12-01 → 2026-11-01 → 2026-12-01` with captions December 2026 → January 2027 → December 2026 → November 2026 → December 2026. Keyboard focus + Enter also advances and returns. (The previous pointer-dead state is fixed; t30's evidence.)

## 4 · Deep link and Back

- Fixture: clicking the first marked day (**2026-12-04**) navigates to `/appointments?day=2026-12-04`; page title “Appointments”, day chip “04 Dec 2026”, meta “1 of 6 visits”, exactly 1 filtered row (“Fri 04 Dec 09:00 · Bella · Paws & Claws · Home visit 1 · Scheduled”).
- Browser Back returns to `/`; Home is unchanged (same month `2026-12-01`, same 6 dots, same caption, 280 pair).
- Demo household: first marked day **2026-12-05** → `/appointments?day=2026-12-05` (non-empty list, day chip); Back restores Home. Screenshot [`t21-appointments-day-1440.png`](../shots/t21-appointments-day-1440.png).

## 5 · Caption and the Journal numbers

- One-line caption `home-calendar-caption`: fixture **“6 entries · 6 this week”**, demo **“60 entries · 14 this week”** — no chart/axes.
- Computed from the journal rows (90-day window ending today; Monday–Sunday week): **6/6** and **60/14**; the Journal page's own count is **60 entries** (all demo entries inside the window), so the caption's total agrees with the page it summarizes.

## 6 · Responsive and budget

- 1024: Calendar (and Recent journal) hidden 0×0; `Next appointments` 491→761 (270 natural) and `Needs attention` 785→952 stay; no document overflow. The 280 px pair is verified at 1440/1280.
- Budget: first load **187.4 / 200 kB**, CSS 17.1/35, all JS **344.9 kB / 85 files**, first-load **320 DOM nodes**, LCP 92 ms on the loaded host, no long tasks.

## 7 · Screenshots (fresh, exact viewports)

| State | File |
| --- | --- |
| Home 1440 light | [`t21-home-1440-light.png`](../shots/t21-home-1440-light.png) |
| Home 1440 dark | [`t21-home-1440-dark.png`](../shots/t21-home-1440-dark.png) |
| Home 1280 light | [`t21-home-1280-light.png`](../shots/t21-home-1280-light.png) |
| Home 1024 light | [`t21-home-1024-light.png`](../shots/t21-home-1024-light.png) |
| Marked calendar closeup (1440 light) | [`t21-home-calendar-1440.png`](../shots/t21-home-calendar-1440.png) |
| Demo household Home (1440) | [`t21-home-demo-1440-light.png`](../shots/t21-home-demo-1440-light.png) |
| Filtered Appointments after a day click | [`t21-appointments-day-1440.png`](../shots/t21-appointments-day-1440.png) |

## 8 · Changed assertions (t20's list; t29's calendar fix is the related repair)

- **Unit:** dashboard-overview logging-rhythm test removed; composition test renamed and now asserts the calendar month, marked dots, chip, caption and zero charts; empty-state logging assertions replaced by the caption/count; first counters wait raised to 5 s; unused `localInstant` helper removed.
- **E2E dashboard.spec:** 1024 test logging→calendar visibility; composition test rewritten (calendar geometry at 1440/1280, dot/caption/count checks, marked-day deep link, Back, unmarked-day click, t20 frames/JSON).
- **E2E reduced-motion.spec:** deterministic waits for the dashboard island, the Home calendar and the idle Quick log before the parity snapshot.
- **Product API:** `AppointmentCalendar` gained the optional `compact` prop only.
- **Related repair t29:** `AppointmentCalendar.tsx` nav `z-10` in both class maps + chevron `pointer-events-none`; new pointer regression test in `e2e/mobile.spec.ts:734` (present and passing in the serial suite; verified in t30).
- Grep over `e2e/` and `src/`: **no `.only`, `.skip` or `.fixme`**. No git commands.

## 9 · Notes

- The gate's unit step needed `--maxWorkers=2`: with the host at load average 12–17, the canonical default-parallel `pnpm test` flaked on unrelated lazy-chunk/Suspense timing tests (different tests each run; each passes in isolation). The serial/narrowed run is green at 552/552 and Playwright is green at 125/125.
- Mobile work (t24, mobile shell) is in progress in the shared tree; the gate build is the 23:32:18 state and no `src/`/`e2e/` file changed after it during verification. The mobile work explains the slightly larger first-load (187.4 kB vs 185.2) — still within budget.
- The Home calendar's 280 px pair only exists at ≥1200; at 1024 the calendar hides with the secondary column (the established responsive rule), and `Next appointments` + `Needs attention` remain.

## 10 · Done?

- [x] Row 1 Next appointments + Calendar both 280 px with equal tops/bottoms at 1440 light/dark and 1280; row 2 unchanged; no Logging chart anywhere on Home
- [x] Shared calendar component, current month, marked days exactly the scheduled-visit days (fixture 6: 4–9 Dec; demo 6: 5, 7, 10, 14, 19, 24 Dec), month navigation by real pointer clicks and keyboard
- [x] Deep link to `/appointments?day=…` with the matching list, and Back restores Home unchanged
- [x] Caption one line and matches the journal numbers (6/6, 60/14) and the Journal page's count
- [x] 1024 keeps Next appointments + Needs attention, calendar hidden, no overflow at any width
- [x] Gate green on fresh bytes (unit at `--maxWorkers=2`, serial Playwright 125/125), first load/DOM reported, changed assertions listed, no skips/`.only`, no git commands
