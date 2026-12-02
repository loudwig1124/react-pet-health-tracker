# GATE t10 — PetLog shell, re-verification round 2 (after the t6 repair)

| | |
| --- | --- |
| Task | t10 — Re-verify the repaired shell (verifier) |
| Verdict | **PASS** — all four t6 findings and the owner's three revisions verified on fresh bytes; one stale copy string repaired; remaining findings are documentation-only (§9) |
| Date | 2026-12-02, Asia/Manila |
| Revision | `ca4fe00` (plan) + the PetLog delivery **uncommitted** in the working tree, as in every other task of this cycle |
| Gate logs | [`evidence/verify-t10-gates-final.log`](./evidence/verify-t10-gates-final.log) · [`evidence/verify-t10-playwright.log`](./evidence/verify-t10-playwright.log) · [`evidence/verify-t10-visual-run.log`](./evidence/verify-t10-visual-run.log) |
| Visual harness | archived at [`evidence/t10-verify.spec.ts`](./evidence/t10-verify.spec.ts) (8 tests; run once, then removed from `e2e/` so the delivered suite is unchanged) |
| Evidence JSON | [`verify-t10-icons.json`](./evidence/verify-t10-icons.json), [`verify-t10-icon-sheet.json`](./evidence/verify-t10-icon-sheet.json), [`verify-t10-contrast-light.json`](./evidence/verify-t10-contrast-light.json), [`verify-t10-contrast-dark.json`](./evidence/verify-t10-contrast-dark.json), [`verify-t10-new-pet.json`](./evidence/verify-t10-new-pet.json), [`verify-t10-placement-short.json`](./evidence/verify-t10-placement-short.json), [`verify-t10-placement-long.json`](./evidence/verify-t10-placement-long.json), [`verify-t10-fallback-reduced-motion.json`](./evidence/verify-t10-fallback-reduced-motion.json), [`verify-t10-fallback-no-view-transition.json`](./evidence/verify-t10-fallback-no-view-transition.json) |

## 1 · Gate table (fresh bytes, fresh build, fresh preview)

Every step ran **after** the §9 repair and after `pnpm build`; the full Playwright suite ran on an
isolated port with a Playwright-managed `vite preview` of that build (no stale server).

| Step | Command | Result | Numbers |
| --- | --- | --- | --- |
| Typecheck | `pnpm typecheck` | **PASS** (exit 0) | `tsc -b`, 0 errors |
| Lint | `pnpm lint` | **PASS** (exit 0) | `oxlint`: 0 warnings, 0 errors · 261 files · 117 rules (262 on the final tree once the archived harness sits in `docs/build/evidence/`; still 0/0) |
| Format | `pnpm format:check` | **PASS** (exit 0) | `oxfmt`: 248 files, all formatted |
| Unit/integration | `pnpm test` | **PASS** (exit 0) | **60 files / 464 tests** |
| Build + size gate | `pnpm build` | **PASS** (exit 0) | see §2 |
| Playwright (all specs) | `GATE=t10 PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=4391 pnpm exec playwright test --workers=1` | **PASS** (exit 0) | **74/74**, 0 failed, 0 skipped, 0 console/page errors (shared auto console guard) |
| Visual/theme harness | `e2e/t10-verify.spec.ts` (archived) | **PASS** | **8/8** hand-driven tests (§3–§8) |

Perf in the same suite: first load **LCP 228 ms**, **255** DOM nodes, no long task > 50 ms; route swaps
Appointments 11.5 ms · Vaccinations 5.2 ms · Health Records 4.9 ms · Journal 6.9 ms.

## 2 · Size gate (gzip, `dist/`)

| Budget | Limit | Measured | Result |
| --- | --- | --- | --- |
| First load (shell + `/`) | 200.0 kB | **184.1 kB** | PASS |
| Initial CSS | 35.0 kB | **16.50 kB** (check-size prints 16.1) | PASS |
| Largest lazy chunk | 90.0 kB | **24.3 kB** (`write-helpers`) | PASS |
| Eager-shell content | no table/calendar/palette/chart/motion code in the first chunk | none present | PASS |
| All JS chunks | — | 339.3 kB gzip across 82 files | — |

## 3 · The four t6 findings, re-tested

### T6-01 — there is no second pet scope

