# t27 · Mobile P3 audit — 390×844 / 360×800, both themes, desktop unchanged

| | |
| --- | --- |
| Task | t27 — Phase P3 of plan 13: mobile audit on fresh bytes after P0/P1/P2 |
| Verdict | **FAIL — two blocking findings, one process deviation.** The shell, Home stack, list parity/sheets/flows, gate and the 1440 desktop all verify (248/252 browser checks), but: **F1** `/pets` is still the desktop table — its Edit/Delete/status controls are clipped/off-screen at both phone widths (plan 13 lists Pets as a card list; t26 recorded the deviation); **F2** many interactive controls are below the 44×44 touch rule (filters/segments 28–32 px high, calendar day cells 24/32 px, quick-log and secondary buttons 18–32 px), so the “every interactive control ≥44” acceptance is not met; **F3** one desktop spec was edited (`e2e/shell.spec.ts`, one retired 360-px fallback test removed by t24 with a SUPERSESSION comment). No product repair applied — `src/**`/`e2e/**` are outside this task's write scope. |
| Snapshot | Gate build **00:45:44** (P0/P1/P2 in; frozen copy `/tmp/t27-dist-s1YCkY` used for all rendered evidence). No `src/`/`e2e/` edit after the build during the audit. |
| Harness | [`t27-verify.mjs`](./t27-verify.mjs) — 252 checks (44 route walks, shell, Home, parity/flows, desktop); [`t27-touch-probe.mjs`](./t27-touch-probe.mjs) — sheet/calendar/filter sizes + desktop card tops. Raw: [`t27-mobile-audit.json`](./t27-mobile-audit.json), [`t27-touch-failures.json`](./t27-touch-failures.json), [`t27-touch-probe.json`](./t27-touch-probe.json); run log [`t27-verify-run.log`](./t27-verify-run.log). |
| Rule | No git commands; the verifier wrote only `docs/build/shots/t27-*` and `docs/build/evidence/t27-*`; no app/test edits. |

## 1 · Findings

