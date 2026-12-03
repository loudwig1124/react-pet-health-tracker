# E2E and gate harness

Chromium-only Playwright suite for the shipped **PetLog** shell (nav 02). It runs against `vite preview`
of the production build, so every spec proves the shipped bundle — not the dev server. **26 spec files,
155/155 tests, 0 console/page errors** at the current full gate (build 02:21:38, `--workers=1`, serial);
the suite is the browser half of [`ACCEPTANCE` v2](../docs/build/ACCEPTANCE.md) (the shell contract is
[`08`](../docs/plan/08-shell-implementation.md), the section-head contract
[`09`](../docs/plan/09-section-page-head.md), the Home composition
[`11`](../docs/plan/11-home-composition.md), the mobile layout
[`13`](../docs/plan/13-mobile-layout.md), the milestone contract
[`06`](../docs/plan/06-build-plan.md)). The five mobile specs are part of that count (one owner per
file); plan 13's P3 decisions on record are in §P3 of [`13`](../docs/plan/13-mobile-layout.md).

## Commands

```bash
# everything, including a fresh build + size gate
pnpm test:e2e

# just the suite against the current dist/ (build first if src changed)
GATE=t21 pnpm e2e

# one gate, with the 06 command sequence and a saved log
GATE=t21 E2E_SPECS="e2e/shell.spec.ts e2e/layout.spec.ts e2e/typography.spec.ts" bash scripts/gate.sh

# one file / test (the canonical gate runs one worker)
PLAYWRIGHT_BROWSERS_PATH=0 pnpm exec playwright test e2e/shell.spec.ts --workers=1
```

`GATE` names the screenshot prefix (`t24-1440-dashboard.png`, `t21-…`); without it the shots spec writes
`local-*` files so an ad-hoc run cannot overwrite gate evidence. `scripts/gate.sh` writes the full command
log to `docs/build/evidence/gate-<n>.log`; the reports in `docs/build/GATE-*.md` and the `t*` evidence
files quote it. The gate script also starts its **own preview server on `PW_PORT` (default 4273)** and
sets `PW_EXTERNAL_SERVER=1`: a concurrent `pnpm e2e` or a stale `vite preview` on 4173 must not kill the
gate mid-run, and a preview must never reuse an `index.html` cached before the build. Browsers live inside
the repo (`PLAYWRIGHT_BROWSERS_PATH=0`) because the sandbox cannot write the macOS cache; `pnpm test:e2e`
and `pnpm e2e` set the variable.

## Specs