- **Grep (filters):** `grep -rn "filter-pet" src --include=*.tsx | grep -v __tests__` → **no matches**;
  the only `*-filter-pet` test ids live in unit/e2e tests that assert their absence. The household
  pages' query parsers (`src/lib/schedule/query.ts`, `src/lib/records-table.ts`, `src/lib/pets-table.ts`,
  `src/routes/journal/journal-filters.ts`) have **no pet field** — `records-table.ts:22` and
  `pets-table.ts:136` are display/label uses, not filters.
- **Click-through of every household section** (rendered build): `/appointments`, `/vaccinations`,
  `/records`, `/journal`, `/pets` — no `[data-testid$="-filter-pet"]`, and no `<select>`/
  `role="combobox"` whose accessible name is “Pet”. The only “Pet” selects are **create-form fields**
  (journal inline editor, booking/vaccination dialogs), which are not filters; `/pets` keeps Search +
  Species + Due-status, and the sidebar keeps its own “Filter pets” list box (a list convenience, not a
  scope filter).
- **A legacy `?pet=` is ignored:** `/appointments?pet=demo-pet-bella` renders the household list
  (“6 visits”), no pet filter and the Vaccinations/Appointments nav unchanged.
- **Home rows speak paths:** an attention row lands on `/pets/<id>/vaccinations?status=overdue|due_soon`
  with the pet's name as the heading, the “Vaccinations” overline, `pet-section-vaccinations`, no pet
  filter and `vaccinations-filter-status` matching the URL; a next-visit row lands on
  `/pets/<id>/appointments?status=upcoming&day=YYYY-MM-DD` with `pet-section-appointments`.
- Unit/e2e negative tests are in `src/lib/schedule/query.test.ts:23`, `src/routes/*/__tests__/*` and
  `e2e/schedule.spec.ts:337` (“the household list ignores a legacy ?pet= and offers no pet filter”).

### T6-02 — the toggle is the tri-state again

Mouse-driven cycle on the rendered build (`e2e/t10-verify` §dark):

| Step | Accessible name | `aria-pressed` | Preference / resolved |
| --- | --- | --- | --- |
| Initial | “Switch to light theme” | absent | system / light |
| Click 1 | “Switch to dark theme” | absent | light / light |
| Click 2 | “Switch to system theme” | absent | dark / **dark** |
| Click 3 | “Switch to light theme” | absent | system / light |

The name is derived from the preference (`themeToggleLabel(preference)`) and cycles through all three
states; the `title` additionally states the current mode (`Theme: system (light). …`), the icon follows
the resolved theme, and the target measures 36 px. The reveal was captured: `startViewTransition`
called once per click, `--theme-toggle-x/y/r/duration` written from the button (400 ms), a
`theme-circle` animation animating `clipPath` running on the transition frame, and the mid-reveal still
shows the dark frame growing as a circle over the old light frame
([`petlog-toggle-reveal-mid-1440.png`](./shots/petlog-toggle-reveal-mid-1440.png)). A marker set before
the click survives the reveal (no reload); `pet-health.theme.v1='dark'` survives a reload.

### T6-03 — `/pets?new=1` selects the new pet

- `/pets?new=1` → fill the form → submit → **`/pets/d875adbb-eb4a-4a35-8b85-51beb8083cc2`**, heading
  “FromQuery”, `pet-detail` visible.
- Sidebar “Add pet” → fill → submit → **`/pets/bea1e3cc-5584-4d3f-8cb7-53fd3c358005`**, heading
  “FromSidebar”.
- Evidence: [`verify-t10-new-pet.json`](./evidence/verify-t10-new-pet.json).

### T6-04 — Profile demo copy

- The sample toast is correct: “Six sample pets join the household; your own rows are untouched.”
  (`src/routes/profile/ProfilePage.tsx:102`, asserted by `profile-page.test.tsx:125`).
- **Found and fixed:** the Data card still said “The demo household (**two pets**, visits, notes,
  entries)…” while the seeded household has six pets

  (`src/routes/profile/ProfilePage.tsx:320`). Minimal labelled repair: “two pets” → “six pets”. Re-tested:
  `/profile` now contains “six pets” and no “two pets” (harness assertion), and the suite/e2e pass.
- No “Bella and Miso” in app copy (`grep` finds it only in the historical `docs/build/ACCEPTANCE.md`).

## 4 · The owner's three revisions

### Wordmark beside the mark (expanded) / mark only (rail)