**F1 · high (blocking the mobile definition of done) — `/pets` clipped controls at 390 and 360.**
`src/routes/pets/page.tsx:246` renders `PetsTable` unconditionally; there is no mobile card branch (plan 13's Pets card: avatar · name · species · status, tap opens the pet). Measured at both phone widths, light and dark:
- `pet-edit-*` / `pet-delete-*` buttons sit at **x 609.1–637.1 / 641.1–669.1**, entirely outside the 390/360 viewport (clipped by the table's internal scroller, not visible);
- the per-row status button (“Due”) has `right: 394.3` → **4.3 px clipped at 390 and 34.3 px at 360**; the DUE column header is visibly cut (see frame).
- Document and pane overflow are 0 (the table scrolls internally), but the controls are not reachable without sideways scrolling and the row actions are off-screen → the “no clipped control” acceptance fails on `/pets` in all four width/theme combinations. Frame: [`t27-pets-390-light.png`](../shots/t27-pets-390-light.png).
Required fix: implement the plan-13 Pets card list below 768 px (or an equivalent mobile treatment that brings status/edit/delete inside the viewport); add it to the mobile specs and re-audit.

**F2 · high — sub-44×44 interactive controls remain on the phone.**
Measured with bounding rects (visible controls; details in [`t27-touch-failures.json`](./t27-touch-failures.json) / [`t27-touch-probe.json`](./t27-touch-probe.json)):
- **Filters / segments / inputs:** `/vaccinations` status + vaccine selects **119×32, 131×32**; `/appointments` Upcoming/Past/Table/Calendar segment buttons **87.5×32, 48.9×32, 55.4×32, 79.3×32**; `/records` search **332×32**; `/journal` kind select **144×28** + search **224×32**; `/profile` due-soon select **152×32**; Quick log pet select **152×28**, log buttons **28 px high**.
- **Calendar:** Home compact day cells **24×24** (month arrows 28×28); Appointments calendar day cells **32×32** (arrows 32×32) — the Appointments calendar is fully visible on the phone.
- **Secondary buttons:** profile “Add email/phone/address” **18 px high**; pet Edit/Delete **28×28** (Pets) and **32×32** (pet overview); Pets sort-header buttons **14 px high**; “Clear filters” **32 px**.
- **Passing:** the five tabs are **55 px** high, every sheet/form control is **358×44 or 44×44** (vaccination actions/edit, record form, booking form), card row targets are large, and the top-bar controls are 44.
The plan's “rows and actions are ≥44×44 px” holds for rows/sheets but not for filters, calendar days or several secondary buttons; the t27 acceptance (“every interactive control ≥44×44 … including filters and row targets”) therefore fails.
Required fix: mobile min-height (44 px) for the filter/segment/quick-log/secondary controls; a mobile calendar treatment with ≥44 px day targets (or a day list); then re-run the touch audit.

**F3 · medium (process/deviation) — a desktop spec was edited.** `e2e/shell.spec.ts` (mtime 23:04) had the retired 360 px desktop-fallback test removed and replaced by a SUPERSESSION comment in t24 (recorded in t24's changed assertions; its intent now lives in `e2e/mobile.spec.ts`). Everything else matches: all other desktop specs predate the mobile work, and the desktop assertions (1024/1440) still pass. The t27 acceptance asks to *confirm no desktop spec was edited*; that cannot be confirmed literally — captain to accept the plan-sanctioned supersession (no desktop assertion values changed).

**F4 · low (already-disclosed deviation)** Plan 13's card table also lists **Pets** (covered by F1) and the Journal edit sheet was not converted (it is a feed, not one of the three tables; t26 disclosed this).

No other route had document/pane overflow, clipped controls or clipped tab labels.

## 2 · Route walk (390×844 and 360×800, light + dark)

All 11 routes × 2 widths × 2 themes were walked; every route except `/pets` passed every check:

| Route | Document overflow | Pane overflow | Clipped controls | Tab labels |
| --- | --- | --- | --- | --- |
| `/` Home | 0 | 0 | 0 | unclipped |
| `/pets` | 0 | 0 | **5 per width/theme** (F1) | unclipped |
| `/pets/audit-pet-bella` overview | 0 | 0 | 0 | unclipped |
| Appointments — table Upcoming / Past | 0 | 0 | 0 | unclipped |
| Appointments — calendar Upcoming / Past | 0 | 0 | 0 | unclipped |
| `/pets/audit-pet-bella/vaccinations` | 0 | 0 | 0 | unclipped |
| `/pets/audit-pet-bella/records` | 0 | 0 | 0 | unclipped |
| `/pets/audit-pet-bella/journal` | 0 | 0 | 0 | unclipped |
| `/profile` | 0 | 0 | 0 | unclipped |

Screenshots: `t27-<route>-390-light.png`, `-360-light.png`, `-390-dark.png` in `docs/build/shots/` (33 frames), plus `t27-home-stack-{390,360}-light.png`.

## 3 · Shell (hand checks, demo household)

- **Frame:** top bar **52 px** at y=0; tab bar **56 px** flush to the bottom (844/800); the desktop band (`app-header`) and rail (`app-sidebar`) are absent (0 nodes). The phone top bar is itself a `<header>` element — the walk's `header:1` is that bar, not the desktop band.
- **Tabs:** Home → Appointments → Vaccinations → Records → Journal → Home each navigated to `/`, `/appointments`, `/vaccinations`, `/records`, `/journal`; exactly one `aria-current="page"` each time.
- **Badges:** mobile tab-bar badges equal the desktop band on the same data — household `appointments 6`, `vaccinations 2`; pet scope `appointments 3`, `vaccinations 1` (fixture: 2 doses, 6 visits; Bella 1 dose, 3 visits).
- **Scope:** on `/pets/audit-pet-bella/vaccinations`, choosing Household → `/vaccinations`, choosing Bella → `/pets/audit-pet-bella/vaccinations`; Back returns to `/vaccinations`. Top-bar theme toggle flips light → dark in one click.
- Mobile shell testids: `mobile-top-bar`, `mobile-tab-bar`, `mobile-tab-*`, `mobile-scope-*`.

## 4 · Home

- **Stack order (tops strictly increasing at 390 and 360):** Next appointments (531→840) → Calendar (856→1108) → Needs attention (1132→1299) → Recent journal (1315→1435), after the 2×2 KPI strip. Left 16 px, cards 358 px wide at 390 / 328 px at 360; document overflow 0.
- **Strip readable at 360:** all four captions carry their full text, `scrollWidth == clientWidth`; the two long captions wrap to 2 lines (32 px) at both widths — no ellipsis.
- **Calendar:** 6 marked dots = chip 6; clicking the first marked day **2026-12-05** → `/appointments?day=2026-12-05` with exactly 1 card and the day chip “05 Dec 2026”; Back returns Home. (The month arrows work pointer + keyboard after t29.)

## 5 · Lists, sheets and one flow per entity (390 light)

- **Count parity (same fixture):** Vaccinations desktop rows **2** = mobile cards **2**; Appointments upcoming **6** = **6**; Health records **4** = **4**.
- **Sheets:** a vaccination card opens a **390-wide** bottom sheet; the actions are full-width 44 px rows. Edit → dose form (358×44 fields) → save turns the overdue card “Up to date” (count unchanged). Booking a visit through the sheet adds a card **6 → 7**; adding a record adds a card **4 → 5**. No table element renders on the three section lists at phone width.

## 6 · Desktop at 1440 — unchanged (0 px deltas vs the pre-mobile build)

| Anchor | Now | Pre-mobile reference | Δ |
| --- | --- | --- | --- |
| Band / header height | 76.0 | 76 (t11/t14) | **0** |
| Sidebar width | 280.0 | 280 | **0** |
| Home row 1 (Next appointments + Calendar) | 324→604, **280.0** both | 280 (t17/t20) | **0** |
| Home greeting / KPI / quick log tops | 100 / 198 / 120→174 | 100 / 198 / 120→174 | **0** |
| Section page head (Vaccinations) | 100→156 | 100→156 (t11) | **0** |
| Title / meta | 100→130 (24/30) / 138→156 (13/18) | same | **0** |
| Page action right edge | 1416 | 1416 | **0** |
| Page secondary row | 180→230 | 180→230 | **0** |
| Vaccinations table card top | 254 | 254 | **0** |
| Appointments table card top | 236 | 236 | **0** |
| Band nav last link right | 1058.7 | 1058.6875 (t13/t22 pin) | **+0.0125** |
| Charts on Home | 0 | 0 (t20) | **0** |
| Desktop specs edited | `e2e/shell.spec.ts` only (F3) | — | deviation |

## 7 · Gate (build 00:45:44)

| Step | Command | Result | Numbers |
| --- | --- | --- | --- |
| Typecheck | `pnpm typecheck` | **PASS** | 0 errors |
| Lint | `pnpm lint` | **PASS** | 0 errors, 8 pre-existing docs/design warnings |
| Format | `pnpm format:check` | **PASS** | 282 files clean |
| Unit | `pnpm test -- --maxWorkers=2` | **PASS** | **75 files / 565 tests** passed (6.9 s) |
| Build + size | `pnpm build` | **PASS** | first load **187.5 / 200.0 kB**, CSS **17.5 / 35.0**, all JS **347.6 kB / 87 files** |
| Playwright (serial) | `PW_PORT=4631 pnpm exec playwright test --workers=1` | **PASS** | **148/148 passed**, 0 skipped (4.6 min; LCP 44 ms, 320 DOM nodes, no long tasks); mobile specs run: `mobile.spec` 15, `mobile-home.spec` 7, `mobile-cards.spec` 16 |

Logs: [`t27-gate-summary.txt`](./t27-gate-summary.txt), [`t27-typecheck.log`](./t27-typecheck.log), [`t27-lint.log`](./t27-lint.log), [`t27-format.log`](./t27-format.log), [`t27-vitest.log`](./t27-vitest.log), [`t27-build.log`](./t27-build.log), [`t27-playwright.log`](./t27-playwright.log).

## 8 · Changed assertions (all listed)

- **t24:** `e2e/shell.spec.ts` — one retired 360 px desktop-fallback test removed + SUPERSESSION comment (F3); new `e2e/mobile.spec.ts` (14 tests), `useIsMobile` unit (5), `scope-switcher` unit (8).
- **t25:** new `e2e/mobile-home.spec.ts` (7 tests); dashboard-overview unit updated (calendar/caption/composition); `HomeKpiStrip` capture testids; `PageHead` compact mobile arm; `NextAppointmentsCard` wrap. No desktop spec edited.
- **t26:** new `e2e/mobile-cards.spec.ts` (16 tests) + 13 new card unit tests; no existing assertion changed; documented deviations (Pets, Journal edit sheet).
- **t29 (related fix):** `AppointmentCalendar` nav `z-10` + chevron `pointer-events-none`; pointer regression test in `e2e/mobile.spec.ts:734` (passing).
- No `.only`/`.skip`/`.fixme` in `e2e/` or `src/` (0 matches). No git commands; verifier wrote only `docs/build/shots/t27-*` and `docs/build/evidence/t27-*`.

## 9 · Done?

- [ ] Every route walked at 390/360 in both themes with zero horizontal scroll and **no clipped control** — **FAIL** on `/pets` (F1); the other 10 routes pass all 4 combinations
- [x] Shell verified by hand (bars 52/56, no band/rail, five tabs + `aria-current`, badges match desktop, scope keeps the section, Back, theme toggle)
- [x] Home stacks in the plan order, strip readable at 360, calendar dots and day deep-link work
- [x] List counts equal desktop rows; card taps open sheets; one flow per entity completed (edit dose, book visit, add record)
- [ ] Every interactive control ≥44×44 — **FAIL** (F2): filters/segments 28–32 px, calendar days 24/32 px, quick-log/secondary buttons 18–32 px; tabs/sheets/cards pass
- [ ] Desktop unchanged **and no desktop spec edited** — desktop geometry Δ0 everywhere, but `e2e/shell.spec.ts` was edited (F3, documented supersession)
- [x] Gate green with `--maxWorkers=2` (565 unit, 148 Playwright), first load 187.5/200 kB, screenshots per route at 390 and 360, changed assertions listed, no skips, no git