| File                            | What it proves                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `support/app.ts`                | navigation/readiness, `openApp`, `expectTitle`, no-sideways-overflow, local dates, raw IndexedDB fixture writes/reads, transform/opacity motion probe                                                                                                                                                                                                                                                                         |
| `support/fixtures.ts`           | auto **console-error guard**: any `console.error` or `pageerror` fails the test and attaches the text                                                                                                                                                                                                                                                                                                                         |
| `support/household.ts`          | seeded household + pets/vaccinations/appointments fixtures (the demo is not used for gate assertions)                                                                                                                                                                                                                                                                                                                         |
| `support/actions.ts`            | shared dialog/row actions used by more than one spec                                                                                                                                                                                                                                                                                                                                                                          |
| `shell.spec.ts`                 | nav 02 band (scope line/breadcrumb, the route-owned `page-title` h1), the scope-relative first slot (`Home`/`Overview`), pets sidebar, path-scoped sections + reload, leading sidebar toggle, theme toggle, skip link, in-shell 404, mouse navigation                                                                                                                                                                         |
| `layout.spec.ts`                | nav 02 geometry: leading toggle at the 24 px gutter + 1×24 rule, the Home h1 sr-only, scope line full ≥1280 / breadcrumb degraded at 1024, nav-start stability, exactly one current link, the five-link 1024 fit with both badges (NAV-01), forced rail; the one retained supersession marker                                                                                                                                 |
| `page-head.spec.ts`             | plan 09 V1 page head on the four sections: visible `h1` + one 13/18 meta line left, primary action right and centred, the count in the meta; exactly one `h1` per route and none in the band; the 1024 typography; `/pets` + `/profile` keep the meta-only toolbar; the frozen band's last-link right edge (pinned 1058.6875 after the lazy badges land); the 12 section frames + `t5-page-head-measure.json`                 |
| `resize.spec.ts`                | live resize 1440 → 1024 → 900 on Home / tables / journal / pet detail; 280/248/72 sidebar, editor → Sheet, no overflow                                                                                                                                                                                                                                                                                                        |
| `dashboard.spec.ts`             | KPI strip (40 px/700/tabular numbers, overline labels) vs R1/R4; the plan 11/12 Home composition — Next appointments (4 of 6 rows, trimmed columns, count chip) + Calendar (280 px pair, marked visit days, one caption line, day deep link and Back) then attention + journal, the 1024 decision cards; no chart/forecast/Next visit; attention rail, band/sidebar attention badges, header Search palette + create commands |
| `typography.spec.ts`            | **MERGE-01 rendered regression:** the seven repaired surfaces keep their designed sizes in both themes (sidebar status 12 / name 14.5, Add pet 13, empty state 12, records date/treatment 13, journal chip 13, attention detail 12) with colours preserved                                                                                                                                                                    |
| `nav-badge.spec.ts`             | plan 10 scope-adaptive band badges: household counts every scheduled upcoming visit, a pet route counts only that pet (both badges and their copy), always matching the list below; zero hides the badge; a booking/cancellation, a dose correction and the minute tick update it without a reload                                                                                                                            |
| `theme-toggle.spec.ts`          | one click always changes the appearance — dark→light on a dark OS, light→dark, and system on a light/dark OS — with the accessible name stating the next action; before/after frames                                                                                                                                                                                                                                          |
| `pets.spec.ts`                  | pet create → edit → delete, R9 validation, **About card Species/Breed** (breed null → “Not recorded”), records correction (R5 amended), sort/filter survive reload                                                                                                                                                                                                                                                            |
| `schedule.spec.ts`              | vaccination newest-dose clears overdue, booking + complete/cancel/no-show/reschedule, **one Manage action per row** and its dose dialog, URL state (path scope; legacy pet-query redirects), calendar lazy chunk                                                                                                                                                                                                              |
| `appointments-calendar.spec.ts` | t15 calendar view: no segment heading above the table, the table card starts on the calendar card's top edge (1440/1280; the 16 px stacked gap at 1024), the selected day lives in the toolbar chip + footer, clearing restores alignment, and the table keeps its accessible name                                                                                                                                            |
| `journal.spec.ts`               | journal create/edit/delete, 3 s Undo, day grouping, filters survive reload, inline editor/Sheet                                                                                                                                                                                                                                                                                                                               |
| `records.spec.ts`               | a clinical note is recorded, corrected in place (same id/createdAt), and deleted after a confirm — R5 amended                                                                                                                                                                                                                                                                                                                 |
| `preferences.spec.ts`           | owner name/address, due-soon window, kg↔lb, density, sample-data toggle, reset + first run, theme persistence                                                                                                                                                                                                                                                                                                                 |
| `legacy-pet-redirect.spec.ts`   | legacy pet-query links (with/without trailing slash, other filters kept) replace-redirect to `/pets/:id/<section>`; unknown ids show a notice, not a 404                                                                                                                                                                                                                                                                      |
| `mobile.spec.ts`                | plan 13 P0 mobile frame below 768: top bar + five-item bottom tab bar (52 + 56 px), the exact 767/768 switch, Household ⇄ pet scope switcher, tab navigation + `aria-current`, scoped badges, 44 px targets, safe-area insets, screenshots — and the shared calendar's real-pointer month arrows (t29/t30)                                                                                                                    |
| `mobile-home.spec.ts`           | plan 13 P1 stacked Home: 2×2 strip, the Next appointments → Calendar → attention → journal order, cards on the 16 px gutter at 390/360, the compact calendar's marked days + day deep link + real-pointer month arrows (t29), 44 px day targets (t31 F3), Quick log usable at phone width, compact page head, and the unchanged desktop Home at 1024/1440                                                                     |
| `mobile-cards.spec.ts`          | plan 13 P2 phone lists: Vaccinations / Appointments / Health records render cards (count parity with the desktop rows), a card tap opens the bottom sheet, one flow per entity (edit dose, book visit, add record), the sheet's full-width bottom-anchored geometry with a sticky footer and internal scroll, no table at phone width, desktop unchanged                                                                      |
| `mobile-pets.spec.ts`           | plan 13 Pets card list (t31 F1): one card per pet with avatar · name · species · status, Edit/Delete 44×44 inside the viewport at 390/360, the card opens the pet, Edit/Delete open the same dialogs as the desktop row, the table is back at 768/1024/1440 — plus the Add/Edit pet dialog rendered as the P2 bottom sheet at 390 and 360 (t33 B-01)                                                                          |
| `mobile-touch.spec.ts`          | the plan 13 44×44 audit: 12 routes × 390/360 × light/dark, zero interactive controls below 44×44 in the content pane and zero page/pane overflow (plan 13 §P3 D4 names the one switch exception), and both calendar surfaces' 44×44 day/arrow targets with no grid overflow (t31 F2/F3)                                                                                                                                       |
| `no-shortcuts.spec.ts`          | the former global shortcuts are inert (no palette/navigation/shortcut sheet/rail change, no console error)                                                                                                                                                                                                                                                                                                                    |
| `no-network.spec.ts`            | local-only runtime audit: no external requests, webfonts, media, service worker, cookies or foreign storage                                                                                                                                                                                                                                                                                                                   |
| `reduced-motion.spec.ts`        | `prefers-reduced-motion: reduce`: no transform/opacity motion > 80 ms, motion-only information parity                                                                                                                                                                                                                                                                                                                         |
| `perf.spec.ts`                  | LCP ≤ 1.5 s, DOM ≤ 1,200, route swap ≤ 100 ms, no long task > 50 ms                                                                                                                                                                                                                                                                                                                                                           |
| `shots.spec.ts`                 | real app at 1440 / 1024 / 72 px rail into `docs/build/shots/`, prefixed by `GATE`                                                                                                                                                                                                                                                                                                                                             |
| `two-tab.spec.ts`               | a journal write in one tab appears in a mounted list in the other tab without a refresh                                                                                                                                                                                                                                                                                                                                       |