- Expanded (1440): `sidebar-brand` contains `petlog-mark` **and** a visible `petlog-wordmark`; the top
  nav contains **neither** (no duplicate wordmark) — [`petlog-light-home-1440.png`](./shots/petlog-light-home-1440.png).
- Collapsed (1024, user collapse) and forced rail (900): `petlog-wordmark` count **0**, `petlog-mark`
  visible — [`petlog-light-rail-1024.png`](./shots/petlog-light-rail-1024.png),
  [`petlog-light-rail-900.png`](./shots/petlog-light-rail-900.png), same in dark
  ([`petlog-dark-rail-1024.png`](./shots/petlog-dark-rail-1024.png),
  [`petlog-dark-rail-900.png`](./shots/petlog-dark-rail-900.png)). Element still:
  [`petlog-light-brand-rail.png`](./shots/petlog-light-brand-rail.png).
- The brand link keeps `aria-label="PetLog — Home"`; the wordmark is one `role="img"` name.

### “Add pet” directly under the last pet row — short, long, empty

Measured from the rendered DOM ([`verify-t10-placement-short.json`](./evidence/verify-t10-placement-short.json),
[`verify-t10-placement-long.json`](./evidence/verify-t10-placement-long.json)):

| State | Rows | Add pet inside scroll list | Add below last row | Visible |
| --- | --- | --- | --- | --- |
| Short demo household | 6 | yes | yes (top 424 vs last row bottom 416) | yes |
| Long household, scrolled to top | 18 | yes (scroll 996 vs 756, overflow 240 px) | yes (top 1088 vs 1080) | **no — below the fold** |
| Long household, scrolled to bottom | 18 | yes | yes (top 848 vs 840) | **yes** |
| Empty household | 0 | yes | n/a (“No pets yet.” above it) | yes |

Screenshots: [`petlog-light-long-list-top-1440.png`](./shots/petlog-light-long-list-top-1440.png) (add not
pinned; list scrolls), [`petlog-light-long-list-bottom-1440.png`](./shots/petlog-light-long-list-bottom-1440.png)
(add under “Pet 18”), [`petlog-light-sidebar-empty-1440.png`](./shots/petlog-light-sidebar-empty-1440.png)
(empty state + add). Clicking the add action from both the scrolled long list and the empty state opens
the pet form (then cancelled).

### The shipped icon traces back to `docs/brand/petlog-mark-source.jpg`

[`verify-t10-icons.json`](./evidence/verify-t10-icons.json):

| Export | Size | Corner alpha | vs Lanczos(`petlog-mark-source-transparent.png`) | vs the JPEG |
| --- | --- | --- | --- | --- |
| `public/favicon-32.png` | 32×32 RGBA | 0,0,0,0 | MAE **0.0**, max channel diff **0** | master RGB identical on all opaque pixels |
| `public/apple-touch-icon.png` | 180×180 RGBA | 0,0,0,0 | MAE **0.0**, max **0** | same |
| `public/icon-192.png` | 192×192 RGBA | 0,0,0,0 | MAE **0.0**, max **0** | same |
| `public/icon-512.png` | 512×512 RGBA | 0,0,0,0 | MAE **0.0**, max **0** | same |

The transparent 1024 master is itself pixel-identical to the owner's JPEG on every opaque pixel (mean
abs RGB diff **0.0**; the only difference is the 293/1024 rounded-corner mask). So every export is a
Lanczos resize of the masked owner artwork — no reinterpreted geometry.

