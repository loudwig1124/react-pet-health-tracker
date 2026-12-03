# t32 · Mobile verification round 2 — after the t31 repairs

| | |
| --- | --- |
| Task | t32 — re-run of the P3 mobile audit on fresh bytes after t31 closed t27's blockers |
| Verdict | **PASS** — 340/340 browser checks and a green gate. `/pets` now renders cards with 44 px Edit/Delete inside the viewport at 390/360; every content-pane control measures ≥44 (filters/segments/quick log/profile buttons fixed, all sheet controls 44, calendar day cells 44 on both surfaces); the 1440 desktop is pinned unchanged; the only sub-44 item left is the **deliberately documented** Sample-data switch track (32×18.4 with a 54×32.4 hit relief inside a 94.4 px row; t31's touch spec excludes `role="switch"` with a WCAG 2.5.8-AA rationale), and the shell's focus-only skip link (120×36, off-screen until focused, outside the content pane). |
| Snapshot | Gate build **01:46:52** (post-t31; frozen copy `/tmp/t32-dist-Iuh7YE` used for all rendered evidence). No `src/`/`e2e/` edit after the build; the only desktop-spec change is t24's captain-accepted supersession + its DECISION ON RECORD note (written 01:40, pre-build). |
| Harness | [`t32-verify.mjs`](./t32-verify.mjs) — 340 checks (44 route walks, shell, Home, parity/flows, desktop, full-content touch); [`t32-extra-probe.mjs`](./t32-extra-probe.mjs) — Pets cards, calendar target sizes, sheets, desktop control pins, F4 decision. Raw: [`t32-mobile-audit.json`](./t32-mobile-audit.json), [`t32-touch-failures.json`](./t32-touch-failures.json), [`t32-extra-probe.json`](./t32-extra-probe.json). |
| Rule | No git commands; the verifier wrote only `docs/build/shots/t32-*` and `docs/build/evidence/t32-*` (and removed three unused-variable warnings from its own t27 harness files). No app/test edits. |

## 1 · t27 findings — closed

| Finding | Proof on the fresh build |
| --- | --- |
| **F1** `/pets` clipped at 390/360 | **Closed.** Mobile now renders `PetsCards`: `table` 0 nodes, **2 cards** (358 px wide at 390, 328 at 360); **Edit 44×44 at x 275.0–319.0** and **Delete 44×44 at x 323.0–367.0** (390), **x 245.0–289.0 / 293.0–337.0** (360) — all inside the viewport, no clipped control, document/pane overflow 0. Tap → `/pets/audit-pet-bella`; Edit → prefilled form (“Miso”); Delete → dialog; sort select/dir 96×44 / 44×44. |
| **F2** sub-44 filters/segments/quick log/profile buttons | **Closed.** Every content-pane control measures ≥44 on all 44 walks: Vaccination selects 119×44 / 121×44; Appointments segments 87.5×44 / 48.9×44 / 55.4×44 / 79.3×44; Journal kind 144×44, search 224×44; Profile due-soon 152×44, owner edit 45.7×44, add email 77.9×44; quick-log controls 44 high. The sheet audit measures **4 / 8 / 10 / 7** controls in the vaccination actions, vaccination form, record form and booking form — all 358×44 or 44×44. (Only the documented `role="switch"` track is below 44; see §5.) |
| **F3** calendar day cells 24/32 | **Closed.** Home compact calendar day cells **44×44** and month arrows **44×44**; Appointments calendar day cells **44×44** and arrows **44×44**; grid overflow **0** on both surfaces at 390 and 360. Desktop stays pinned: Home compact 24×24 with 28×28 arrows and 280 px card; Appointments 32×32 with 32×32 arrows and 12 px padding. |
| **F4** desktop spec edited | **Resolved by decision.** `e2e/shell.spec.ts` carries the captain's *DECISION ON RECORD* (2026-12-04, t31): the t24 supersession of the retired 360 px desktop-fallback test is accepted as plan-sanctioned; the note is comment-only, no assertion value changed, and the file's tests pass. |
| **F5** Journal edit sheet | **Recorded deviation** (unchanged): Journal remains a feed; no sheet added this round. |
| Extra (t31) | The pre-existing 2 px pane overflow on the pet overview at 360 is fixed: all 44 walks report pane overflow 0. |

## 2 · Route walk (390×844 and 360×800, light + dark)

44 walks (11 routes × 2 widths × 2 themes): **zero** horizontal document scroll, **zero** pane overflow, **zero** clipped controls, tab labels unclipped — including `/pets` (cards) and the Appointments four views. 35 frames: `t32-<route>-390-light.png`, `-360-light.png`, `-390-dark.png` in `docs/build/shots/`, plus `t32-home-stack-{390,360}-light.png`.

## 3 · Shell, Home, lists (hand/flow checks)

- **Shell:** top bar 52, tab bar 56 flush to the bottom, no desktop band/rail; five tabs navigate to `/`, `/appointments`, `/vaccinations`, `/records`, `/journal` with exactly one `aria-current` each; mobile badges equal the desktop band (household `appointments 6 / vaccinations 2`; pet `3 / 1`); scope switch keeps the section (`/pets/audit-pet-bella/vaccinations` ↔ `/vaccinations`) and Back returns; top-bar theme toggle flips in one click.
- **Home:** plan order at both widths — Next appointments 563→896, Calendar 912→1304, Needs attention 1328→1519, Recent journal 1535→1683 (tops strictly increasing); four KPI captions full text/unclipped (long ones wrap at 360); calendar marks **6** days (5–10 Dec) with chip 6; clicking 2026-12-05 → `/appointments?day=2026-12-05` with 1 card + day chip; Back returns Home.
- **Lists:** desktop rows **2 / 6 / 4** = mobile cards **2 / 6 / 4** (Vaccinations / Appointments / Records); vaccination card → 390-wide sheet → Edit → save turns the overdue dose “Up to date”; booking a visit **6→7** cards; adding a record **4→5**.

## 4 · Desktop at 1440 — unchanged (Δ0)

| Anchor | Now | Pre-mobile reference | Δ |
| --- | --- | --- | --- |
| Band / header | 76.0 | 76 | 0 |
| Sidebar | 280.0 | 280 | 0 |
| Home row 1 (Next appointments + Calendar) | 324→604, 280.0 both | 280 | 0 |
| Greeting / KPI / quick log | 100→174 / 198→300 / 120→174 | same | 0 |
| Section head (Vaccinations) | 100→156 | 100→156 | 0 |
| Title / meta | 100→130 (24/30) / 138→156 (13/18) | same | 0 |
| Page action right | 1416 | 1416 | 0 |
| Table card tops | 254 (Vaccinations) / 236 (Appointments) | 254 / 236 | 0 |
| Band nav last link right | 1058.7 | 1058.6875 | +0.0125 |
| Desktop control sizes | filters 32, segments 32, pets Edit 28, Home calendar 24/28, Appointments 32/32, p-3 | unchanged | 0 |

Desktop specs: only `e2e/shell.spec.ts` was edited (t24's retired 360 fallback test + the captain's decision note); no desktop assertion values changed and all desktop tests pass.

## 5 · Documented exceptions (reported, not hidden)

- **Sample-data switch (Profile → Settings):** the Radix `Switch` track is **32×18.4**, inside a **326×94.4** preference row whose `label[for="sample-data"]` (326×14) toggles it; the component's `after:-inset-x-3 -inset-y-2` pseudo-element extends the hit relief to **54×32.4**. t31's `e2e/mobile-touch.spec.ts` deliberately excludes `role="switch"` (WCAG 2.5.8 AA is met by size + spacing; growing the pill would change the control on both frames). It is the only content-pane control below 44.
- **Shell skip link:** 120×36, positioned off-screen until focused (`top −88…−52`) — a keyboard a11y affordance outside the content pane, not a touch target.

## 6 · Gate (build 01:46:52)

| Step | Command | Result | Numbers |
| --- | --- | --- | --- |
| Typecheck | `pnpm typecheck` | **PASS** | 0 errors |
| Lint | `pnpm lint` | **PASS** | 0 errors, 8 pre-existing docs/design warnings after the verifier-harness warnings were cleaned (gate run: 11 warnings, 0 errors) |
| Format | `pnpm format:check` | **PASS** | 294 files clean |
| Unit | `pnpm test -- --maxWorkers=2` | **PASS** | **75 files / 565 tests** |
| Build + size | `pnpm build` | **PASS** | first load **187.5 / 200.0 kB**, CSS **17.6 / 35.0**, all JS **348.2 kB / 87 files** |
| Playwright (serial) | `PW_PORT=4651 pnpm exec playwright test --workers=1` | **PASS** | **153/153 passed**, 0 skipped (5.0 min; LCP 228 ms, 320 DOM nodes, no long tasks) — includes `mobile-pets` 3, `mobile-touch` 2, `mobile-home` 7, `mobile-cards` 16, `mobile` 15 |

Logs: `t32-gate-summary.txt`, `t32-typecheck.log`, `t32-lint.log` (+ rerun), `t32-format.log`, `t32-vitest.log`, `t32-build.log`, `t32-playwright.log`.

## 7 · Changed assertions (all listed)

- **t31:** `e2e/mobile-home.spec.ts` compact day-cell pin **24×24 → 44×44** (+ header comment); new `e2e/mobile-pets.spec.ts` (3 tests) and `e2e/mobile-touch.spec.ts` (2 tests); `e2e/shell.spec.ts` comment-only DECISION ON RECORD. No desktop assertion value changed anywhere.
- Earlier mobile round (t24/t25/t26/t29): shell test supersession, new `mobile.spec.ts` (15), `mobile-home.spec.ts` (7), `mobile-cards.spec.ts` (16), unit tests for mobile hooks/cards/scope; AppointmentCalendar `compact` prop and the t29 nav stacking fix (pointer regression test).
- Grep over `e2e/` and `src/`: **0** `.only` / `.skip` / `.fixme`. No git commands; verifier wrote only `docs/build/shots/t32-*` and `docs/build/evidence/t32-*`.

## 8 · Done?

- [x] All routes walked at 390/360 in both themes — zero horizontal document scroll, zero pane overflow, zero clipped controls
- [x] Shell hand-checked (bars, no band/rail, five tabs + aria-current, badge parity, scope switch, Back, theme toggle)
- [x] Home stacks in plan order, strip readable at 360, calendar marks and day deep-link work
- [x] List counts equal desktop rows, sheets open, one completed flow per entity
- [x] Touch audit: every content-pane control ≥44 except the documented Sample-data switch (reported); tabs, sheets, filters, segments, quick log, row targets all pass
- [x] Desktop at 1440 unchanged (Δ0 anchors + control sizes); the only desktop-spec edit is the captain-accepted supersession note (no assertion values changed)
- [x] Gate green with `--maxWorkers=2` (565 unit; 153 serial Playwright), first load 187.5/200 kB, 35 route screenshots, changed assertions listed, no skips, no git
