# t14 · Verification — theme one-click toggle, scope-adaptive badges, Appointments calendar heading

| | |
| --- | --- |
| Task | t14 — Verify theme one-click toggle (t12), both band badges (t13 + plan 10) and the Appointments calendar heading removal (t15) |
| Verdict | **PASS** — one click flips dark→light and light→dark on the rendered page (root background/class/colour-scheme measured), the accessible name states the next action, reduced-motion and no-View-Transition paths flip in one click with no errors, and the pre-paint script makes the first animation frame already dark on reload (no flash). Both badges count in scope and equal the pages below (household 2/2, Bella 1/1, Miso 1/1, Coco hidden), a booking lights the appointments badge without a reload, the calendar table sits on the calendar card's top edge at 1440/1280 (1024 stacked 16 px), and the band's other elements are unmoved. All 63 browser checks pass; no product repair applied. |
| Snapshot | Gate build **20:50:56** (t12/t13/t15 completed; t17 Home composition in flight and out of scope). Full gate green: typecheck/lint/Vitest/build/Playwright **111/111, 0 skipped**; one transient `oxfmt` exit (clean scan) was re-run green. The browser harness ran against a frozen copy of that gate `dist` (`/tmp/t14-final-dist-4Q7S8t`). |
| Harness | [`t14-verify.mjs`](./t14-verify.mjs) — theme / badges / calendar / band phases, 63 checks; raw [`t14-theme.json`](./t14-theme.json), [`t14-badges.json`](./t14-badges.json), [`t14-calendar.json`](./t14-calendar.json), [`t14-band.json`](./t14-band.json), [`t14-summary.json`](./t14-summary.json); run log [`t14-verify-run-final.log`](./t14-verify-run-final.log). |
| Rule | No git commands were run by this task; the verifier wrote only `docs/build/shots/t14-{theme,band,calendar}-*` and `docs/build/evidence/t14-*`; no app-code edits. |

## 1 · Gate table (gate build 20:50:56, fresh bytes)