Mobile (plan 13) adds five spec files, all owned one-per-file and all in the count above:
`mobile.spec.ts` (P0 frame, 15 tests), `mobile-home.spec.ts` (P1 Home stack, 7), `mobile-cards.spec.ts`
(P2 lists + sheets, 16), `mobile-pets.spec.ts` (P3 Pets cards + the Add/Edit pet sheet, 5) and
`mobile-touch.spec.ts` (the 44×44 audit + calendar targets, 2). The desktop specs below are unchanged and
run at ≥900 px — except `shell.spec.ts`, whose retired 360 px fallback test was superseded (plan 13 §P3 D5).

## Guards

- **MERGE-01 source guard:** `src/lib/__tests__/class-merge-guard.test.ts` scans every `src/**/*.tsx`
  `cn()` call and fails with file:line if a custom `text-*` size token shares the call with a colour token
  (the t30 RED→GREEN probe is in `docs/build/evidence/t31-guard-probe-*.log`). The rendered half is
  `e2e/typography.spec.ts`.
- **Frozen band + one h1:** `e2e/page-head.spec.ts` waits for the two lazy band badges before measuring,
  then pins the band's last-link right edge at **1058.6875 px** (1440). It also asserts exactly one `h1`
  per route and that the band owns none, and writes the twelve section frames + `t5-page-head-measure.json`.

## Stable test ids

Prefer accessible roles/names first; these `data-testid` hooks are the container/row anchors the specs
rely on. They are the shipped ids — do not rename one without updating the suite in the same change.

- **Band (nav 02):** `app-header`, `band-row`, `band-rule`, `band-actions`, `page-section` (the household
  scope line, or the `Household › Bella` breadcrumb with `data-breadcrumb="true"`), `pet-name`, `topnav`,
  `topnav-home` (the **first slot**: `Home` at household level, `Overview` inside a pet),
  `topnav-<section>`, `nav-badge-<kind>` (`appointments`/`vaccinations`), `sidebar-toggle` (leading
  edge; absent <1024), `header-search`, `header-theme-toggle`, `header-profile`, `skip-link`.
- **Page head / toolbar (plan 09):** `page-head` (the four section pages: visible `h1` + `page-meta` +
  `page-actions`), `page-title` (the route's one `h1`; visible on the sections, sr-only via
  `HiddenPageTitle` elsewhere), `page-toolbar` (the meta-only `/pets` + `/profile` row).
