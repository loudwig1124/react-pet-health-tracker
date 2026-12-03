# E2E and gate harness

Chromium-only Playwright suite for the shipped **PetLog** shell (nav 02). It runs against `vite preview`
of the production build, so every spec proves the shipped bundle — not the dev server. Final delivery
gate: **92/92 tests**, 0 console/page errors; the suite is the browser half of
[`ACCEPTANCE` v2](../docs/build/ACCEPTANCE.md) (the shell contract is
[`08`](../docs/plan/08-shell-implementation.md), the milestone contract
[`06`](../docs/plan/06-build-plan.md)).

## Commands

```bash
# everything, including a fresh build + size gate
pnpm test:e2e

# just the suite against the current dist/ (build first if src changed)
GATE=t31 pnpm e2e

# one gate, with the 06 command sequence and a saved log
GATE=t31 E2E_SPECS="e2e/shell.spec.ts e2e/layout.spec.ts e2e/typography.spec.ts" bash scripts/gate.sh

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

| File                          | What it proves                                                                                                                                                                                                                                                                       |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `support/app.ts`              | navigation/readiness, `openApp`, `expectTitle`, no-sideways-overflow, local dates, raw IndexedDB fixture writes/reads, transform/opacity motion probe                                                                                                                                |
| `support/fixtures.ts`         | auto **console-error guard**: any `console.error` or `pageerror` fails the test and attaches the text                                                                                                                                                                                |
| `support/household.ts`        | seeded household + pets/vaccinations/appointments fixtures (the demo is not used for gate assertions)                                                                                                                                                                                |
| `support/actions.ts`          | shared dialog/row actions used by more than one spec                                                                                                                                                                                                                                 |
| `shell.spec.ts`               | nav 02 band (sr-only `page-title`, scope line/breadcrumb), the scope-relative first slot (`Home`/`Overview`), pets sidebar, path-scoped sections + reload, leading sidebar toggle, theme toggle, skip link, in-shell 404, mouse navigation                                           |
| `layout.spec.ts`              | nav 02 geometry: leading toggle at the 24 px gutter + 1×24 rule, sr-only h1, scope line full ≥1280 / breadcrumb degraded at 1024, nav-start stability, exactly one current link, the five-link 1024 fit with both badges (NAV-01), forced rail; the one retained supersession marker |
| `resize.spec.ts`              | live resize 1440 → 1024 → 900 on Home / tables / journal / pet detail; 280/248/72 sidebar, editor → Sheet, no overflow                                                                                                                                                               |
| `dashboard.spec.ts`           | KPI strip (40 px/700/tabular numbers, overline labels) vs R1/R4, the 7-bucket solid due forecast (positive bars solid; zero month dashed) + heavy-month annotation, logging rhythm, attention rail, band/sidebar attention badges, header Search palette + create commands           |
| `typography.spec.ts`          | **MERGE-01 rendered regression:** the seven repaired surfaces keep their designed sizes in both themes (sidebar status 12 / name 14.5, Add pet 13, empty state 12, records date/treatment 13, journal chip 13, attention detail 12) with colours preserved                           |
| `pets.spec.ts`                | pet create → edit → delete, R9 validation, **About card Species/Breed** (breed null → “Not recorded”), records correction (R5 amended), sort/filter survive reload                                                                                                                   |
| `schedule.spec.ts`            | vaccination newest-dose clears overdue, booking + complete/cancel/no-show/reschedule, **one Manage action per row** and its dose dialog, URL state (path scope; legacy pet-query redirects), calendar lazy chunk                                                                     |
| `journal.spec.ts`             | journal create/edit/delete, 3 s Undo, day grouping, filters survive reload, inline editor/Sheet                                                                                                                                                                                      |
| `records.spec.ts`             | a clinical note is recorded, corrected in place (same id/createdAt), and deleted after a confirm — R5 amended                                                                                                                                                                        |
| `preferences.spec.ts`         | owner name/address, due-soon window, kg↔lb, density, sample-data toggle, reset + first run, theme persistence                                                                                                                                                                        |
| `legacy-pet-redirect.spec.ts` | legacy pet-query links (with/without trailing slash, other filters kept) replace-redirect to `/pets/:id/<section>`; unknown ids show a notice, not a 404                                                                                                                             |
| `no-shortcuts.spec.ts`        | the former global shortcuts are inert (no palette/navigation/shortcut sheet/rail change, no console error)                                                                                                                                                                           |
| `no-network.spec.ts`          | local-only runtime audit: no external requests, webfonts, media, service worker, cookies or foreign storage                                                                                                                                                                          |
| `reduced-motion.spec.ts`      | `prefers-reduced-motion: reduce`: no transform/opacity motion > 80 ms, motion-only information parity                                                                                                                                                                                |
| `perf.spec.ts`                | LCP ≤ 1.5 s, DOM ≤ 1,200, route swap ≤ 100 ms, no long task > 50 ms                                                                                                                                                                                                                  |
| `shots.spec.ts`               | real app at 1440 / 1024 / 72 px rail into `docs/build/shots/`, prefixed by `GATE`                                                                                                                                                                                                    |
| `two-tab.spec.ts`             | a journal write in one tab appears in a mounted list in the other tab without a refresh                                                                                                                                                                                              |

## Guards

- **MERGE-01 source guard:** `src/lib/__tests__/class-merge-guard.test.ts` scans every `src/**/*.tsx`
  `cn()` call and fails with file:line if a custom `text-*` size token shares the call with a colour token
  (the t30 RED→GREEN probe is in `docs/build/evidence/t31-guard-probe-*.log`). The rendered half is
  `e2e/typography.spec.ts`.

## Stable test ids

Prefer accessible roles/names first; these `data-testid` hooks are the container/row anchors the specs
rely on. They are the shipped ids — do not rename one without updating the suite in the same change.

- **Band (nav 02):** `app-header`, `band-row`, `band-rule`, `band-actions`, `page-title` (the single
  **sr-only `h1`**; first in DOM, old route strings), `page-section` (the household scope line, or the
  `Household › Bella` breadcrumb with `data-breadcrumb="true"`), `pet-name`, `topnav`,
  `topnav-home` (the **first slot**: `Home` at household level, `Overview` inside a pet),
  `topnav-<section>`, `nav-badge-<kind>` (`appointments`/`vaccinations`), `sidebar-toggle` (leading
  edge; absent <1024), `header-search`, `header-theme-toggle`, `header-profile`, `skip-link`.
- **Sidebar:** `app-sidebar` (and `id="pets-sidebar"` for `aria-controls`), `sidebar-brand`,
  `sidebar-all-pets`, `sidebar-pet-<id>` (status line, `aria-current` when selected),
  `sidebar-add-pet`, `sidebar-pet-filter` (>8 pets), `sidebar-pets`, `sidebar-pets-loading`,
  `sidebar-pets-empty`.
- **Home:** `dashboard-counters`, `counter-pets`, `counter-overdue`, `counter-due-soon`,
  `counter-visits` (each with `-label` / `-value`), `quick-log-placeholder`, `due-forecast`,
  `forecast-bar-<key>` (7 buckets: `overdue` + current month + five; positive bars solid, the zero bucket dashed), `logging-rhythm`, `logging-total`,
  `attention-rail`, `attention-row-<id>`, `next-visit`, `recent-journal`, plus the empty/onboarding
  panels (`dashboard-onboarding`, `due-forecast-empty`, `logging-rhythm-empty`).
- **Pet / tables:** `pet-about`, `about-row-species`, `about-row-breed`; `vaccination-manage-<id>`
  (one Manage per row).
- **Shell:** `app-shell`, `app-scroll` (the only scroll container), `app-content`, `page-toolbar` /
  `page-meta` / `page-actions`, `command-palette`, `toast-<id>`.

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