| Step | Command | Result | Numbers |
| --- | --- | --- | --- |
| Typecheck | `pnpm typecheck` | **PASS** (exit 0) | `tsc -b`, 0 errors |
| Lint | `pnpm lint` | **PASS** (exit 0) | 0 errors, 9 warnings at gate time (8 pre-existing `docs/design/**` + the verifier's then-unclean harness file; harness cleaned, re-run: **0 errors / 8 warnings**, 322 files, 117 rules) |
| Format | `pnpm format:check` | **PASS on re-run** (gate step exited 1 with a *clean* scan) | 272 files. The exit happened while another agent was writing the shared tree (a transient `oxfmt` race — the log said “All matched files use the correct format”); the immediate re-run exited 0: [`t14-format-rerun.log`](./t14-format-rerun.log) |
| Unit/integration | `pnpm test` | **PASS** (exit 0) | **68 files / 546 tests**, 0 failed |
| Build + size gate | `pnpm build` | **PASS** (exit 0) | first load **185.1 / 200.0 kB**, initial CSS **16.7 / 35.0 kB**, all JS 345.7 kB gzip / 84 files |
| Playwright (all specs) | `PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=4531 pnpm exec playwright test --workers=1` | **PASS** (exit 0, 3.7 min) | **111/111 passed**, 0 failed, 0 skipped; Playwright-managed fresh `vite preview`. Perf in the same suite: LCP **244 ms**, 267 DOM nodes, no long tasks > 50 ms; route swaps 14.8 / 6.3 / 6.4 / 6.3 ms. |

Logs: [`t14-gate-summary.txt`](./t14-gate-summary.txt), [`t14-typecheck.log`](./t14-typecheck.log), [`t14-lint.log`](./t14-lint.log), [`t14-vitest.log`](./t14-vitest.log), [`t14-build.log`](./t14-build.log), [`t14-playwright.log`](./t14-playwright.log). A transient `e2e/page-head.spec.ts` write by the in-flight t17 task landed during the suite (test-only; the suite collected 111 tests at start and passed all 111 against the 20:50:56 build).

## 2 · Theme toggle (t12) — one click always changes the appearance

Measured from the rendered page (`/profile`, 1440×900; root class, `data-theme`, `data-theme-preference`, `color-scheme`, body background, stored key, accessible name):

| State | html class | colour-scheme | body background | preference / stored | accessible name (next action) | View Transition calls |
| --- | --- | --- | --- | --- | --- | --- |
| dark start | `dark` | dark | **rgb(20, 23, 26)** | dark / dark | “Switch to light theme” | 0 |
| after **one** click | no `dark` | light | **rgb(250, 248, 245)** | light / light | “Switch to dark theme” | **1** |
| after a second click | `dark` | dark | rgb(20, 23, 26) | dark / dark | “Switch to light theme” | 2 |
| light start → one click | `dark` | dark | rgb(20, 23, 26) | dark / dark | “Switch to light theme” | 1 |
| reload with explicit dark | `dark` (first frame) | dark | rgb(20, 23, 26) | dark / dark | — | — |

- **No flash on reload:** an init script records the document at the first animation frame (the first paint opportunity). With `dark` stored, the first rAF already has `className="dark"`, `data-theme="dark"` and body background rgb(20,23,26); with `light` stored it has no dark class and the light background. The inline pre-paint script (`index.html`) is present in the served HTML and reads `pet-health.theme.v1`; the app store keeps the same key afterwards.
- **Accessible name states the next action:** `aria-label`, `title` and `aria-description` read “Switch to light theme” in dark and “Switch to dark theme” in light, with “Your choice is remembered in this browser.” in the description.
- **Reduced motion** (`prefers-reduced-motion: reduce`): one click dark→light, **0** View-Transition calls, no clip/no error.
- **No `document.startViewTransition`:** verified `typeof document.startViewTransition === 'undefined'`; one click dark→light, preference light, **0** console/page errors.
- **Explicit preference persists:** the click writes `light`/`dark` (never `system`); a reload re-applies it from the pre-paint key.

Screenshots — the dark↔light toggle pair: [`t14-theme-dark-before.png`](../shots/t14-theme-dark-before.png) → [`t14-theme-light-after.png`](../shots/t14-theme-light-after.png); plus [`t14-theme-light-before.png`](../shots/t14-theme-light-before.png), [`t14-theme-dark-after.png`](../shots/t14-theme-dark-after.png) and [`t14-theme-dark-after-two-clicks.png`](../shots/t14-theme-dark-after-two-clicks.png).

## 3 · Scope-adaptive badges (t13 + plan 10)

Fixture: Bella + Miso + Coco; 5 visits (2 genuinely upcoming, plus past/completed/cancelled rows that must not count) and 2 attention doses (Bella overdue, Miso due soon). Each badge is compared with the list the page below renders.

| Scope / route | Appointments badge | Page's Upcoming rows | Vaccinations badge | Attention rows on the page | Copy (title / aria-label) |
| --- | --- | --- | --- | --- | --- |
| household `/appointments` | **2** | **2** | 2 | — | `Household · 2 scheduled visits` |
| household `/vaccinations` | 2 | — | **2** | **2** (1 overdue + 1 due soon) | `Household · 1 overdue · 1 due soon` |
| Bella `/pets/:id/appointments` | **1** | **1** | 1 | — | `Bella · 1 scheduled visit` |
| Bella `/pets/:id/vaccinations` | 1 | — | **1** | **1** | `Bella · 1 overdue · 0 due soon` |
| Miso `/pets/:id/vaccinations` | 1 | — | **1** | **1** | `Miso · 0 overdue · 1 due soon` |
| Coco `/pets/:id` | **hidden** | — | **hidden** | — | — (zero renders nothing) |
| household `/` (walk back) | **2** | — | **2** | — | `Household · 2 scheduled visits` |

- **Zero hides; booking increments without a reload:** with no visits the appointments badge is absent; booking through the Book visit dialog makes it `data-count=1` with `Household · 1 scheduled visit` while the pathname stays `/appointments` and a `window.__noReload` marker set before the booking is still present afterwards (no reload).
- **Tooltip names the scope:** `title` and `aria-label` carry the scope label (`Household` / `Bella` / `Miso`) plus the count split; the Tooltip content uses the same string.
- Band frames at 1440: [`t14-band-1440-both-badges.png`](../shots/t14-band-1440-both-badges.png) (household, Appointments 2 + Vaccinations 2) and [`t14-band-1440-both-badges-pet.png`](../shots/t14-band-1440-both-badges-pet.png) (Bella, 1 + 1).

## 4 · Appointments segment heading (t15)

| Measurement | 1440 | 1280 | 1024 | Day selected (1440) |
| --- | --- | --- | --- | --- |
| “All visits in this segment” in the DOM | **absent** | absent | absent | absent |
| Table card top − calendar card top | **0.0 px** | **0.0 px** | 286.0 px (stacked) | **0.0 px** |
| Calendar bottom → table top (stacked gap) | — | — | **16.0 px** | — |
| Table `aria-label` | `Vet appointments` | `Vet appointments` | `Vet appointments` | `Vet appointments` |
| Tabs top | 180 | 180 | 180 | 180 |
| Page meta | `24 visits · 6 upcoming` | same | same | `1 of 6 visits` |
| Rows in the filtered table | 6 | 6 | 6 | **1** |
| Document overflow | 0 | 0 | 0 | 0 |

The day context survives outside the removed heading: the toolbar chip (`appointments-day-chip`) is visible with the selected date and the calendar footer says “Showing …”; clearing the chip returns to the default aligned state. Default table view (`/appointments`) has no segment heading and tabs at 180.

Screenshots: [`t14-calendar-1440.png`](../shots/t14-calendar-1440.png), [`t14-calendar-1280.png`](../shots/t14-calendar-1280.png), [`t14-calendar-1024.png`](../shots/t14-calendar-1024.png), [`t14-calendar-day-1440.png`](../shots/t14-calendar-day-1440.png).

## 5 · Band collateral — other elements unmoved

Measured on the pet-scope band `/pets/<bella>/vaccinations` at 1440 (the same breadcrumb state as the t24 reference) and compared with the pre-badge reference geometry:

| Fact | Reference (t24) | Now | Delta |
| --- | --- | --- | --- |
| Header height | 76 | **76** | 0 |
| First nav link left | 519.67 | **519.67** | 0 |
| Right cluster left (`band-actions`) | 1243.875 | **1243.88** | +0.005 (rounding) |
| Theme toggle / avatar left | 1338 / 1380 | **1338 / 1380** | 0 / 0 |
| Breadcrumb | `Household›Bella`, 11 px, href `/` | identical | 0 |
| Last nav link right | 1042.6875 | **1058.69** | **+16.0025 = the appointments badge width (16 px)** |
| Badge-adjusted last link right | 1058.6875 | 1058.69 | **+0.0025** |
| Nav content fit / clipping | — | client 712 / scroll 712, no clipped item | — |
| Document overflow | 0 | 0 | 0 |

The appointments badge's empty wrapper and gap pre-date t13, so adding the badge grows the link by exactly its 16 px width (not the wrapper/gap/margin); the frozen-band pin in `e2e/page-head.spec.ts` was updated by t13 to **1058.6875** and matches this measurement. The other badge (Vaccinations) was already in the t24 reference; the theme toggle and avatar did not move. First load stays within budget: **185.1 / 200 kB**.

Screenshot: [`t14-band-collateral-1440.png`](../shots/t14-band-collateral-1440.png) (full page).

## 6 · Changed assertions (all listed by their owners)

- **t12 (theme):** `src/lib/__tests__/theme.test.ts` — cycle assertions replaced by explicit-opposite (`dark→light`, `light→dark`) + resolved-`system` cases, label assertions changed to the resolved signature + a “never /system/” loop, added exhaustive (preference, OS) one-click and explicit-choice persistence tests. `animated-theme-toggler.test.tsx` — matchMedia models `prefers-color-scheme: dark`; accessible names updated to “Switch to dark/light theme” with the new aria-description; tri-state cycle test replaced by one-click light↔dark; no-VT, VT, reduced-motion tests rewired; 4 new owner-report tests. Unit shell tests (`src/app/__tests__/shell.test.tsx`, `desktop-shell.test.tsx`) and `e2e/shell.spec.ts` theme names/expectations updated. **New** `e2e/theme-toggle.spec.ts` (4 tests; its files are declared outside the src file list as a necessary scope deviation, stated in t12's report).
- **t13 (badges):** `e2e/dashboard.spec.ts` badge titles updated; `e2e/layout.spec.ts` fixture visit moved to a strictly future instant; `e2e/page-head.spec.ts` frozen-band pin **1042.6875 → 1058.6875** (+16 px = the appointments badge) with both badge counts/titles captured; **new** `e2e/nav-badge.spec.ts` (5 tests) and `src/components/layout/__tests__/attention-upcoming-visits.test.ts` (4 tests). No other assertion changed.
- **t15 (calendar):** no existing assertion changed; **new** `e2e/appointments-calendar.spec.ts` (2 tests) asserting heading absence, 1440/1280 top delta ≤1, 1024 stacked gap 16 ±1, table aria-label + role name, tabs/Manage/meta/no-overflow pins, and day selection/clear.
- Grep over `e2e/` and `src/`: **no `.only`, `.skip` or `.fixme`**. The gate suite (111/111) includes all of the above.

## 7 · Notes / snapshot caveats

- **N1 — transient `oxfmt` exit in the gate.** The format step reported exit 1 at 20:50:49 while another agent was writing the shared tree, but its log shows a clean scan (“All matched files use the correct format”); an immediate rerun exited 0 on 272 files. No unformatted file was found. Recorded rather than hidden.
- **N2 — t17 Home composition is in flight and out of t14's scope.** The gate build is 20:50:56; t17's edits (Home cards) landed around it, including a test-only write to `e2e/page-head.spec.ts` during the suite. The gate suite collected 111 tests and passed all 111; the theme/badge/calendar targets are untouched by t17. t18 covers the new Home composition.
- **N3 — badge growth model.** The appointments badge's wrapper/gap/margin exist independently of the badge; the nav grows by exactly the badge's 16 px width, matching t13's updated pin.

## 8 · Done?

- [x] Theme: from dark **one** click → light (root background rgb(250,248,245), colour-scheme light); from light one click → dark; accessible name states the next action
- [x] Reduced motion and no-`startViewTransition` paths flip in one click with no errors; the pre-paint script makes the first frame dark on reload (no flash); explicit preference persists
- [x] Appointments badge = Upcoming list length on household (2 = 2) and pet routes (1 = 1); zero hides; booking increments without reload; tooltips name the scope; household→pet→household counts change with scope
- [x] Appointments calendar: no segment heading; table top = calendar top at 1440/1280 (0.0 px); 1024 stacked on the 16 px gap; day chip/footer/aria preserved
- [x] Band others unmoved: header 76, first link 519.67, actions 1243.88, theme/avatar 1338/1380, breadcrumb unchanged; last link +16.0025 = the added badge; no clipping/overflow; first load 185.1/200 kB
- [x] Gate green on fresh bytes (111/111 Playwright, 546 Vitest, build size PASS; lint/format re-run clean); changed assertions listed; no skips/`.only`; no git commands