- **Sidebar:** `app-sidebar` (and `id="pets-sidebar"` for `aria-controls`), `sidebar-brand`,
  `sidebar-all-pets`, `sidebar-pet-<id>` (status line, `aria-current` when selected),
  `sidebar-add-pet`, `sidebar-pet-filter` (>8 pets), `sidebar-pets`, `sidebar-pets-loading`,
  `sidebar-pets-empty`.
- **Home:** `dashboard-page`, `dashboard-greeting-row`, `dashboard-date`, `dashboard-greeting`,
  `dashboard-counters`, `counter-pets`, `counter-overdue`, `counter-due-soon`, `counter-visits` (each
  with `-label` / `-value` / `-detail`), `quick-log-placeholder`, `dashboard-appointments-row`,
  `next-appointments` (+ `dashboard-next-appointments-count`, `next-appointments-rows`,
  `next-appointment-<id>`, `next-appointments-empty`, `next-appointments-book`), `home-calendar`
  (+ `dashboard-calendar-count`, `home-calendar-caption`, and the shared `appointments-calendar`),
  `dashboard-cards`, `attention-rail` (+ `attention-row-<id>`, `attention-empty`), `recent-journal`
  (+ `recent-journal-row-<id>`, `recent-journal-empty`), `dashboard-onboarding`,
  `dashboard-overview` / `dashboard-overview-loading`. The removed `due-forecast`, `forecast-bar-<key>`,
  `logging-rhythm`, `logging-total` and `next-visit` ids must stay absent; the specs assert their absence.
  The `DueForecastCard`, `NextVisit` and `LoggingRhythmCard` components are gone; `NextAppointmentsCard` and
  `HomeCalendarCard` are the shipped Home cards (see [`ACCEPTANCE` §9](../docs/build/ACCEPTANCE.md) and the
  root [`README`](../README.md)).
- **Mobile (plan 13 P0):** `mobile-top-bar`, `mobile-tab-bar`, `mobile-tab-<section>` (+ `-label`),
  `mobile-scope`, `mobile-scope-trigger`, `mobile-scope-menu`, `mobile-scope-household`, `mobile-scope-label`,
  `mobile-bar-actions`.
- **Pet / tables:** `pet-about`, `about-row-species`, `about-row-breed`; `vaccination-manage-<id>`
  (one Manage per row).
- **Shell:** `app-shell`, `app-scroll` (the only scroll container), `app-content`, `command-palette`,
  `toast-<id>`.

## Conventions

- **Every spec starts from a fresh browser context** (Playwright default), so IndexedDB and
  localStorage are empty; seed through the UI, or with `writeStore()` only for states the UI cannot
  deterministically reach (for example a visit scheduled in the past). Raw writes must mirror
  `src/lib/db/db.ts`.
- **No `test.skip`/`fixme` without a written reason** in the same file. Prefer a failing assertion over
  a silent skip: a red gate is a finding, a skipped gate is a lie.
- **Mouse-only proof**: no spec presses a global shortcut. Navigation, create, the palette
  (`header-search`), the leading sidebar toggle (`sidebar-toggle`) and Profile are clicks; the only
  keyboard use is inside a widget (typing, Tab/Enter in dialogs, palette arrows/Enter/Escape, table
  rows). The single exception is `no-shortcuts.spec.ts`, which deliberately presses every former
  shortcut to prove it is inert.
- **Selectors**: accessible roles and names first (`getByRole('button', { name: /add pet/i })`),
  `data-testid` for containers and rows. A renamed id in `src/**` is a suite change in the same commit,
  not a selector fallback.
- **Time**: use `localDateISO(offsetDays)` / `todayMorning()` / `minutesFromNow()` from
  `support/app.ts` — the app's rules are local-day (R4), so fixtures are local too. The demo seed is
  relative to “today”; gate assertions must not hard-code the design mock's month digits.
- **Console errors are always failures.** If a spec legitimately triggers a browser warning that is an
  error-level message, fix the app; do not filter the listener.
- **Overflow / current marker**: resize/layout tests assert `document.scrollWidth <= document.clientWidth`
  (never sideways scrolling at the 1024 px desktop floor). `aria-current="page"` is judged **per set**:
  at most one current link in the band, at most one selected pet row in the sidebar; the 2-node pet
  route (band section/Overview + selected pet) is intentional, one per set.
