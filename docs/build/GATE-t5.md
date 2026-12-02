# GATE t5 — PetLog redesign: gate + visual verification

| | |
| --- | --- |
| Task | t5 — Gate and visual verification of the PetLog redesign (verifier) |
| Verdict | **PASS** — one minimal repair applied and re-gated; observations listed in §9 |
| Date | 2026-12-02, Asia/Manila |
| Revision | `57bd461` + the PetLog delivery (the redesign is **uncommitted** in the working tree, as is every other task's work in this cycle) |
| Gate logs | [`evidence/verify-t5-gates-final.log`](./evidence/verify-t5-gates-final.log) · [`evidence/verify-t5-playwright-final.log`](./evidence/verify-t5-playwright-final.log) · [`evidence/verify-t5-visual-run.log`](./evidence/verify-t5-visual-run.log) |
| Visual harness | archived at [`evidence/t5-verify.spec.ts`](./evidence/t5-verify.spec.ts) (run once, then removed from `e2e/` so the delivered tree keeps only the repair) |
| Evidence JSON | [`verify-t5-toggle.json`](./evidence/verify-t5-toggle.json), [`verify-t5-contrast.json`](./evidence/verify-t5-contrast.json), [`verify-t5-fallback-reduced-motion.json`](./evidence/verify-t5-fallback-reduced-motion.json), [`verify-t5-fallback-no-view-transition.json`](./evidence/verify-t5-fallback-no-view-transition.json), [`verify-t5-nav-fit.json`](./evidence/verify-t5-nav-fit.json) |

## 1 · Gate table (delivered tree, fresh build)

Every step below ran on the tree **after** the §9 repair and after a fresh `pnpm build`; the Playwright
server was started by Playwright itself on an isolated port, so no stale preview could serve old hashes.

| Step | Command | Result | Numbers |
| --- | --- | --- | --- |
| Typecheck | `pnpm typecheck` | **PASS** (exit 0) | `tsc -b`, 0 errors |
| Lint | `pnpm lint` | **PASS** (exit 0) | `oxlint`: 0 warnings, 0 errors · 263 files · 117 rules |
| Format | `pnpm format:check` | **PASS** (exit 0) | `oxfmt`: all 250 files formatted |
| Unit/integration | `pnpm test` | **PASS** (exit 0) | **61 files / 467 tests** |
| Build + size gate | `pnpm build` | **PASS** (exit 0) | see §2 |
| Playwright (all specs) | `PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=4385 pnpm exec playwright test --workers=1` | **PASS** (exit 0) | **72/72**, 0 failed, 0 skipped, 0 console/page errors (the shared fixture fails any spec whose page logs an error) |
| Visual/theme harness | `e2e/t5-verify.spec.ts` (archived) | **PASS** | 6/6 hand-driven tests (§4–§7) |

Earlier in the same gate: one full suite run with Playwright's **default parallelism** on a different
isolated port (4383) reported 70/72 — the two failures were `e2e/layout.spec.ts` at 1440 with a 15 px
inset, they do not reproduce in isolation (2/2 serial runs) or in the canonical `--workers=1` gate run
(72/72), and the repaired nav classes are `<1280`-only. Recorded as a flake in §9, not as a product
failure (the project's own `scripts/gate.sh` also runs Playwright with `--workers=1`).

## 2 · Size gate (gzip, `dist/`)

| Budget | Limit | Measured | Result |
| --- | --- | --- | --- |
| First load (shell + `/`) | 200.0 kB | **181.6 kB** | PASS |
| Initial CSS | 35.0 kB | **16.47 kB** (check-size prints 16.1) | PASS |
| Largest lazy chunk | 90.0 kB | **24.3 kB** (`write-helpers`) | PASS |
| Eager-shell content | no table/calendar/palette/chart/motion code in the first chunk | none present | PASS |
| All JS chunks | — | 339.7 kB gzip across 81 files | — |

Perf spec in the same suite: LCP **44 ms**, **264** DOM nodes, no long task > 50 ms; route swaps
Appointments 9.4 ms · Vaccinations 4.8 ms · Health Records 4.1 ms · Journal 6.7 ms.

## 3 · What was looked at, not assumed

The screenshots were opened and inspected (1440, 1024 and 900; light and dark). The shell shows the
expected shape at every width:

- **Messenger sidebar lists only pets.** At 1440 the sidebar is the brand row, “PETS / All pets”, six
  pet rows (Bella, Coco, Juniper, Miso, Nala, Pepper), and one pinned “Add pet”. No Dashboard/Profile/
  Appointments/… links survive in the sidebar (asserted from the DOM too). Below 1024 it collapses to
  the 72 px avatar rail; the add action stays as a plus with tooltip/accessible name; the empty
  household shows “No pets yet · Add your first pet” plus the pinned add.
- **Contextual top nav.** Five items in order Home · Appointments · Vaccinations · Health Records ·
  Journal, the active one carrying the accent pill + underline + `aria-current="page"`; wordmark →
  Home; owner avatar → Profile; theme toggle beside it. The Vaccinations item carries the live
  attention count (5 with the demo household).
- **Pet-scoped section.** `/pets/demo-pet-bella/appointments` shows the Bella avatar, the
  “Appointments” overline, the “Bella” heading, the Bella row active in the sidebar, the Appointments
  nav item active, **no pet filter** in the toolbar and exactly **1 visit** — Bella's only upcoming
  visit. The household `/appointments` shows the pet filter, **6 visits** and rows for Bella, Miso,
  Coco, Nala, Pepper and the Household visit.
- **Home** is household-wide: counters 6 pets / 2 overdue / 3 due soon / 2 visits this week, the pets
  card with per-pet status chips, Needs attention, Next visit and Recent journal; no pet is selected
  and Home is the only active nav item.
- **Deep link** `/pets/demo-pet-miso/vaccinations` (fresh document, as if pasted) opens Miso's
  Vaccinations with “7 doses · 1 pet”, Miso rows only, no pet filter and Miso active in the sidebar.
- **Dark theme** is a real second palette: dark canvas/sidebar/header/cards, readable status chips,
  teal primary on dark, wordmark light+accent; no large light surface survives (scanned the DOM for
  visible ≥10,000 px² backgrounds with luminance > 0.85 — the list is empty).

## 4 · Scope rule, driven by hand

All via mouse clicks on the rendered build (no direct store pokes), with DOM assertions and screenshots:

| Step | Expected | Observed |
| --- | --- | --- |
| Home → click **Bella** in the sidebar | `/pets/demo-pet-bella`, pet overview, Home still reads active | ✅ path + `pet-detail` + “Bella” heading + Home `aria-current` |
| Press **Appointments** in the top nav | `/pets/demo-pet-bella/appointments`, that pet's appointments | ✅ path, heading “Bella”, overline “Appointments”, `pet-section-appointments`, no `appointments-filter-pet`, count “1 visit”, all row Pet cells = “Bella” |
| Press **Home** | scope clears, `/`, household home, no pet active | ✅ path `/`, “Home” heading, Home active, Bella row `data-active=false` |
| Press **Appointments** again | household-wide | ✅ path `/appointments`, pet filter visible, count “6 visits”, >1 distinct pet in rows |
| Click the **wordmark** from a scoped page | scope clears | ✅ `/` |
| Click the **sidebar brand** from a scoped page | scope clears | ✅ `/` |
| Select a pet while a section is open (dark run) | keeps that section for the new pet | ✅ sidebar Bella from `/appointments` → `/pets/demo-pet-bella/appointments` |
| **Reload** a scoped URL | scope survives | ✅ path unchanged, “Bella” + “Appointments”, nav active, sidebar row active |
| **Paste** `/pets/demo-pet-miso/vaccinations` | scope survives a cold entry | ✅ path, “Miso” + “Vaccinations”, no pet filter, all rows “Miso” |

No console error appeared in any of these runs (the `consoleErrors` auto-fixture fails a spec on any
`console.error`/page error; all six visual tests and all 72 suite tests passed).

## 5 · Theme toggle — the reveal, not a guess

Clicked `header-theme-toggle` while `document.startViewTransition` was wrapped to record calls
([`verify-t5-toggle.json`](./evidence/verify-t5-toggle.json)):

| Check | Observed |
| --- | --- |
| View Transition invoked | `startViewTransition` calls = **1** |
| Circle geometry written from the button | `--theme-toggle-x: 1341px`, `--theme-toggle-y: 31.5px`, `--theme-toggle-r: 1597.68px`, `--theme-toggle-duration: 400ms` |
| Clip-path reveal actually runs | `theme-circle` animation present on the view-transition frame, **duration 400 ms**, keyframes animate `clipPath`; mid-reveal stills show the dark frame growing as a circle from the toggle over the old light frame ([`petlog-toggle-reveal-mid-1440.png`](./shots/petlog-toggle-reveal-mid-1440.png), [`petlog-toggle-reveal-late-1440.png`](./shots/petlog-toggle-reveal-late-1440.png)) |
| Flip without reload | a `window.__t5NoReload` marker set before the click is still `"kept"` after the 400 ms reveal; `html.dark` true, `data-theme-preference="dark"`, body background `rgb(20, 23, 26)` |
| Choice survives reload | `localStorage['pet-health.theme.v1'] = 'dark'`; after `page.reload()` — `html.dark` true, preference `dark`, stored `dark` |
| No half-painted dark frame | no `theme-circle` animation left running; DOM scan for light surfaces returns `[]` |

## 6 · Toggle fallbacks

| Fallback | Setup | Observed |
| --- | --- | --- |
| `prefers-reduced-motion: reduce` | `page.emulateMedia({ reducedMotion: 'reduce' })` + recorder | `startViewTransition` calls **0**, no `--theme-toggle-*` geometry, no `theme-circle` animation; theme flips light→dark; body/sidebar/header all `rgb(20, 23, 26)`; no console error; stills show a complete dark viewport ([`petlog-dark-toggle-reduced-motion-1440.png`](./shots/petlog-dark-toggle-reduced-motion-1440.png)) |
| `document.startViewTransition` unavailable | stubbed to `undefined` in `addInitScript` before the app boots | `typeof document.startViewTransition === 'undefined'`; click flips to dark, no geometry, no `theme-circle`, body/top-nav `rgb(20, 23, 26)`, no console error; stills show a complete dark viewport ([`petlog-dark-toggle-no-view-transition-1440.png`](./shots/petlog-dark-toggle-no-view-transition-1440.png)) |

## 7 · Contrast measured on the rendered DOM (not from the palette)

WCAG 2.x ratio of the computed text colour over the composited effective background, measured on
`/vaccinations` with the demo household ([`verify-t5-contrast.json`](./evidence/verify-t5-contrast.json)).
AA normal text = 4.5:1.

| Surface | Light | Dark |
| --- | --- | --- |
| Body text — page title (24 px/600) on paper | **16.41** | **15.97** |
| Body text — table cell (14 px/400) on card | **17.39** | **14.23** |
| Muted caption — “40 doses · 6 pets · 2 overdue” (13 px) | **5.36** | **7.20** |
| Muted caption — sidebar “PETS” overline (11 px/700) | **5.36** | **7.20** |
| Status chip — **Overdue** | **5.67** | **5.84** |
| Status chip — **Due soon** | **4.56** | **7.18** |
| Status chip — **Up to date** | **5.62** | **7.36** |

No sample is below 4.5 in either theme (`failures: []`).

## 8 · Screenshots (all in `docs/build/shots/`)

Light — 1440 / 1024 / 900 (sidebar, active nav, scoped section, Home):

| State | 1440 | 1024 | 900 |
| --- | --- | --- | --- |
| Home, populated sidebar, Home active | [`petlog-light-home-1440.png`](./shots/petlog-light-home-1440.png) | [`petlog-light-home-1024.png`](./shots/petlog-light-home-1024.png) | [`petlog-light-home-900.png`](./shots/petlog-light-home-900.png) |
| Pet-scoped Appointments (Bella), Appointments active | [`petlog-light-scoped-appointments-1440.png`](./shots/petlog-light-scoped-appointments-1440.png) | [`petlog-light-scoped-appointments-1024.png`](./shots/petlog-light-scoped-appointments-1024.png) | [`petlog-light-scoped-appointments-900.png`](./shots/petlog-light-scoped-appointments-900.png) |
| Empty pets sidebar + add action | [`petlog-light-sidebar-empty-1440.png`](./shots/petlog-light-sidebar-empty-1440.png) | [`petlog-light-sidebar-empty-1024.png`](./shots/petlog-light-sidebar-empty-1024.png) | [`petlog-light-sidebar-empty-900.png`](./shots/petlog-light-sidebar-empty-900.png) |

Light extras: [`petlog-light-household-appointments-1440.png`](./shots/petlog-light-household-appointments-1440.png)
(household section, active indicator), [`petlog-light-scoped-vaccinations-1440.png`](./shots/petlog-light-scoped-vaccinations-1440.png)
(pasted deep link), [`petlog-light-topnav-1024.png`](./shots/petlog-light-topnav-1024.png) (nav-fit record).

Dark — 1440: [`petlog-dark-home-1440.png`](./shots/petlog-dark-home-1440.png),
[`petlog-dark-household-appointments-1440.png`](./shots/petlog-dark-household-appointments-1440.png),
[`petlog-dark-scoped-appointments-1440.png`](./shots/petlog-dark-scoped-appointments-1440.png),
[`petlog-dark-sidebar-empty-1440.png`](./shots/petlog-dark-sidebar-empty-1440.png).

Required pairs:

| Pair | File |
| --- | --- |
| Shell before the redesign (committed pre-redesign gate shot, `57bd461:docs/build/shots/local-1440-dashboard.png`) | [`petlog-before-1440.png`](./shots/petlog-before-1440.png) |
| Shell after (light Home, current build) | [`petlog-after-1440.png`](./shots/petlog-after-1440.png) |
| Light shell 1440 | [`petlog-light-1440.png`](./shots/petlog-light-1440.png) |
| Dark shell 1440 | [`petlog-dark-1440.png`](./shots/petlog-dark-1440.png) |

The `before` image is the **committed** 1440 shell screenshot of release one (`local-1440-dashboard.png`
at `57bd461`), extracted with `git show` so it cannot be confused with a regenerated file. It shows the
old six-destination sidebar + page-subtitle header and three pets; the after image shows the pets-only
sidebar, the five-section nav and the six-pet demo household.

## 9 · Defects and observations

| # | Severity | Finding | Status |
| --- | --- | --- | --- |
| 1 | **medium** | At **1024 px with the Vaccinations attention badge rendered**, the contextual top nav overflowed its scroll box by **21 px** and clipped “Journal” to “Journ” (`[data-testid="topnav"]` overflow-x-auto; `src/components/layout/AppTopNav.tsx:90`). Measured: nav client 521 px / scroll 542 px, Journal 74 px wide but only 52 px visible. This is the plan's “no clipped nav at 1024” acceptance (§5 P4). | **FIXED** by verifier — minimal, labelled repair: `<xl` nav rhythm tightened (`gap-0 xl:gap-0.5`, item `px-2 xl:px-2.5`, badge `ml-0 xl:ml-0.5`, `AppTopNav.tsx:89-90,109,118`). Re-measured **521/521, 0 px overflow**, Journal fully visible; ≥1280 rendering unchanged; typecheck/lint/format/Vitest/build/full Playwright re-run green; screenshots re-captured. |
| 2 | low (test infrastructure) | One full-suite run with Playwright's default parallelism reproduced a 15 px right inset in `e2e/layout.spec.ts:48` and `:130` at 1440 (both layout specs measured 15 px less than the viewport). Serial runs pass 2/2, a DOM probe at 1440 shows `main.scrollHeight = main.clientHeight = 900` and `scrollbarWidth = 0` (no scrollbar), and the canonical `--workers=1` gate run passes 72/72. The repaired classes only apply below 1280, so they cannot explain a 1440 measurement. | OPEN — recommend the shell owner/t14 add a settle wait or run the gate with `--workers=1` (already the `scripts/gate.sh` behaviour). |
| 3 | low (observation) | At 1024 the scoped Appointments table scrolls horizontally: the last “Manage” column is scrolled out of the card at rest (the table is an internal scroll container and the document itself does not overflow; the e2e overflow guard allows table scroll). At 900 the full row fits. | OPEN — acceptable by design, flagged for the owner's judgement. |
| 4 | low (observation) | At 900 with **no pets**, the rail shows the empty-state add button in the list area *and* the pinned add button at the bottom (two plus affordances). Populated rail shows only the pinned one. | OPEN — cosmetic; intentional empty-state CTA or duplication, owner's call. |

Nothing else in the delivered tree was changed by this task beyond the repair in row 1 and the evidence
files listed above.

## 10 · Notes

- Screenshots and this report live in the repository under `docs/build/`; the whole PetLog delivery is
  still uncommitted at `57bd461` (no task in this cycle has committed), so “committed alongside the
  code” can only be completed by the captain's delivery commit. The files are in the tracked
  `docs/build/shots/` directory and every one is linked above.
- The visual harness (`e2e/t5-verify.spec.ts`) is archived at
  [`evidence/t5-verify.spec.ts`](./evidence/t5-verify.spec.ts) for provenance; it was removed from the
  `e2e/` tree after the run so the delivered suite stays as the other tasks left it.
- Old gate screenshots (`edge-*`, `local-*`, `m*`, `polish-*`) that `e2e/shots.spec.ts` regenerates on
  every full-suite run were restored to their committed versions after the gate, so the only new
  screenshots are the `petlog-*` set.