The legibility sheet [`petlog-icon-sizes.png`](./shots/petlog-icon-sizes.png) renders the shipped PNGs
at **16 / 32 / 180 px** on **light chrome (#faf8f5)**, **dark chrome (#14171a)** and greyscale; the
harness asserts each rendered size and that every image decoded at its natural size. In the app the
mark is the 192 px export as a same-origin CSS background (`bg-image … icon-192.png`), no `<img>`.

## 5 · Scope still works after the query filter removal

| Step | Observed |
| --- | --- |
| Home attention row | `/pets/<id>/vaccinations?status=<status>`, heading = that pet, overline “Vaccinations”, scoped section, no pet filter — [`petlog-light-scoped-vaccinations-1440.png`](./shots/petlog-light-scoped-vaccinations-1440.png) |
| Home next-visit row | `/pets/<id>/appointments?status=upcoming&day=…`, heading = that pet, overline “Appointments” |
| Home / brand (logo) | `/`, Home `aria-current`, no sidebar pet active |
| Reload a scoped URL | `/pets/demo-pet-bella/appointments` stays scoped (“Bella” + “Appointments”) |
| Pasted deep link | `/pets/demo-pet-miso/journal` opens Miso + Journal in a cold document |
| Every real route | `/`, `/appointments`, `/vaccinations`, `/records`, `/journal`, `/pets`, `/profile`, `/pets/:id` + its four sections — all render in the shell, **no 404**, correct headings |
| Unknown route | `/settings` deliberately renders the in-shell 404 with “Page not found” — [`petlog-light-404-1440.png`](./shots/petlog-light-404-1440.png) |

## 6 · Themes, contrast, toggle fallbacks

Both themes captured at 1440 plus the 72 px rail at 1024 and 900:
[`petlog-light-home-1440.png`](./shots/petlog-light-home-1440.png),
[`petlog-dark-home-1440.png`](./shots/petlog-dark-home-1440.png),
[`petlog-light-rail-1024.png`](./shots/petlog-light-rail-1024.png),
[`petlog-light-rail-900.png`](./shots/petlog-light-rail-900.png),
[`petlog-dark-rail-1024.png`](./shots/petlog-dark-rail-1024.png),
[`petlog-dark-rail-900.png`](./shots/petlog-dark-rail-900.png). Inspected: no clipped nav, the dark
canvas/sidebar/header/cards are all dark, chips and body text read, wordmark/mark legible in both.

Contrast measured from the rendered DOM on `/vaccinations` (computed colour over composited effective
background; AA normal = 4.5):

| Surface | Light | Dark |
| --- | --- | --- |
| Body — page title | **16.41** | **15.97** |
| Body — table cell | **17.39** | **14.23** |
| Muted caption — dose count | **5.36** | **7.20** |
| Muted caption — sidebar overline | **5.36** | **7.20** |
| Status chip — Overdue | **5.67** | **5.84** |
| Status chip — Due soon | **4.56** | **7.18** |
| Status chip — Up to date | **5.62** | **7.36** |

No sample below 4.5 ([`verify-t10-contrast-light.json`](./evidence/verify-t10-contrast-light.json),
[`verify-t10-contrast-dark.json`](./evidence/verify-t10-contrast-dark.json)).

Fallbacks exercised, not assumed:

| Fallback | Observed |
| --- | --- |
| `prefers-reduced-motion: reduce` | two clicks reach dark with **0** `startViewTransition` calls, no `--theme-toggle-*` geometry, no `theme-circle` animation; body/sidebar/header `rgb(20, 23, 26)`; no console error — [`petlog-dark-toggle-reduced-motion-1440.png`](./shots/petlog-dark-toggle-reduced-motion-1440.png) |
| `document.startViewTransition` stubbed to `undefined` | `typeof … === 'undefined'`, two clicks reach dark with no geometry and no `theme-circle`; body/top-nav `rgb(20, 23, 26)`; no console error — [`petlog-dark-toggle-no-view-transition-1440.png`](./shots/petlog-dark-toggle-no-view-transition-1440.png) |

## 7 · Copy

- 404: “That address is not part of PetLog. Use the top nav or head back to Home.” — no “dashboard”.
- Profile Data card: “The demo household (six pets, visits, notes, entries) …”, toast “Six sample pets
  join the household; your own rows are untouched.” — no “two pets”, no “Bella and Miso”.
- Sidebar status lines / rail names: “Bella — 1 overdue”, “Juniper — Up to date”, etc.

## 8 · Screenshots (all new/refreshed in `docs/build/shots/`, round 2)

| File | Shows |
| --- | --- |
| [`petlog-light-home-1440.png`](./shots/petlog-light-home-1440.png) | expanded sidebar: mark + wordmark, 6 pets with status lines, Add pet under the last row; five-section nav with Home active |
| [`petlog-dark-home-1440.png`](./shots/petlog-dark-home-1440.png) | the same shell in the dark palette (toggle left it after a reload) |
| [`petlog-light-rail-1024.png`](./shots/petlog-light-rail-1024.png) / [`-900`](./shots/petlog-light-rail-900.png) | 72 px rail: mark only, All-pets tile, pet tiles (18-pet list at 1024; 18 at 900) |
| [`petlog-dark-rail-1024.png`](./shots/petlog-dark-rail-1024.png) / [`-900`](./shots/petlog-dark-rail-900.png) | dark rail with mark only, All-pets tile, add pet under the last row (dark 6-pet demo) |
| [`petlog-light-long-list-top-1440.png`](./shots/petlog-light-long-list-top-1440.png) | 18-pet list + filter; Add pet is below the fold, not pinned |
| [`petlog-light-long-list-bottom-1440.png`](./shots/petlog-light-long-list-bottom-1440.png) | scrolled to the end: Add pet directly under “Pet 18” |
| [`petlog-light-sidebar-empty-1440.png`](./shots/petlog-light-sidebar-empty-1440.png) | empty household: “No pets yet.” then Add pet (reachable) |
| [`petlog-light-brand-rail.png`](./shots/petlog-light-brand-rail.png) | rail brand element: mark only |
| [`petlog-icon-sizes.png`](./shots/petlog-icon-sizes.png) | shipped icon at 16/32/180 px on light, dark and greyscale chrome |
| [`petlog-light-404-1440.png`](./shots/petlog-light-404-1440.png) | in-shell 404 copy |
| [`petlog-light-scoped-vaccinations-1440.png`](./shots/petlog-light-scoped-vaccinations-1440.png) | Home attention row landing on that pet's scoped Vaccinations |
| [`petlog-toggle-reveal-mid-1440.png`](./shots/petlog-toggle-reveal-mid-1440.png) | clip-path reveal mid-flight |
| [`petlog-dark-toggle-reduced-motion-1440.png`](./shots/petlog-dark-toggle-reduced-motion-1440.png) / [`-no-view-transition`](./shots/petlog-dark-toggle-no-view-transition-1440.png) | fallbacks, complete dark viewport |

The suite's own gate shots (`GATE=t10`) are the 16 `t10-{1440,1024}-{dashboard,pets,appointments,journal}.png`
files.

## 9 · Defects

| # | Severity | Finding | Status |
| --- | --- | --- | --- |
| 1 | medium | **T6-04 residual:** `ProfilePage` Data card still described the demo household as “two pets” while the seed has six (`src/routes/profile/ProfilePage.tsx:320`) — stale user-visible copy. | **FIXED** by verifier (minimal, labelled): “two pets” → “six pets”; re-tested and re-gated. |
| 2 | low | Stale comments still say the household route keeps a `?pet=` filter, although the query scope is gone: `src/routes/appointments/AppointmentsPage.tsx:71`, `src/routes/vaccinations/VaccinationsPage.tsx:62`, `src/routes/records/page.tsx:10`, `src/routes/pets/page.tsx:4`, `src/routes/pets.$petId/ScopedPetGuard.tsx:11`, `src/routes/journal/journal-filters.ts:7`. No behaviour depends on them; they mislead the next reader. | OPEN (documentation only, left to the owner to avoid touching six files for comments). |
| 3 | low | `README.md:22` still lists `public/favicon.svg`, which the round-2 artwork replaced with PNG exports (the file does not exist; `index.html` references only `favicon-32.png`, `apple-touch-icon.png`, the manifest). | OPEN (documentation). |
| 4 | low (historical) | `docs/build/ACCEPTANCE.md` is the release-one acceptance document and still uses the old shell/demo text (“Bella and Miso”, `favicon.svg`). It is a historical gate doc, not current copy. | OPEN / informational. |

No functional defect was found in the shell, scope, toggle, create flows, icons or contrast.

## 10 · Notes

- The repair in §9 changed one source line; everything green above was produced **after** it (the
  Playwright suite and the visual harness both ran on that build). Nothing else in the tree was edited
  by this task apart from the evidence in `docs/build/`.
- The whole cycle is still **uncommitted** (HEAD `ca4fe00` contains only the plan). The screenshots and
  this report live in the repository under the tracked `docs/build/` directory, but “committed with the
  repair” can only be completed by the delivery commit — every task's work, including the repair, is
  currently working-tree only. Nothing was staged or committed by the verifier so the captain's commit
  keeps the whole delivery together.
- The visual harness (`e2e/t10-verify.spec.ts`) is archived at
  [`evidence/t10-verify.spec.ts`](./evidence/t10-verify.spec.ts); it was removed from `e2e/` after the
  run so the delivered suite stays as the repair left it. `e2e/shots.spec.ts` regenerated only the
  `t10-*` gate shots; the committed `local-*`/`edge-*` historical shots were restored.
