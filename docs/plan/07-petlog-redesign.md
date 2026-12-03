# 07 · PetLog redesign — identity, scoped shell, seed, verification

| | |
| --- | --- |
| Status | Planning record for the PetLog cycle — planning only; no source change, no install, no build is made by this document |
| Owner | planner-auditor (t1), on the owner's approved decisions of this cycle |
| Cycle | **Phase 1** = this cycle, delivered as five milestone gates **P1 → P5**. **Phase 2** = adaptive/mobile, deferred to the next cycle (§9) |
| Audit base | `pet-health-react/` at commit `57bd461` (working tree clean for `src/`), README + `docs/plan/00`–`06` + `docs/build/*` + `e2e/*` |
| Rule | Phases are **gates, never dates**. A gate passes only when every acceptance item and every command in §6 is green. The owner tracks the gates; nothing here is a schedule. |
| Budgets (unchanged) | first load ≤ **200 kB** gzip · each lazy route ≤ **90 kB** · initial CSS ≤ **35 kB** · **0** chart code · **0** webfont bytes unless a ≤ **25 kB** woff2 subset is approved (§2, decision 5) |

**Reading order.** §1 is the migration audit (what the old shell owns today). §2 is the decision register
(owner's words + consequences). §3 is the target shell the phases build. §4 is the theme audit that feeds
P1. §5 is the phase plan with per-phase acceptance and rollback. §6 is the exact gate command reference.
§7 is the shared definition of done. §8 is the risk register. §9 is the deferred mobile outline. §10 is
the open-question list for the owner.

**Non-goals of this cycle.** No data migration (decision C). No new entity, no Dexie version bump. No
charts (decision 7). No service worker, no PWA, no mobile layout (§9). No global keyboard shortcuts —
they were removed at the owner's request and stay removed; every path stays a click path. No photos, no
CSV export, no JSON backup.

---

## 1. Migration map — everything that assumes the old shell

The old shell is six sidebar destinations, a header title with no subtitle, a five-tab strip on the pet
page and `?pet=` as the pet filter on four lists. The new shell is a pets-only sidebar plus a five-item
contextual top nav, where the **path** is the only pet scope. Each table below is one audit slice: what
exists, and what it becomes.

### 1.1 Route table and handles — `src/app/router.tsx`

Route handles are `{ title }` objects (`dashboardHandle`, `petsHandle`, `petDetailHandle`,
`appointmentsHandle`, `vaccinationsHandle`, `recordsHandle`, `journalHandle`, `profileHandle`,
`notFoundHandle`) resolved by `routeHandleFrom()` in `src/lib/shell.ts` and rendered as the header `h1`.

| Today | Becomes |
| --- | --- |
| `/` · handle `Dashboard` | **Home** — `/` stays; handle removed; the page renders its own `PageHeading` (`page-title` = “Home”). Home is always **unscoped** (decision 1). |
| `/pets` · handle `Pets` | **All pets** — `/pets` stays as the household table and pet-management page (add/edit/delete, sort/filter, F5); it is no longer a nav destination. `PageHeading` = “All pets”. |
| `/pets/:petId/:tab?` · handle `Pet` | Split into **five** sibling routes: `/pets/:petId` (**pet overview** = the old `health` tab, now the pet landing page) and `/pets/:petId/{appointments,vaccinations,records,journal}` (decision A). Handle removed; each route renders `PageHeading` with the pet name. |
| `:tab` values `health · vaccinations · records · appointments · journal` | `health` is no longer a segment: `/pets/:id/health` and `/pets/:id/overview` **redirect** (replace) to `/pets/:id`; unknown sections 404. The other four keys become real path segments. |
| `/appointments` · handle `Appointments` | Same path — household-wide, unscoped. Now shares one section component with the scoped route (§5 P2). |
| `/vaccinations` · handle `Vaccinations` | Same path — household-wide, unscoped; shared section component. |
| `/records` · handle `Health records` | Same path — household-wide, unscoped; label becomes **“Health Records”** (capital R, matching the nav); shared section component. |
| `/journal` · handle `Journal` | Same path — household-wide, unscoped; shared section component. |
| `/profile` · handle `Profile` | Same path — still the settings/owner page, but reached from the **header avatar**, not a sidebar footer row. Handle removed; `PageHeading` = “Profile”. |
| `*` · handle `Page not found` | Same 404 handler; copy updated (“PetLog”, “Back to Home”). `/settings` still falls through here intentionally. |
| `appRoutes` lazy children | Same lazy pattern, more children (five pet routes instead of one `:tab?` route) so each scoped section has its own ≤90 kB chunk. |
| `routeHandleFrom()` + `RouteHandle` + `FALLBACK_HANDLE` | **Deleted.** No shell title. `document.title` moves to `PageHeading` (`pages.title(name)`: “Bella — Vaccinations · PetLog”). |
| `src/lib/__tests__/shell.test.ts` navigation-contract cases | Rewritten: sections + href builders replace the six-destination assertion (see §3.2). |

### 1.2 Layout components — `src/components/layout/**`

| File | What it owns today | Becomes |
| --- | --- | --- |
| `AppShell.tsx` | sidebar + content column, header title from handles, first-run mode, density, toasts, palette mount, scroll reset | Keeps every cross-cutting job. Loses the handle lookup; passes `sections`/scope to the header and the pet list to the sidebar. First-run mode unchanged except the brand. |
| `AppSidebar.tsx` | six destinations in two groups (comments still mention the deleted groups), attention badges, pinned Profile footer, brand row (paw + “Pet Health Tracker”), 240/72 rail | **Pets-only messenger sidebar**: brand row = PetLog mark + wordmark + collapse toggle; “All pets” link; “Add pet” button; scrollable pet list (`PetAvatar` + name + worst-status line + overdue dot); active row = accent-soft + 3 px pill; rail = 40×40 avatar tiles with tooltips. Profile footer and both destination badges are removed. |
| `SidebarAttentionBadge.tsx` | `nav-badge-vaccinations` / `nav-badge-appointments`, tooltip split, zeros hidden (F2) | Moves into the **top nav** as the same two badges (`NavAttentionBadge.tsx`), ids preserved; the per-pet status dot in the sidebar list is derived from the same R1/R4 data. |
| `AppHeader.tsx` | sticky 64/56 header: page title (no subtitle), Search button, `header-actions` slot, Progressive Blur strip | Becomes **`AppTopNav.tsx`**: the five section links on the left (scope-aware hrefs), Search + theme toggle + profile avatar on the right. No title. `data-testid="app-header"` kept. Progressive Blur strip kept. |
| `PageSkeleton.tsx` | route skeleton with sidebar/header frame | Gains `home`, `section`, `pet-overview` variants matching the new bands (no tab strip). |
| `CommandPalette.tsx` | navigate group from `APP_DESTINATIONS` + Profile, create group, pet/record/journal/appointment results | Navigate group = **Home · Appointments · Vaccinations · Health Records · Journal · All pets · Profile**; record results → `/pets/:id/records`; journal results → `/pets/:id/journal`; appointment results → `/pets/:id/appointments`; pets → `/pets/:id`. Input label/placeholder updated (“Search pets, records, notes, visits, sections or commands”). |
| `Toaster.tsx` | toast outlet | Unchanged. |
| `src/components/app/PageAction.tsx` | portals each page's primary action into `header-actions` | **Deleted.** The primary action moves into the new `PageHeading` action slot (button ids unchanged: `pet-add`, `appointment-book`, `vaccination-add`, `record-add`, `journal-add-header`). |
| `src/app/first-run-takeover.tsx` | takeover brand + copy (“Pet Health Tracker”, welcome toast) | PetLog mark + wordmark and PetLog copy; flow unchanged. |
| `src/app/error-boundary.tsx` | storage-failure screen copy | “PetLog keeps the whole household in this browser's own storage …”. |
| `src/routes/not-found.tsx` | in-shell 404, “Back to Dashboard” | “Back to Home”; copy names PetLog, not “household notebook”. |

### 1.3 The pet-detail tab strip (replaced by the top nav)

| File | What it owns today | Becomes |
| --- | --- | --- |
| `src/components/app/PetTabs.tsx` | `role="tablist"`, five tabs, arrow/Home/End keys, `data-testid="pet-tabs"` / `pet-tab-{key}` | **Deleted.** The top nav names the sections; the sidebar selects the pet. No tablist remains anywhere. |
| `src/lib/pet-tabs.ts` | `PET_TAB_KEYS` (`health`, `vaccinations`, `records`, `appointments`, `journal`), labels, `resolvePetTab()`, `petTabPath()` | **Deleted.** Replaced by `SECTIONS` + `petSectionPath()` / `petHref()` in `src/lib/shell.ts`; `health` → the bare `/pets/:id` overview path. |
| `src/routes/pets.$petId/page.tsx` | 3-column detail: ABOUT rail · tab panel · context rail; `data-testid="pet-detail-route"` + `data-pet-id` + `data-pet-tab`; `pet-panel-{tab}` | Becomes the **overview page only** (`/pets/:id`): summary tiles, latest clinical notes, ABOUT rail, next-visit/recent rails, Edit/Delete/Add-record. Tab strip and tab panel removed. `data-pet-tab` → `data-pet-section` (`overview`); `pet-detail-route`, `pet-detail`, `pet-header`, `pet-name`, `pet-meta`, `pet-about`, `pet-rail` kept. |
| `src/routes/pets.$petId/VaccinationsTab.tsx` | scoped vaccinations table for the tab | Folds into the shared `VaccinationsSection` (`petId` prop) rendered by `/pets/:id/vaccinations`. |
| `src/routes/pets.$petId/AppointmentsTab.tsx` | scoped visits + booking/actions | Folds into the shared `AppointmentsSection` (`petId` prop). Already reuses `AppointmentTable` / `BookingDialog` / `AppointmentActionsDialog` — that reuse is kept. |
| `src/routes/pets.$petId/JournalTab.tsx` | scoped journal feed + editor + quick log | Folds into the shared `JournalSection` (`petId` prop). Its `emptyLogHref` (`/journal?pet=<id>`) becomes `/pets/:id/journal`. |
| `data-testid` `pet-panel-{tab}` | tab panel per tab | `pet-section-{section}` panels on the scoped routes (`pet-section-vaccinations`, …). |
| `src/routes/pets.$petId/__tests__/pet-schedule-tabs.test.tsx`, `journal-tab.test.tsx` | assert tabs, `aria-selected`, panel ids | Rewritten against the new routes (nav `aria-current`, section panels, no tablist). |
| `src/app/__tests__/shell.test.tsx` (`data-pet-tab` case) | asserts the tab parameter | Rewritten: `/pets/:id/vaccinations` asserts `data-pet-section="vaccinations"` and the active nav item. |

### 1.4 Test ids and data attributes that move or die

| Today | Becomes | Consumers updated |
| --- | --- | --- |
| `nav-dashboard · nav-pets · nav-appointments · nav-vaccinations · nav-records · nav-journal` | **Deleted.** Top nav: `topnav-home · topnav-appointments · topnav-vaccinations · topnav-records · topnav-journal` | `e2e/support/app.ts` `DESTINATIONS`, `e2e/shell.spec.ts`, `reduced-motion.spec.ts`, `perf.spec.ts`, `no-shortcuts.spec.ts`, `layout.spec.ts`, `resize.spec.ts`, `src/app/__tests__/shell.test.tsx` |
| `nav-profile`, `footer-owner-name` | **Deleted.** `header-profile` (avatar link, `aria-label="Profile — <owner>"`); the owner name is visible on `/profile` and in the avatar's accessible name | `shell.spec.ts`, `resize.spec.ts`, `first-run.test.tsx`, `sidebar-attention-badge.test.tsx` |
| `nav-badge-vaccinations` / `nav-badge-appointments` (+ `-tooltip`) | **Kept, relocated** into the top-nav items (same ids, same tooltip split) | `dashboard.spec.ts`, `sidebar-attention-badge.test.tsx` |
| `sidebar-brand`, `sidebar-toggle`, `sidebar-rail-toggle` | Kept; `sidebar-brand` now contains the PetLog mark + wordmark (aria-label “PetLog — Home”) | `shell.spec.ts`, `layout.spec.ts`, `first-run.test.tsx` |
| New | `sidebar-pets` (list), `sidebar-pet-{id}`, `sidebar-add-pet`, `sidebar-all-pets`, `topnav`, `header-theme-toggle`, `header-profile` | new/updated specs |
| `page-title` | **Kept** — now the content `PageHeading` `h1`, not the header | every spec via `openApp`/`expectTitle` |
| `app-header`, `app-shell`, `app-sidebar`, `app-content`, `app-scroll`, `header-search` | Kept (same ids, new contents) | all layout/perf specs |
| `dashboard-page · dashboard-greeting · dashboard-counters · dashboard-cards · dashboard-overview · dashboard-overview-loading · dashboard-pets · dashboard-pets-empty · dashboard-pets-empty-add` | `home-page · home-greeting · home-counters · home-cards · home-overview · home-overview-loading · home-pets · home-pets-empty · home-pets-empty-add` (Home is the new name) | `dashboard.spec.ts`, `layout.spec.ts`, `shots.spec.ts`, dashboard unit tests |
| `counter-pets · counter-overdue · counter-due-soon · counter-visits` | **Kept** (the four stat cards survive as Home's household counters; drill-downs retargeted, §1.5) | `dashboard.spec.ts`, `layout.spec.ts`, `shots.spec.ts` |
| `pet-tabs`, `pet-tab-*`, `pet-panel-*` | Deleted / renamed (see §1.3) | `shell.spec.ts`, `schedule.spec.ts`, `journal.spec.ts`, unit tests |
| `header-actions` | **Deleted** (action slot moves into `PageHeading`) | `desktop-shell.test.tsx` |

### 1.5 `?pet=` filters and the four stat cards

Today `?pet=` is the pet filter on four lists (`parseAppointmentSearch`, `parseVaccinationSearch`,
`parseRecordsTableQuery`, `parsePetTableQuery`, `parseJournalFilters`) plus the Home → list hand-off
(`src/lib/rules/handoff.ts`, `?pet=all` sentinel, F6/R10).

| Today | Becomes |
| --- | --- |
| `?pet=<id>` on `/appointments`, `/vaccinations`, `/records`, `/journal`, `/pets` | **Removed.** The pet is the path (`/pets/:id/<section>`) or absent (household). One scope, set in one place (the sidebar); no per-page pet dropdown. |
| `?pet=all` sentinel | **Removed.** “No scope” is simply a path without `/pets/:id`. |
| `src/lib/rules/handoff.ts` + `handoff.test.ts` | **Deleted** (no hand-off to serialise). |
| `petFilterSearchValue` / `petFilterFromSearchValue` | Deleted with the module. |
| `?status`, `?view`, `?day`, `?sort`, `?dir`, `?kind`, `?q`, `?new=1` | **Kept.** Those describe the view, not the pet. |
| Home attention rows (`attentionTo`) | `/pets/<petId>/vaccinations?status=<overdue\|due_soon>` (was `/vaccinations?status=…&pet=<id>`). |
| Home “Next visit” rows | `/pets/<petId>/appointments?status=upcoming&day=<day>`. |
| `counter-pets` → `/pets` | Unchanged. |
| `counter-overdue` → `/vaccinations?status=overdue`; `counter-due-soon` → `/vaccinations?status=due_soon`; `counter-visits` → `/appointments?status=upcoming` | Unchanged — the four stat cards remain Home's household counters (05 F1 kept, not restated as scope). Their labels change: “pets”, “overdue”, “due soon”, “visits this week” stay; the “Drill into vaccinations” detail line becomes “See every pet's doses”. |
| `dashboard-counters` grid (2×2 → 4 across at `md`) | Same four cards, same `counter-*` ids, same `NumberTicker`; the strip stays **household-level** and never scopes. |
| Sidebar attention counts (F2) | Household counts move to the top-nav items; the sidebar shows **per-pet** worst status instead, so both questions stay one click apart. |

### 1.6 E2E specs — every file that navigates the sidebar or asserts the old shell

| Spec | Today | Becomes |
| --- | --- | --- |
| `e2e/support/app.ts` | `ROUTES` (7 entries), `DESTINATIONS` (6 sidebar items), `openApp`/`expectTitle`, storage helpers opening DB `pet-health` | `ROUTES` += the five pet routes; `DESTINATIONS` = **5 top-nav items** (`home`, `appointments`, `vaccinations`, `records`, `journal`) with new labels; add `PET_PAGES` helpers; `openApp` unchanged (waits for `page-title`); DB name in raw helpers **unchanged** (`pet-health`, decision C). |
| `e2e/shell.spec.ts` | “six destinations + Profile footer”, `nav-*` clicks, `footer-owner-name`, `nav-profile`, `/settings` 404, `demo-pet-bella` deep link | Rewritten: 5 top-nav items + pets sidebar, `sidebar-pet-*` selection, active-pet→overview, Home clears scope, avatar top-right, `/pets/:id/<section>` deep links, `/settings` 404 kept. |
| `e2e/layout.spec.ts` | measures `sidebar-toggle` inside the sidebar, gutter alignment, `dashboard-counters` | Measures the new frame: top nav inside the header, `PageHeading` aligned to the 24 px gutter, `home-counters`; same zero-overflow rule at 1440/1280/1024. |
| `e2e/resize.spec.ts` | dashboard/table/detail layouts; journal editor Sheet below 1280; `footer-owner-name` | Updated: rail = pet avatar tiles; the pets sidebar collapses to the rail; no footer name to assert; the 3-column pet overview keeps its rails; scoped sections are full-width. |
| `e2e/reduced-motion.spec.ts` | hovers `nav-dashboard`, clicks `nav-${key}` for 6 destinations | Hovers/clicks the 5 `topnav-*` items; pets-sidebar motion added to the ≤80 ms assertion. |
| `e2e/no-shortcuts.spec.ts` | presses every former shortcut, asserts sidebar state/title unchanged | Unchanged in intent; selector updates only (`topnav`, `sidebar-toggle`). |
| `e2e/perf.spec.ts` | route swaps by clicking `nav-${key}` for 6 destinations | Swaps across the 5 `topnav-*` items + two pet routes; keeps LCP ≤1.5 s / DOM ≤1,200 / no long task >50 ms / swap ≤100 ms. |
| `e2e/dashboard.spec.ts` | counters + `nav-badge-*` in the sidebar, recent-journal cap, palette, create commands | Renamed to `e2e/home.spec.ts` (ids `home-*`); badges asserted on the top nav; early rows link to `/pets/:id/vaccinations`; palette navigate group = 7 entries. |
| `e2e/pets.spec.ts` | pets CRUD, cascade, URL sort/filter (`?pet=`), records from the household list, missing pet deep link | `?pet=` cases removed; “create → new pet is selected” added (decision 3); row/deep links use `/pets/:id`; “Back to Pets” → “Back to Home” where copy changed. |
| `e2e/schedule.spec.ts` | vaccinations/appointments incl. `?pet=all` hand-off and the scoped tabs (`pet-tab-*`, `pet-panel-*`) | Hand-off case replaced by a path-scope case; scoped assertions use `pet-section-*` + `topnav-*` `aria-current`; everything else (R1/R3 actions, calendar, URL state) unchanged. |
| `e2e/journal.spec.ts` | journal CRUD/undo/filters, pet filter, pet-detail Journal tab (`pet-tab-journal`) | Pet filter case replaced by sidebar selection; scoped feed asserted at `/pets/:id/journal`; `?new=1` create intent unchanged. |
| `e2e/records.spec.ts` | append/correct/delete a note | Unchanged except any navigation through the old sidebar / `?pet=`. |
| `e2e/preferences.spec.ts` | profile owner/preferences/density/sample data/reset; first run; demo ids `demo-pet-bella`/`demo-pet-miso`; `app-shell` visibility | Navigation to `/profile` now via `header-profile`; demo ids updated to the P3 household; new case: theme choice persists across reload; first-run copy assertions updated. |
| `e2e/shots.spec.ts` | screenshots of `/`, `/pets`, `/appointments`, `/journal` at 4 widths | Route list updated (`home`, `pets`, plus the five sections and both scoped routes); seeds the real demo household; **light + dark** captures (§4.6). |
| `e2e/two-tab.spec.ts` | journal write across two tabs | Unchanged (path `/journal` still exists). |
| `e2e/no-network.spec.ts` | no external requests, `document.fonts.size === 0`, localStorage keys `pet-health.*`, databases `['pet-health']` | Unchanged **by design**: decision C keeps the DB name and key prefix; decision 5 keeps the system stack (`fontFaces` stays 0). If a webfont is ever approved, this spec must be updated deliberately. |
| `e2e/support/household.ts` | raw fixture writer (pets/vaccinations/appointments/records/journal), clinic default, `TEST_OWNER_NAME = 'Alex Rivera'` | Unchanged mechanics; new fixture rows only where a spec needs the new household shape. |
| `e2e/README.md` | “Chromium-only Playwright suite for the desktop Pet Health Tracker …” | PetLog, five top-nav items, pets sidebar, isolated-port instructions (§6). |

### 1.7 Docs

| Doc | Sections that assume the old shell | Becomes |
| --- | --- | --- |
| `docs/plan/03-ia-layout-motion.md` | §1 Shell layout (six destinations, header title, “pet tabs keep their own” scroll, 1200/1440 content caps); §2 Navigation map (OVERVIEW/HOUSEHOLD groups, six routes table, Profile footer, tabbed pet detail row, ⌘1–6); §3 wireframes (six-item sidebar in all six sketches, “Pet detail — summary · tabs · context rail”, Settings wireframe); §5 first-run brand; §7 hand-off/supersessions (which routes exist) | Rewritten to the target shell (§3 here): regions, pets sidebar, five-item top nav, scope rules, route table, new wireframes (Home, scoped section, pet overview), states/first-run copy, and a supersession block pointing at 07. |
| `docs/plan/04-components-and-tokens.md` | §1.1 colour table + “Light theme only in v1” + contrast list; §1.3 “No webfont ships in v1 — 0 KB” (and the Inter/Fraunces note); §2 primitive ledger (Sidebar = icon items/badges, `/pets/:petId/:tab?` = Tabs; header = title + ⌘K; Profile footer); §3 Magic UI; §4 folder contract; §5 performance guards | Colour table gains the **dark** column and the status-on/overlay/shadow/mark/wordmark tokens; type section records the system-stack decision and the ≤25 kB rule if a subset is ever approved; ledger replaces Sidebar items with the pets list + top nav, drops Tabs from the pet page, moves the primary action into `PageHeading`; performance guards note the theme is token-only (no new dependency). |
| `docs/plan/05-new-desktop-features.md` | §1 F1 (four counters “above the pet grid”), F2 (sidebar attention counts), F4 (⌘1–6), F6 (`?pet=all` sentinel), F11 (Insights deferred); §2 candidate verdicts (Home as dashboard, dark mode deferred); §3 “dark mode stays deferred” | F1 stays but lives on **Home** and never scopes; F2 becomes top-nav counts + per-pet status; F4 stays removed (mouse only); F6 loses `?pet=` and keeps sort/filter/calendar-day; F11 stays deferred and gains “hand-rolled SVG when it lands”; §3 dark mode moves from deferred to **this cycle** (decision 8); all six-destination wording updated. |
| `docs/plan/06-build-plan.md` | Front matter (budget “0 webfonts”), §1 milestone table (M1–M5 lines with ⌘1–6, `?pet=all`, sidebar badges), §2 M1 “seven sidebar destinations”, M2 “pet detail shell with ABOUT / tab panel / context rail”, M3 “pet detail Vaccinations and Appointments tabs”, M4, M5, §3 file map (routes/dirs), §4 rule port order (`{petId:null}` → `?pet=all`), §5 definition-of-done table, §6 risk register, §7 demo/rehearsal script | Marked **superseded for shell scope** by 07: the file map gains `src/routes/home`, `src/routes/pets.$petId/{overview,appointments,…}`, section components; M-gate lines referencing tabs/`?pet=all`/six destinations are annotated with the 07 phase that replaces them; rule port order keeps R1–R10 (unchanged domain); demo script rewritten in P5. |
| `docs/plan/00-PLAN.md` | Approval record: “App name stays Pet Health Tracker”, six-destination IA, ⌘1–6, dark mode excluded | Gains a **supersession note** at the top: PetLog identity, scoped shell, dark theme approved (decisions A–C, 1–8 here); older accepts remain as history. |
| `docs/plan/01-stack.md`, `02-parity-and-data.md` | `01` §0 name/route labels and “no webfont”; `02` route names and `?pet=` hand-off wording | Only the lines naming the app/routes/`?pet=` are corrected; **no data-model change** (decision C). `planned-layout.pdf` stays as historical input and is marked superseded. |
| `docs/build/ACCEPTANCE.md` | Route table rows (`/`, `/pets`, `/pets/:petId/:tab?`, `/profile`, `*`), “Shell — 240 px sidebar … six Lucide destinations + pinned Profile footer”, F1/F2/F4 rows, demo script (sidebar clicks, “Profile → Reset”, counters 3/1/1/1) | Rewritten for the new shell in P5: five pet routes, pets sidebar + top nav, avatar/theme controls, F1/F2 restated, dark-theme evidence, new demo script. |
| `docs/build/GATE-{1,3,5,6,7}.md` | Historical gate reports quoting the six-destination shell | **Not edited** (history). New reports `GATE-8`…`GATE-12` are written per phase (§6). |

### 1.8 README and repo-level visible strings

| README line(s) | Today | Becomes |
| --- | --- | --- |
| L1 | `# React Pet Health Tracker` | `# PetLog` |
| L3–5 | “A desktop rebuild of the Flutter Pet Health Tracker …” | “PetLog — an offline household notebook …”; mention the scoped shell in one clause |
| L7–10 | References `docs/plan/` (00–06), `06-build-plan.md` as the milestone contract | Adds `07-petlog-redesign.md` as the current shell contract |
| L12–23 stack table | Magic UI row, shadcn row, test row | Unchanged except the Magic UI/theme note if the toggle adds no dependency |
| L37–41 | First launch “Welcome” card; hosted copy URL | Copy → PetLog; the **URL and repo name stay** (decision C) |
| L75–83 | “IndexedDB database `pet-health` …”, demo household (`demo-*` ids), settings JSON `pet-health.settings.v1` | **Same identifiers** (decision C); demo scale updated (6 pets, ~40 vaccinations, ~24 appointments, ~30 notes, ~60 journal entries, 2 clinics, owner Daniel Ludwig) |
| L85–114 | “M1 layout (what exists now)” file map + shell paragraph (240/72 sidebar, six destinations, pinned Profile footer, `/settings` not a route) | Rewritten: pets sidebar, five-item top nav, theme toggle + avatar, `/pets/:id/<section>` scope, section components |
| L116–126 | Size gate limits + “Current M1 numbers …” | Same limits; the “current” line refreshed at each gate (P1–P5) |
| `index.html` | `<title>Pet Health Tracker</title>`, meta description, favicon link | `<title>PetLog</title>`, PetLog description, `theme-color` (light/dark), pre-paint theme script (§4.5) |
| `public/favicon.svg` | paw on `#FAF8F5` with `#0E6B5F` | Two-swoosh PetLog mark, theme-aware (internal `prefers-color-scheme`), no external request |
| `e2e/README.md` | Pet Health Tracker | PetLog |

### 1.9 Demo seed and fixtures

| File | Today | Becomes |
| --- | --- | --- |
| `src/lib/rules/demo-ownership.ts` | 2 pets, 4 vaccinations, 2 records, 2 appointments, 4 journal entries; `demoOwnerPersonaName = 'Maria Santos'`; strictly-increasing `createdAt` contract | **6 pets, ~40 vaccinations, ~30 clinical notes, ~24 appointments, ~60 journal entries** as one frozen spec (ids generated from the spec, still an exact enumerable list — never a prefix/range test, R7). Persona = **Daniel Ludwig**. Owner contact fields stay empty so the D5/D11 “untouched persona” restore still works. |
| `src/lib/db/seed/demo.ts` | two-pet household, one clinic, 14 rows | Full household: 6 pets, **2 clinics** (`Paws & Claws Veterinary Clinic`, `Riverside Animal Hospital`), 2 overdue + 3 due-soon doses, re-vaccination history on 4 pets, mixed appointment statuses (incl. one household visit with `petId = null`), 30 notes over 18 months, 60 journal entries over 6 weeks covering all 7 kinds. Dates stay relative to the seed instant. |
| `src/lib/rules/constants.ts` (`DEMO_OWNER_PERSONA_NAME`) | `'Maria Santos'` | `'Daniel Ludwig'` |
| `src/lib/db/__tests__/demo-seed.test.ts` | 14 total rows, Bella/Miso fixtures, 'Maria Santos', 2 current doses | 160 total rows; per-pet assertions; 'Daniel Ludwig'; still proves idempotence, exact-id clear, user-row survival, strictly-increasing `createdAt`. |
| `src/lib/db/__tests__/seed-and-household.test.ts` | `db.pet.count() === 2`, `db.vaccination.count() === 4`, per-list lengths | Counts derived from the id lists (`demoPetIds.length`, …) instead of literals, plus a shape test (2 clinics, ≥2 overdue, ≥3 due-soon, all 7 journal kinds). |
| `src/lib/rules/demo-ownership.test.ts`, `household-reset.test.ts`, `pet-cascade.test.ts` | use the two-pet ids | Updated to the new lists; the ownership contract itself does not change. |
| `e2e/preferences.spec.ts` | asserts `['demo-pet-bella','demo-pet-miso', …]` | New demo ids; adds a seed-time sanity check (toggle-on completes inside the spec's timeout). |
| `e2e/shell.spec.ts`, `e2e/shots.spec.ts` | `demo-pet-bella` deep link / 3-pet fixture household | New demo pet id / the real demo household for screenshots. |

---

## 2. Decisions (owner, verbatim) and their consequences

Recorded from the owner for this cycle. Nothing below is re-litigated by this plan; the phase plan
implements it.

| Id | Decision (owner's words) | Consequence in this plan |
| --- | --- | --- |
| **A** | Pet scope is **path-based**: `/pets/:id/{appointments,vaccinations,records,journal}`. | The path is the only pet scope. The pet-detail tab strip is deleted; `/pets/:id` is the pet overview. `?pet=` and `?pet=all` are removed in the same phase so two addressing schemes never ship together (risk §8.1). `src/lib/shell.ts` gains `SECTIONS` + `petSectionPath()`/`petHref()`; the four household routes stay unscoped siblings. |
| **B** | The **profile avatar moves to the nav's top-right**. | The sidebar footer, `nav-profile` and `footer-owner-name` are deleted. `/profile` stays a route, reached from `header-profile` (40 px target, accessible name “Profile — <owner>”). Settings stay inside Profile; `/settings` stays a 404. The unit tests and e2e specs that assert the footer (`src/app/__tests__/shell.test.tsx`, `first-run.test.tsx`, `e2e/shell.spec.ts`, `e2e/resize.spec.ts`) are updated. |
| **C** | **Visible naming only** — rename the visible strings, keep the **IndexedDB database name unchanged**. | DB `pet-health` (and its seven stores), `localStorage` keys `pet-health.*`, the `pet-health:command-palette` event, `package.json` name, the GitHub repo/Pages base path and the Dexie version are all untouched. There is **no data migration** and no way to lose a household on upgrade. `e2e/no-network.spec.ts` keeps asserting `databases === ['pet-health']` and `localStorageKeys` prefixed `pet-health.`. |
| **1** | **Home clears the scope.** | `/` is always the household view; the top-nav Home item always targets `/`. No scope is persisted anywhere (no store, no cookie, no settings field): reload and deep links are exact. Clicking Home from a scoped section returns to the household view, by design. |
| **2** | **Clicking the already-selected pet returns to its overview.** | Sidebar pet row href is state-dependent: active pet → `/pets/<id>`; any other pet → same section when the current path is a scoped section (`/pets/<id2>/<same section>`), otherwise its overview. Pure `petHref()` + unit tests. The mobile/deep-link case is covered by a dedicated e2e case. |
| **3** | **A newly added pet becomes selected.** | After `createPet` succeeds (from `/pets?new=1`, the sidebar “Add pet”, Home's empty-state button or the palette), navigate to `/pets/<newId>` in the same commit. On a scoped page, pet creation still routes through `/pets?new=1`. The e2e “create → edit → delete” case asserts the selection. |
| **4** | **Wordmark = “Pet” light + “Log” bold in a second colour.** | One `<Wordmark>` inside the sidebar brand row: “Pet” in regular weight `--wordmark-pet` (foreground), “Log” in bold `--wordmark-log` (second colour = brand accent in light, a lighter accent in dark). The link keeps `aria-label="PetLog — Home"` so the split spans never read as two words to a screen reader. Contrast verified in both themes (§4). |
| **5** | **One self-hosted variable font subset ≤ 25 kB or the system stack.** | This cycle ships the **system stack (0 kB)** — the current `--font-sans` — because the identity reads through the wordmark, weight and tracking. The rule is recorded: if a display face is approved later it is one self-hosted variable woff2 ≤ 25 kB, preloaded, `font-display: swap`, `size-adjust` fallback, added to the size gate as its own line, and `no-network.spec.ts`'s `document.fonts.size === 0` assertion is updated deliberately. No third web font, no font CDN. |
| **6** | **Seed scale**: owner **Daniel Ludwig**, **6 pets**, **~40 vaccinations**, **~24 appointments**, **~30 clinical notes**, **~60 journal entries**, **2 clinics**. | P3 rewrites the demo household and its ownership lists; all counts, ids and the persona are part of the tests. 160 rows still satisfy the exact-id and strictly-increasing-`createdAt` contracts. Demo remains opt-in (`sampleDataEnabled`, off by default) and clearable without touching user rows. |
| **7** | **Charts are hand-rolled SVG and deferred to a later phase.** | No chart dependency, no chart route, no chart code in this cycle. `check-size.mjs` keeps `recharts` in the forbidden shell markers; 05 F11 stays deferred; the theme audit reserves the rule that future chart fills must be tokens declared in both themes (§4.4). |
| **8** | **A dark/light theme toggle beside the profile control.** | The toggle ships in the header's right cluster, immediately left of the profile avatar. `Settings` gains `theme: 'system' \| 'light' \| 'dark'` (default `system`) in the existing `pet-health.settings.v1` record — **localStorage, not IndexedDB**, so the choice can be applied before first paint (§4.5). The full dark palette is part of P1, not a follow-up; a half-applied palette fails the phase (§4.4, risk §8.7). |

---

## 3. Target shell (what P1–P2 build)

### 3.1 Regions

```text
┌──────────────────────┬──────────────────────────────────────────────────────────────────────────┐
│ [mark] Pet Log   [<] │ Home   Appointments   Vaccinations   Health Records   Journal  [⌕][◐][D] │
├──────────────────────┼──────────────────────────────────────────────────────────────────────────┤
│ PETS      All pets › │  Vaccinations · Bella                          [Add vaccination]       │
│ (○) Bella  !2 overdue│  ──────────────────────────────────────────────────────────────────────  │
│ (○) Miso   due 4 Dec │  [ status filters ]                      [sort]                           │
│ (○) Coco   up to date│  … section table / feed / calendar …                                       │
│ (○) Nala   !1 overdue│                                                                            │
│ (○) Pepper due 12 Dec│                                                                            │
│ (○) Kiwi   up to date│                                                                            │
│ [+ Add pet]          │                                                                            │
└──────────────────────┴──────────────────────────────────────────────────────────────────────────┘
```

- **Sidebar** (240 px / 72 px rail, same collapse rules and persisted preference): brand row = mark +
  wordmark + collapse toggle; `PETS` overline with the **All pets** link; the scrollable pet list; the
  **Add pet** button. Nothing else. Rail = brand mark, All pets tile, 40×40 pet avatar tiles with
  tooltips (“Bella — 2 overdue”).
- **Header / top nav** (64 px, 56 px <1024, sticky, opaque, hairline): five section links left; Search
  button, theme toggle, profile avatar right. `data-testid="app-header"` and the Progressive Blur strip
  are kept. No page title.
- **Content**: one scroll container (unchanged), starting with `PageHeading`: `h1` (`page-title`) +
  optional pet avatar/name chip + one meta line + the primary action slot. Route change still scrolls
  to top.
- **Attention**: the top-nav Vaccinations item keeps the overdue+due-soon badge, Appointments keeps
  today's-visits badge (F2 preserved, zeros hidden, tooltip splits). The sidebar shows each pet's worst
  status instead, so “what is wrong?” is answerable from both rails.

### 3.2 Scope rules (pure, in `src/lib/shell.ts`)

```ts
export const SECTIONS = ['home', 'appointments', 'vaccinations', 'records', 'journal'] as const
export type SectionKey = (typeof SECTIONS)[number]

/** null = household (unscoped). */
export function currentScope(pathname: string): { petId: string | null; section: SectionKey | null }

/** Home always clears scope; the other four keep it when a pet is selected. */
export function sectionHref(section: SectionKey, petId: string | null): string

/** Active pet → its overview; otherwise the same section, else its overview. */
export function petHref(
  petId: string,
  options: { section: SectionKey | null; activePetId: string | null },
): string

/** `/pets/:id` (overview) is the pet's home; Home reads active there. */
export function isSectionActive(section: SectionKey, pathname: string): boolean
```

Rules in words:

1. Path is the scope. `/pets/bella` and `/pets/bella/vaccinations` are scoped to Bella;
   `/vaccinations` is not scoped; `/` is always unscoped.
2. The nav item targets `/pets/<selected>/<section>` when a pet is selected and `/<section>` otherwise;
   **Home always targets `/`** (decision 1).
3. The sidebar pet row targets the same section when the current path is a scoped section; otherwise the
   pet's overview. The **active** pet row targets its overview (decision 2).
4. Creating a pet navigates to `/pets/<newId>` (decision 3).
5. On `/pets/<id>` the overview is the pet's home, so Home reads active (documented, not incidental).
6. No scope is stored. Reload, bookmark and Back restore exactly what the URL says — that is the whole
   point of decision A.

### 3.3 Target route table

| Path | Page | Scope | Notes |
| --- | --- | --- | --- |
| `/` | Home | none | four household counters, quick log, pets card, needs-attention rail, next visit, recent journal |
| `/pets` | All pets | none | sortable/filterable table, add/edit/delete, add-record entry point |
| `/pets/:petId` | Pet overview | that pet | summary tiles, latest notes, About rail, next-visit/recent rails, Edit/Delete/Add record |
| `/pets/:petId/appointments` | Appointments | that pet | same table/actions/calendar as `/appointments`, pet fixed |
| `/pets/:petId/vaccinations` | Vaccinations | that pet | same table/chips/dialogs, pet fixed |
| `/pets/:petId/records` | Health Records | that pet | same records table, pet column hidden |
| `/pets/:petId/journal` | Journal | that pet | same feed/editor/quick log, pet fixed |
| `/appointments` | Appointments | none | household table + month calendar, booking/actions |
| `/vaccinations` | Vaccinations | none | household doses + status/pet-type filters |
| `/records` | Health Records | none | household clinical records |
| `/journal` | Journal | none | household day-grouped feed + editor |
| `/profile` | Profile | none | owner, pets summary, preferences (incl. theme), data, about |
| `/pets/:petId/health`, `/pets/:petId/overview` | — | — | replace-redirect to `/pets/:petId` |
| `*` | 404 | none | `/settings` intentionally still lands here |

**Shared section components (the reuse seam, and the answer to risk §8.6):**
`src/routes/appointments/AppointmentsSection.tsx`, `vaccinations/VaccinationsSection.tsx`,
`records/RecordsSection.tsx`, `journal/JournalSection.tsx` each take `{ petId?: string }` and own the
whole body (toolbar, table/feed, dialogs, empty/error states). Both the household page and the scoped
page are thin wrappers, so there is exactly one rendering of a section, and Phase 2 (mobile) has one
place per section to adapt instead of two.

---

## 4. Theme audit (feeds P1)

`src/styles/tokens.css` is still the only file with hex values, and components consume semantic
utilities — that is the good news. The audit below is everything that is **not** already a token, plus
everything token-derived that breaks when the surface flips.

### 4.1 Hard-coded colour literals (must become tokens)

| Site | Literal | Dark problem | P1 action |
| --- | --- | --- | --- |
| `src/components/ui/dialog.tsx:42` | `bg-black/10` overlay | 10 % black over a dark page is invisible; the dialog stops reading as modal | `--overlay` token: light `rgb(27 26 24 / 0.10)`, dark `rgb(0 0 0 / 0.55)` |
| `src/components/ui/alert-dialog.tsx:37` | `bg-black/10` | same | same token |
| `src/components/ui/sheet.tsx:40` | `bg-black/10` | same | same token |
| `src/components/app/AppointmentCalendar.tsx:99` | `shadow-[0_1px_2px_rgb(0_0_0/0.03)]` | black shadow on a dark card is invisible; the calendar loses its lift | `--shadow-card` + `.dark` value (`rgb(0 0 0 / 0.45)`) |
| `src/index.css:120` | `color-mix(in srgb, var(--ink) 30%, transparent)` (sticky-column shadow) | `--ink` flips to near-white → a light glow around sticky cells | `--shadow-sticky` token per theme |
| `src/routes/dashboard/DashboardOverview.tsx:91` | `hover:brightness-[0.985]` on the counters | brightness **down** on dark surfaces reads as “disabled”, not “hover” | token-based hover (`hover:bg-accent-soft` / a `--hover-tint`) |
| `public/favicon.svg` | `#FAF8F5`, `#0E6B5F` | the app icon keeps a light tile in a dark tab strip / OS | inline `@media (prefers-color-scheme: dark)` inside the SVG: dark tile, light mark |
| `src/components/ui/magicui/progressive-blur.tsx:24,28,31,36` | `rgba(0,0,0,0)`/`rgba(0,0,0,1)` | **not** a colour: these are mask alphas only. No dark value needed, but the blurred edge must be re-inspected over dark content | no code change; screenshot check (§4.6) |
| `src/components/ui/magicui/dot-pattern.tsx:40` + `src/app/first-run-takeover.tsx:179` | `fill-current` with `text-muted-foreground/25` and `text-primary/10` | the paper texture becomes a bright speckle if the opacities are kept | tune the opacity per theme (token or `dark:` class) |
| `src/components/layout/SidebarAttentionBadge.tsx:16–23` | `bg-status-overdue` / `bg-status-due-soon` / `bg-primary` with `text-primary-foreground` | **real bug risk**: in dark, `--primary-foreground` is dark ink, so the number on a red badge turns dark-on-red | new `--status-on` token: `#FFFFFF` light, `#0B0F10` dark, used for text on every solid status/primary fill |

### 4.2 Token-derived but dark-sensitive (the soft layers)

- **Status soft pairs** (`--status-*-soft`) are light tints (`#FCEBEA`, `#FDF3E3`, `#EAF3EC`); on a dark
  card they become glaring blocks. Every soft token needs a dark value (`#3A211F`, `#3A2D16`, `#17331F`)
  so the 25 occurrences of `border-status-*/25 bg-status-*-soft text-status-*` (DueBadge, ScheduleChips,
  ListStates, DashboardOverview counters, AppointmentsPage error chip, pet overview due list) keep their
  contrast and their chip reading.
- **Opacity modifiers on token colours** — 25 sites, e.g. `text-muted-foreground/25` (dot pattern),
  `bg-muted/40` (table skeleton), `bg-card/60` (empty state), `bg-muted/50` (table rows, dialog footers),
  `bg-accent-soft/60` (selected journal row), `bg-primary/5` (checked field), `border-primary/30`,
  `ring-ring/50`, `hover:bg-primary/80`. Opacity is a *blend against the surface*: values tuned on paper
  are too weak on a dark surface, so every one is re-checked on both themes (the theme e2e/screenshot
  pass is the gate).
- **`--accent-soft`** doubles as selected-nav/row fill; its dark value must stay distinguishable from
  `--card` (≥ 1.4:1 surface separation) while keeping `--primary` text at AA.
- **`PetAvatar` tints** are token classes but combine soft fill + `opacity-30` species glyph + initial;
  the glyph opacity needs a dark pass.
- **`color-scheme`**: `tokens.css:16` declares `color-scheme: light`. Dark must declare
  `color-scheme: dark` (native `<select>`, date/time inputs, scrollbars, form controls otherwise stay
  light-on-light).

### 4.3 Vendored `dark:` branches (41 occurrences, 10 files)

`avatar, badge, button, field, input, native-select, switch, tabs, textarea, toggle` already carry
`dark:` classes from the shadcn registry. The app never adds `.dark` today, so they are inert. The
moment the toggle adds `.dark` (the same class `index.css` already keys its `dark` variant on) those
branches **activate** — they must be reviewed in P1 and either kept (when they match our palette) or
neutralised, so two sources of truth cannot drift. `index.css`'s “light theme only” comment is deleted.

### 4.4 Dark-palette requirements (acceptance, not art direction)

The palette below is the starting proposal; the P1 contrast test decides, and values may be tuned until
it passes.

| Requirement | Rule | Proposal (dark) |
| --- | --- | --- |
| Surfaces | canvas < card < raised, ≥ 1.1:1 apart, text ≥ 4.5:1 on all three | `--paper #14171A`, `--surface #1B1F23`, `--paper-raised #23282D` |
| Body text | `--ink` ≥ 7:1 on canvas | `#F4F1EC` |
| Secondary text | `--secondary-text` ≥ 4.5:1 on canvas **and** card | `#A9A39B` |
| Hairline | visible but quiet; non-text contrast 3:1 only where the border is the sole affordance | `#2E343A` |
| Primary / brand | `--primary` text ≥ 4.5:1 on canvas; **button fill + `--primary-foreground` ≥ 4.5:1** (a naive swap makes primary buttons unreadable) | `--primary #57C7B6`, `--primary-foreground #0D1113` |
| Status: overdue / due soon / up to date | each **foreground ≥ 4.5:1 on its own soft fill AND on card AND on canvas** (AA normal text), plus the icon/word pairing (WCAG 1.4.1 — never colour-only) | `#FF7A70 / #3A211F`; `#F2B24E / #3A2D16`; `#74D18F / #17331F` |
| Status on a solid fill | numbers/labels use `--status-on`, never `--primary-foreground` | `#0B0F10` dark, `#FFFFFF` light |
| Two-swoosh mark | **both** swooshes ≥ 3:1 against canvas and card; the two tones stay distinguishable (≥ 1.4:1 apart) so the mark never becomes a blob | `--mark-fg` = foreground, `--mark-accent` = brand accent |
| Wordmark | “Log” second colour ≥ 4.5:1 on the sidebar surface; “Pet” at foreground | `--wordmark-log` = `#57C7B6` dark / `#0E6B5F` light |
| Translucent / blurred layers | every overlay, shadow, blur edge and translucent surface gets an explicit dark equivalent (no inheriting a light literal) | `--overlay`, `--shadow-card`, `--shadow-sticky`, tuned opacities |
| Charts (deferred) | when charts land, every fill/stroke is a `--chart-*` token declared in both themes — no literal in SVG | none this cycle |

**Light stays as-is.** The existing AA pairs recorded in 04 §1.1 (ink 16.4:1, secondary 5.4:1, accent
6.4:1, overdue 5.7:1, due-soon 4.56:1, up-to-date 5.6:1) are the light baseline; the P1 test asserts them
too so a dark refactor cannot silently regress light.

### 4.5 FOUC constraint — the theme must be applied before first paint

The household database is IndexedDB, which is asynchronous: a theme read from Dexie can only resolve
after the first paint, so a household-stored theme would flash light → dark on every load. The plan
therefore keeps the theme **out of IndexedDB**:

1. `Settings` (already `localStorage['pet-health.settings.v1']`, synchronous) gains
   `theme: 'system' \| 'light' \| 'dark'` with default `'system'`; `normalizeSettings` drops/repairs bad
   values like every other field.
2. `index.html` gets one tiny **blocking inline script in `<head>`** (before the module script and before
   any paint): parse the settings JSON from localStorage, resolve `system` against
   `matchMedia('(prefers-color-scheme: dark)')`, then set `document.documentElement.classList` and
   `document.documentElement.dataset.theme` and `style.colorScheme`. It must be exception-safe (storage
   disabled ⇒ `system`).
3. The toggle writes the setting through the existing `saveSettings` (which notifies subscribers and
   syncs across tabs via the `storage` event) and updates the root class in the same tick.
4. `prefers-color-scheme` changes are honoured while the preference is `system`.
5. Because decision C keeps the key `pet-health.settings.v1`, this adds **no new storage key** — the
   `no-network.spec.ts` key-prefix assertion still passes.

### 4.6 Theme verification (P1 gate, repeated in P4)

- **Contrast test** `src/lib/__tests__/theme-tokens.test.ts`: parse `src/styles/tokens.css` (both blocks),
  compute WCAG ratios and assert every pair in §4.4; also assert **no** `#hex`/`rgb(`/`hsl(` literal
  outside `tokens.css` (and the two documented exceptions: `favicon.svg`, the Progressive Blur masks).
- **Pre-paint check** `e2e/theme.spec.ts`: set the settings JSON to `dark` before `goto`, assert
  `documentElement.classList.contains('dark')` **before** the first frame is painted (`page.evaluate`
  in `addInitScript`-recorded order + a screenshot), then assert no light flash.
- **Toggle check**: `header-theme-toggle` is beside `header-profile`, has an accessible name that states
  the next action, persists across reload, and follows OS preference under `system`.
- **Screenshots in both themes** at 1440 and 1024 for Home, a scoped section and the pet overview; inspect
  for “still light” screens (risk §8.7).

---

## 5. Phase plan — five milestone gates

Each phase is independently mergeable and leaves the app working. Each ends with its own gate report
`docs/build/GATE-<n>.md` quoting `docs/build/evidence/gate-<n>.log` (§6). Rollback is a `git revert` of
the phase's commit(s); the note says what else has to be undone, if anything.

### P1 · Identity — name, mark, wordmark, type, theme

**Objective.** The product is **PetLog** on every visible surface, with the new icon and wordmark, the
system font stack, a real dark palette and a working theme toggle — and no data identifier is renamed
(decision C).

**Files touched.**

- `index.html` — title, description, `theme-color`, pre-paint inline script (§4.5).
- `public/favicon.svg` — two-swoosh PetLog mark, theme-aware via internal media query.
- `src/styles/tokens.css` — light `:root` + dark block (`:root.dark`), new tokens: `--status-on`,
  `--overlay`, `--shadow-card`, `--shadow-sticky`, `--wordmark-pet`, `--wordmark-log`, `--mark-fg`,
  `--mark-accent`; register every new `--color-*` in `@theme inline`; delete “light only”.
- `src/index.css` — `color-scheme` per theme, selection/focus re-check, dark variant comment.
- New `src/components/layout/PetLogMark.tsx` (the two-swoosh SVG, `currentColor`-driven).
- `src/components/layout/AppSidebar.tsx` — brand row = mark + `Wordmark` (decision 4), link home.
- New `src/components/layout/Wordmark.tsx` + `src/components/layout/ThemeToggle.tsx`.
- New `src/lib/theme.ts` (pure resolve/apply) + `src/lib/hooks/useTheme.ts`.
- `src/lib/rules/types.ts`, `src/lib/rules/settings.ts` — `theme` field + normalise; `src/lib/db/settings.ts`
  (no key change); tests `src/lib/__tests__/settings.test.ts`, `src/lib/db/__tests__/settings-persistence.test.ts`.
- `src/components/layout/AppHeader.tsx` — theme toggle in the right cluster (the avatar arrives in P2).
- `src/app/first-run-takeover.tsx`, `src/app/error-boundary.tsx` — brand + copy.
- Colour sweep (§4.1–4.3): `src/components/ui/{dialog,alert-dialog,sheet}.tsx`,
  `src/components/app/{AppointmentCalendar,DueBadge,ScheduleChips,ListStates,JournalEntryRow,EmptyState,PetsTable,PetAvatar}.tsx`,
  `src/components/layout/{CommandPalette,SidebarAttentionBadge}.tsx`,
  `src/routes/dashboard/{DashboardOverview,route}.tsx`, `src/routes/appointments/AppointmentsPage.tsx`,
  `src/app/first-run-takeover.tsx`, `src/components/ui/magicui/dot-pattern.tsx` consumers.
- New `src/lib/__tests__/theme-tokens.test.ts` (contrast + no-literal-colour rule).
- `docs/build/GATE-8.md` (report).

**Acceptance checks.**

- `index.html` title/meta say PetLog; the browser tab, first-run takeover, error screen and 404 name
  PetLog; no visible “Pet Health Tracker” remains (`grep -R "Pet Health Tracker" src index.html public`
  returns only test fixtures that intentionally keep the old name, or nothing).
- Wordmark renders “Pet” regular + “Log” bold second colour, with `aria-label="PetLog — Home"`; both
  tones pass §4.4.
- Dark palette complete: every surface, soft tint, overlay, shadow and status colour has a dark value;
  the contrast test passes for light **and** dark.
- `/` and every route render correctly under `theme=light`, `theme=dark`, `theme=system`; no screen
  reads light in dark mode (screenshot inspection).
- The theme applies before first paint: loading with `theme=dark` produces no light flash.
- Toggle sits in the header's right cluster, persists across reload, follows OS preference in `system`.
- System font stack still 0 font bytes; CSS ≤ 35 kB; no new dependency.

**Gate commands.**

```bash
pnpm typecheck
pnpm lint
pnpm exec vitest run src/lib/__tests__/theme-tokens.test.ts src/lib/__tests__/settings.test.ts src/lib/db/__tests__/settings-persistence.test.ts
pnpm build                                   # tsc -b && vite build && scripts/check-size.mjs
pnpm size                                    # re-run the gzip/size gate against dist/
GATE=8 PW_PORT=4281 bash scripts/gate.sh     # all of the above + Playwright on the isolated port 4281
# theme spec + both-theme screenshots on that same isolated port:
GATE=petlog-8 SHOT_SIZES=1024,1440 PW_PORT=4281 PW_EXTERNAL_SERVER=1 \
  PLAYWRIGHT_BROWSERS_PATH=0 pnpm exec playwright test e2e/theme.spec.ts --workers=1
# inspect docs/build/shots/*.png (light + dark) before declaring the gate
```

**Rollback.** Revert the P1 commit. Nothing to undo outside git: no storage key, DB name or Dexie version
changed; an older build simply ignores the additive `theme` field (`normalizeSettings` drops unknown
fields), and the demo/user data is untouched.

### P2 · Shell — pets sidebar, contextual top nav, path scope

**Objective.** Replace the six-destination shell with the pets sidebar + five-item top nav, make the
path the only pet scope (decision A), move the avatar to the top-right (B) and implement decisions 1–3.
Delete the tab strip. `?pet=` disappears.

**Files touched.**

- `src/app/router.tsx` — target route table (§3.3), five pet routes, two legacy redirects, no handles.
- `src/lib/shell.ts` — `SECTIONS`, `currentScope`, `sectionHref`, `petHref`, `isSectionActive`; remove
  `APP_DESTINATIONS`, `routeHandleFrom`, `RouteHandle`; keep sidebar collapse rules + `PROFILE_PATH`.
- `src/lib/__tests__/shell.test.ts` — rewritten (scope/href contract, decisions 1–3).
- New `src/lib/hooks/useScope.ts` (location → `{ petId, section }`).
- `src/components/layout/AppShell.tsx` — header/sidebar wiring, no title/handle.
- `src/components/layout/AppSidebar.tsx` + new `SidebarPetList.tsx` — pets only (§3.1).
- New `src/components/layout/AppTopNav.tsx` (replaces `AppHeader.tsx`), `ProfileControl.tsx`;
  `SidebarAttentionBadge.tsx` → `NavAttentionBadge.tsx` (ids preserved).
- New `src/components/app/PageHeading.tsx` (h1 + pet chip + meta + action slot + `document.title`).
- Delete `src/components/app/PageAction.tsx`; delete `src/components/app/PetTabs.tsx`,
  `src/lib/pet-tabs.ts`, `src/lib/rules/handoff.ts`, `src/lib/rules/handoff.test.ts`.
- Section components: new `src/routes/appointments/AppointmentsSection.tsx`,
  `src/routes/vaccinations/VaccinationsSection.tsx`, `src/routes/records/RecordsSection.tsx`,
  `src/routes/journal/JournalSection.tsx`; the four household pages become wrappers; delete
  `src/routes/pets.$petId/{VaccinationsTab,AppointmentsTab,JournalTab}.tsx` (content moves).
- `src/routes/dashboard/**` → `src/routes/home/**` (route, page, overview, quick log, tests) — Home
  clears scope, counters kept, drill-downs retargeted (§1.5).
- `src/routes/pets/page.tsx`, `src/components/app/PetsTable.tsx` — All pets, create selects the new pet,
  no `?pet=`.
- `src/routes/pets.$petId/**` — pet overview page + five section pages.
- `src/lib/schedule/query.ts`, `src/lib/records-table.ts`, `src/lib/pets-table.ts`,
  `src/routes/journal/journal-filters.ts` — remove the `pet` field (+ their tests).
- `src/lib/palette.ts`, `src/lib/desktop/commands.ts`, `src/components/layout/CommandPalette.tsx` — new
  navigation set, scope-aware result targets (+ tests).
- `src/components/layout/PageSkeleton.tsx`, `src/routes/not-found.tsx`, `src/routes/profile/ProfilePage.tsx`.
- Tests: `src/app/__tests__/{shell,desktop-shell,command-palette,sidebar-attention-badge,first-run}.test.tsx`,
  `src/routes/**/__tests__/**`, `src/lib/__tests__/{palette,desktop-commands,pets-table,records-table}.test.ts`.
- E2E: `e2e/support/app.ts`, then `shell`, `layout`, `resize`, `reduced-motion`, `no-shortcuts`, `perf`,
  `dashboard`→`home`, `pets`, `schedule`, `journal`, `records`, `preferences`, `shots`, `two-tab`,
  `no-network`, `e2e/README.md`.

**Acceptance checks.**

- From any route, the five top-nav items are visible, clickable, and mark the active section
  (`aria-current="page"`); Home always goes to `/`.
- Selecting a pet scopes the current section; selecting a different pet keeps the section; selecting the
  **active** pet returns to its overview (decision 2); a newly added pet is selected (decision 3).
- `/pets/:id/{appointments,vaccinations,records,journal}` deep-link and survive reload with the right
  pet and section; `/pets/:id/health` redirects to `/pets/:id`; unknown sections 404.
- No `?pet=` remains anywhere: no pet dropdown in any toolbar, no hand-off module, no `pet` in any query
  parser (`grep -R "pet=all\|?pet=" src e2e` returns only test names being deleted or none).
- The pet page has no tab strip (`pet-tabs`, `pet-tab-*`, `pet-panel-*` gone); each scoped section is
  full-width and reuses the household section component.
- Profile avatar is top-right with an accessible name; `/profile` reachable only from it (plus palette);
  `/settings` still 404s; sidebar footer gone.
- The four Home counters keep their ids and their drill-downs; the attention badges live on the top nav
  and hide at zero.
- Table/feed/calendar behaviour, dialogs, toasts, density, first-run and the reduced-motion contract are
  unchanged apart from the shell chrome.
- Size gate: first load ≤ 200 kB, every route ≤ 90 kB, CSS ≤ 35 kB, no forbidden markers.

**Gate commands.**

```bash
pnpm typecheck
pnpm lint
pnpm exec vitest run src/lib/__tests__/shell.test.ts src/lib/__tests__/palette.test.ts
pnpm build                                   # tsc -b && vite build && scripts/check-size.mjs
pnpm size                                    # re-run the gzip/size gate against dist/
GATE=9 PW_PORT=4281 bash scripts/gate.sh     # full suite on the isolated port
# focused shell subset while iterating (same isolated preview, same evidence log):
E2E_SPECS="e2e/shell.spec.ts e2e/layout.spec.ts e2e/resize.spec.ts e2e/reduced-motion.spec.ts e2e/no-shortcuts.spec.ts e2e/perf.spec.ts e2e/no-network.spec.ts" \
  GATE=9 PW_PORT=4281 bash scripts/gate.sh
```

**Rollback.** Revert the P2 commit. The old router, sidebar and tab strip return; URLs created during
the phase (`/pets/:id/<section>`) are gone but no user data depends on them (the DB is unchanged and
`/pets/:id` still resolves). No storage or schema change to undo.

### P3 · Seed — the Daniel Ludwig household

**Objective.** Ship the demo household the owner described: Daniel Ludwig, 6 pets, ~40 vaccinations,
~24 appointments, ~30 clinical notes, ~60 journal entries, 2 clinics (decision 6) — still opt-in, still
exact-id-owned, still clearable.

**Files touched.**

- `src/lib/rules/demo-ownership.ts` — frozen household spec + generated id lists (exact, enumerable),
  persona `Daniel Ludwig`, `TOTAL_DEMO_ROWS = 160`; keep `createDemoCreatedAt` (1 s step, strictly
  increasing), `partitionDemoRows`, `missingDemoIds`, `planDemoOwnerRestore`.
- `src/lib/rules/constants.ts` — `DEMO_OWNER_PERSONA_NAME`.
- `src/lib/db/seed/demo.ts` — the household (table §5 P3 below), owner renamed only from the untouched
  placeholder, contact fields empty.
- `src/lib/db/__tests__/demo-seed.test.ts`, `seed-and-household.test.ts`, `household-reset.test.ts`,
  `pet-cascade.test.ts`, `src/lib/rules/demo-ownership.test.ts`.
- `e2e/preferences.spec.ts`, `e2e/shell.spec.ts`, `e2e/shots.spec.ts` — new ids/persona + seed-time check.
- `README.md` “Storage and demo data” numbers (full README pass is P5; the seed paragraph is corrected here).

**Seed shape (the spec the implementation fills in).**

| Pet | Species | Breed | Sex | DOB | kg | Microchip |
| --- | --- | --- | --- | --- | --- | --- |
| Bella | Dog | Golden Retriever mix | female | −62 mo | 12.4 | 900215004123456 |
| Miso | Cat | Domestic shorthair | male | −40 mo | 4.2 | — |
| Coco | Dog | Border Collie | male | −18 mo | 8.1 | 900215004123470 |
| Nala | Cat | Maine Coon | female | −75 mo | 6.3 | 900215004123488 |
| Pepper | Rabbit | Holland Lop | female | −30 mo | 1.9 | — |
| Kiwi | Bird | Cockatiel | male | −55 mo | 0.09 | — |

- **Vaccinations 40 rows** (Bella 8, Miso 7, Coco 7, Nala 7, Pepper 6, Kiwi 5): 2 overdue, 3 due soon
  (inside the default 30-day window), the rest up to date; 4 pets carry one older dose of the same
  vaccine so “newest dose wins” has history to prove; core + non-core catalog types only.
- **Appointments 24 rows**: 6 scheduled (next 21 days, both clinics), 13 completed (last 12 months),
  3 cancelled (with reasons), 2 no-show (past), and **1 household visit with `petId = null`** so the
  “Household” row is demonstrable.
- **Clinical notes 30 rows**: 5 per pet over 18 months; ≥ 4 with no diagnosis; a couple of corrections
  visible as replaced rows (R5-amended behaviour, no audit trail).
- **Journal 60 rows**: 10 per pet over 6 weeks, all 7 kinds present, walks carry durations (15–60 min),
  a few same-day entries to exercise day grouping.
- **Clinics**: `Paws & Claws Veterinary Clinic` and `Riverside Animal Hospital` (free-text field — no new
  entity, no schema change).

**Acceptance checks.**

- Seeding inserts exactly the frozen rows (160 non-owner rows) and is idempotent; clearing removes exactly
  those ids and keeps every user row (including a user appointment attached to a demo pet, which becomes
  a Household visit).
- Owner becomes “Daniel Ludwig” only from the untouched placeholder; email/phone stay empty so
  `planDemoOwnerRestore` still restores “My household” after a clear.
- The demo is still off by default; the toggle still flips it on/off in the Profile page; seed time stays
  inside the e2e timeout (measured in `preferences.spec.ts`).
- The new household is visible end-to-end: 6 pets in the sidebar, ~40 rows on `/vaccinations`, 24 on
  `/appointments`, 30 on `/records`, 60 on `/journal`, 2 clinic names on visits, ≥ 2 overdue badges.
- `createdAt` strictly increasing across 160 rows; no test depends on row order beyond that contract.

**Gate commands.**

```bash
pnpm typecheck
pnpm lint
pnpm exec vitest run src/lib/db/__tests__/demo-seed.test.ts src/lib/db/__tests__/seed-and-household.test.ts src/lib/rules/demo-ownership.test.ts
pnpm build                                   # tsc -b && vite build && scripts/check-size.mjs
pnpm size                                    # re-run the gzip/size gate against dist/
E2E_SPECS="e2e/preferences.spec.ts e2e/shell.spec.ts e2e/shots.spec.ts" GATE=10 PW_PORT=4281 bash scripts/gate.sh
GATE=10 PW_PORT=4281 bash scripts/gate.sh     # full suite before the gate is declared
```

**Rollback.** Revert the P3 commit. The demo is opt-in test data with exact ids: a user who had it on
gets the previous two-pet demo (or, if they turned it off, no demo). No user row is ever touched, no
schema or DB name changes.

### P4 · Verification — gates, both themes, the full demo

**Objective.** Prove the redesigned product the way release one was proven: every gate green, screenshots
inspected in **both themes**, the demo script run end-to-end, and the numbers recorded.

**Files touched.**

- `e2e/shots.spec.ts` — route list for the new IA, real demo household, light + dark pass.
- `e2e/theme.spec.ts` — added in P1; extended here with per-route dark screenshots if needed.
- `e2e/perf.spec.ts` — DOM/node budget re-measured with the 6-pet sidebar.
- `docs/build/GATE-11.md` + `docs/build/evidence/gate-11.log`, `docs/build/shots/*`.
- `src/lib/db/__tests__/demo-seed.test.ts` — only if a perf regression needs a fixture change (prefer not).

**Acceptance checks.**

- `scripts/gate.sh` passes in full: typecheck, lint, format check, Vitest (both projects), build + size
  gate, Playwright (all specs) on an isolated port.
- Size gate numbers recorded: first load ≤ 200 kB, every route chunk ≤ 90 kB, CSS ≤ 35 kB, no forbidden
  shell markers, 0 font bytes.
- Perf gate: LCP ≤ 1.5 s, DOM ≤ 1,200 nodes, route swap ≤ 100 ms, no long task > 50 ms, reduced-motion
  honoured, no service worker, no external request, clean console.
- Screenshots at 1024 / 1440 / 1920 / 900 rail in **both themes**; inspected: no clipped nav at 1024, no
  horizontal document overflow, no “still light” panel, wordmark and mark legible, status chips readable.
- The demo script (§7) runs start to finish on the demo household with no console error.
- Every old name is gone from visible strings; every old route (`?pet=`, `/pets/:id/health`) is either
  redirected or documented as removed.

**Gate commands.**

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build                                   # tsc -b && vite build && scripts/check-size.mjs
pnpm size                                    # re-run the gzip/size gate against dist/
GATE=11 PW_PORT=4281 bash scripts/gate.sh    # full suite, all specs, isolated port
GATE=petlog-11 PW_PORT=4281 PW_EXTERNAL_SERVER=1 PLAYWRIGHT_BROWSERS_PATH=0 \
  pnpm exec playwright test e2e/shots.spec.ts --grep @shots --workers=1
# inspect docs/build/shots/petlog-11-*.png (light + dark) before the gate report is written
```

**Rollback.** P4 changes tests, evidence and screenshots only; reverting restores the previous evidence
set. No product behaviour depends on it.

### P5 · Review — owner sign-off and documentation

**Objective.** Put the redesign in front of the owner, close the documentation drift, and make 07 the
current shell contract.

**Files touched.**

- `docs/plan/03-ia-layout-motion.md` — §1, §2, §3 wireframes, §5 first-run, §7 supersessions rewritten to
  the target shell.
- `docs/plan/04-components-and-tokens.md` — colour table (dark), type/font decision, primitive ledger,
  performance guards.
- `docs/plan/05-new-desktop-features.md` — F1/F2/F4/F6/F11 wording, dark mode no longer deferred.
- `docs/plan/06-build-plan.md` — supersession annotations + file map.
- `docs/plan/00-PLAN.md` — supersession note for PetLog.
- `docs/plan/02-parity-and-data.md`, `docs/plan/01-stack.md` — only the lines naming the app/routes/`?pet=`.
- `README.md`, `e2e/README.md` — full PetLog rewrite.
- `docs/build/ACCEPTANCE.md` — route table, shell description, F1/F2/F4 rows, demo script, dark evidence.
- `docs/build/GATE-12.md` — release review report.

**Acceptance checks.**

- Owner walkthrough (mouse only, no shortcuts): Home → pet → section → other pet → active pet → Home →
  All pets → create pet (selected) → profile/theme → sample household → reset.
- Owner verdict recorded (approve / needs changes) against the decision register in §2; any “needs
  changes” reopens the owning phase, never a doc-only patch.
- Docs describe what the app does: no remaining six-destination, tab-strip or `?pet=` language outside the
  historical gate reports; README commands and size numbers match the build.
- `docs/plan/00-PLAN.md`, `01`, `02` point at 07 as current; `planned-layout.pdf` marked historical.
- Final full gate green (`GATE=12`) after the docs pass, with evidence attached.

**Gate commands.**

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build                                   # tsc -b && vite build && scripts/check-size.mjs
pnpm size                                    # re-run the gzip/size gate against dist/
GATE=12 PW_PORT=4281 bash scripts/gate.sh    # release review: full suite on the isolated port
grep -RIn "six destinations\|pet-tab\|pet=all\|?pet=\|Pet Health Tracker" README.md e2e/README.md docs/plan \
  | grep -v "07-petlog-redesign.md" | grep -v "GATE-"
```

**Rollback.** Documentation-only; revert the P5 commit. The product is unaffected.

---

## 6. Gate command reference (exact)

Run from `pet-health-react/`. `scripts/gate.sh` runs typecheck → lint → format check → Vitest → build
(which includes the size gate) → preview on **`PW_PORT`** → Playwright with `--workers=1`, and writes
`docs/build/evidence/gate-<n>.log` + `preview-<n>.log`. The preview port is passed explicitly so a
teammate's `pnpm e2e` (4173) or another gate (4273) cannot collide.

```bash
# 1. Per-phase gate (all checks, isolated port, evidence log)
GATE=8 PW_PORT=4281 bash scripts/gate.sh

# 2. Individual commands, in gate order
pnpm typecheck                     # tsc -b
pnpm lint                          # oxlint
pnpm format:check                  # oxfmt --check
pnpm test                          # vitest run (node + jsdom projects)
pnpm build                         # tsc -b && vite build && node scripts/check-size.mjs
pnpm size                          # re-run the gzip gate against dist/

# 3. Playwright on an isolated port, without gate.sh
PW_PORT=4281 PW_EXTERNAL_SERVER=1 pnpm preview --port 4281 --strictPort &
PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=4281 PW_EXTERNAL_SERVER=1 pnpm exec playwright test --workers=1
# focused subset:
PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=4281 PW_EXTERNAL_SERVER=1 \
  pnpm exec playwright test e2e/shell.spec.ts e2e/theme.spec.ts --workers=1

# 4. Screenshots (both themes, after the build)
GATE=petlog-11 SHOT_SIZES=1024,1440 PW_PORT=4281 PW_EXTERNAL_SERVER=1 \
  PLAYWRIGHT_BROWSERS_PATH=0 pnpm exec playwright test e2e/shots.spec.ts --grep @shots --workers=1
# output: docs/build/shots/petlog-11-<width>-<route>.png — inspect before the gate report
```

**Size gate limits** (`scripts/check-size.mjs`, unchanged): first load ≤ 200 kB gzip, every lazy route
≤ 90 kB, initial CSS ≤ 35 kB, forbidden shell markers (`react-day-picker`, `getCoreRowModel`,
`createColumnHelper`, `getSortedRowModel`, `cmdk`, `recharts`, `data-projection-id`) absent. If a webfont
is ever approved (decision 5), add a font line: `dist/assets/*.woff2` total ≤ 25 kB.

---

## 7. Definition of done — every phase

A phase is done only when **all** of the following are true, in addition to its own acceptance list:

1. `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build` (incl. size gate) and the
   Playwright suite pass via `scripts/gate.sh` on the isolated port.
2. No console error or page error in any spec (`e2e/support/fixtures.ts` guard).
3. Screenshots inspected at 1024 / 1440 (plus 1920 / 900 rail where the phase touches layout), **both
   themes** once P1 lands; no overflow, no clipped nav, no light-looking panel.
4. WhatsApp-free facts: the gate report quotes the log; numbers (kB, timings) are copied, not guessed.
5. `git status --porcelain -- src` shows only the files the phase lists (no drive-by edits).
6. Old strings/ids the phase retires are actually gone (`grep` evidence in the gate report).
7. The README/docs lines owned by the phase are updated in the same phase, so the repo never describes a
   shell it does not have.

**Manual demo script (P4/P5, mouse only).** Home → read the four counters → click a scoped pet in the
sidebar → walk the four sections with the top nav → switch pet while staying in the section → click the
active pet (returns to overview) → Home (clears scope) → All pets → add a pet (it becomes selected) →
edit/delete it → profile avatar → toggle theme (both themes) → sample household on (6 pets / 40 doses) →
sample household off → reset household.

---

## 8. Risks

| # | Risk | Why it bites here | Mitigation (owned by) |
| --- | --- | --- | --- |
| 8.1 | **Two addressing schemes coexist during migration** (`?pet=` and `/pets/:id/...`) | Half the app scoping by path and half by query is the classic source of “wrong pet's data” bugs and unreviewable tests | Remove `?pet=` in the *same* phase that adds the path scope (P2); delete `handoff.ts`; one pure scope function; a grep acceptance item |
| 8.2 | **E2E churn** — nearly every spec touches the shell | 16 specs, 2 support modules, ~60 selector references; a rushed rewrite hides real regressions behind selector edits | P2 updates `e2e/support/app.ts` first (single source of ids/routes), then specs file by file; every changed assertion is listed in the gate report; no `test.skip` allowed |
| 8.3 | **Budget creep from a display font** | The identity asks for a wordmark; “just one font” is how a 200 kB first load becomes 225 kB | Decision 5: system stack this cycle; a later subset is ≤ 25 kB woff2 with its own size-gate line, preload, `font-display: swap`, size-adjust fallback, and a deliberate `no-network.spec.ts` update |
| 8.4 | **Reload/deep-link scope loss** | If scope ever lives in memory/react state, a reload lands on the household view or the wrong pet | Screen state is derived from the path only (P2 acceptance); no scope persisted; e2e reload cases for every scoped route and for `/pets/:id/health` |
| 8.5 | **Profile/settings relocation** | The footer is the only way to Profile today; removing it can strand preferences, sample data and reset | `header-profile` with an accessible name and 40 px target, palette “Profile” entry as the second path; `/settings` still 404; first-run/reset e2e re-pointed; owner walkthrough step in P5 |
| 8.6 | **Mobile phase doubles layout work if the shell is not built with reusable pieces now** | Phase 2 (adaptive) will fork every screen unless the sections already have one body | §3.3: `AppointmentsSection` / `VaccinationsSection` / `RecordsSection` / `JournalSection` are shared by household + scoped routes; `PageHeading`, `StickyTable`, `SidebarPetList` are the single adaptation points. P2's file list is the budget for this |
| 8.7 | **A half-applied dark palette** (screens that still read light) | Missing tokens, inert vendor `dark:` branches and light-literal overlays are exactly how “dark mode” ships broken | §4 audit is exhaustive (literals + softs + opacities + vendor branches + `color-scheme`); contrast test blocks the gate; dark screenshots for Home, a section and the pet overview; P1 rollback rather than a partial theme |
| 8.8 | **Status colour regression in dark** (`text-primary-foreground` on red, low-contrast due-soon) | The due-soon pair is already 4.56:1 in light — the narrowest margin in the palette | `--status-on` token; contrast test asserts every status/soft/card/canvas pair in both themes |
| 8.9 | **Demo seed size vs boot/toggle time** | 160 rows through Dexie in one transaction on a school laptop | `createdAt` 1 s step keeps ordering deterministic; seed is one transaction; `preferences.spec.ts` measures the toggle; perf gate re-run in P4 |
| 8.10 | **Visible rename leaks into identifiers** | Renaming the DB, keys or event breaks every existing household and the `no-network` assertions | Decision C is enforced as a gate item: DB `pet-health`, `pet-health.*` keys, event name, package/repo names untouched; grep acceptance for `petlog` in storage identifiers |

---

## 9. Phase 2 (deferred, not built in this cycle) — adaptive / mobile

One page, for the owner to react to. **Nothing here is built in P1–P5.**

**Breakpoints.** `< 768` compact · `768–1023` medium · `≥ 1024` desktop (today's 1024 floor stays the
desktop guarantee, so P1–P5 must not regress it).

| Desktop element | Medium (768–1023) | Compact (<768) |
| --- | --- | --- |
| Pets sidebar (240/72) | 72 px rail of pet avatars (today's forced rail) — no labels | Off-canvas **drawer/sheet** opened from a pets button in the top bar; the selected pet's avatar labels the button |
| Five nav items | Same five items in one row, labels kept but tighter gap; Search becomes icon-only | **Open question** (below): scrollable top strip *or* a bottom tab bar of five items; Search becomes an icon next to the profile avatar |
| Profile avatar + theme toggle | Both stay top-right, 40 px targets | Both stay top-right; theme toggle may move into a menu if space fails |
| `PageHeading` | Same, action button may collapse to an icon button with a label tooltip | Heading wraps to two lines; the primary action becomes a floating action button or a sheet footer action |
| Sticky tables (pets, visits, doses, records) | Horizontal scroll with the identity column sticky (today's rule) | **Card lists**: one card per row (identity, status chip, date, one action); sorting via a sheet, filters via chips |
| Month calendar | Same calendar, narrower; below the table | Compact calendar (week strip + month sheet) or date chip opening a sheet |
| Journal 3 columns (filters · feed · editor) | Filters row collapsible; editor becomes a Sheet (today's <1280 rule) | **Single column**: filter chips + feed; editor and entry detail open in sheets |
| Dialogs (booking, forms, record) | Same dialogs, max-width capped | **Bottom sheets** with a drag handle and full-height forms |
| Density preference | Still spacing-only | Probably hidden (screen space does the same job) |

**Honest cost.** A second rendering mode roughly **doubles the layout surface**: every section needs a
compact composition, a medium variant and the desktop one, and each interaction needs a touch path
(no hover, no right-click, 44 px targets). It also adds a **device-width test matrix** — at minimum
390 × 844, 768 × 1024, 1024 × 768 in both themes, which is 6 screenshot/route combinations instead of 2,
plus touch-swipe and sheet-focus behaviour in Playwright (which has no native touch gestures). Realistic
estimate: comparable in size to the whole P2 phase, and it will reopen every e2e spec that measures
layout. It is cheap **only if** P2's section components, `PageHeading`, `StickyTable` and the pets list are
the single place each surface is composed (risk §8.6).

**Open questions for the owner.**
1. **Bottom tab bar vs scrollable top strip** for the five sections below 768 px. A bottom bar is the phone
   convention but it is a second navigation paradigm to learn; a scrollable strip keeps one model.
2. **Is an installable/offline PWA in scope?** Today the app is local-only with no service worker
   (`no-network.spec.ts` asserts zero registrations, 06 defers it). A PWA would add a manifest, icons,
   an install prompt and a cache-update story — an app-identity change, not a layout one.
3. Do compact users need **pet switching without opening the drawer** (e.g. a pet avatar in the top bar),
   or is the drawer the only selector?
4. Should the **theme** default to `system` on mobile (today's default) even though the desktop demo runs
   light?
5. Is **offline-first on mobile** a promise (“Wi-Fi off still works”) or just a consequence of local
   storage? It changes what the PWA answer must be.

---

### 9.1 Owner note — mobile gets its own design checkup (2026-12-02)

The adaptive layout is not to be implemented straight from this outline. Before any mobile code, it gets a
**design pass of its own**, in the same shape as the shell exploration: mockups reviewed by the owner, then
implementation.

- **Widths to render:** 390×844 (iPhone-class) as the primary, 360×800 as the floor, and 744×1133 for the
  tablet band. Dark theme on at least one frame per direction.
- **Screens that must be shown, not described:** pets list as a drawer/sheet, the five-item nav collapsed
  (bottom bar or scrollable strip — the open question in §8), a table becoming a card list (pets or
  vaccinations), the month calendar as an agenda, and the journal editor as a full-screen sheet.
- **Owner decision recorded here:** these checkups happen as a separate design round, after the desktop
  shell is finalised, and nothing mobile ships without them.

## 10. Open questions for the owner (this cycle)

None block P1–P3; they are recorded so the phases do not guess.

1. **Wordmark second colour** — the plan uses the brand accent (`#0E6B5F` light / `#57C7B6` dark). If the
   owner wants a different second colour, it is a token change, not a design rework.
2. **Mark geometry** — the plan assumes the *two-swoosh* mark (from the identity brief) and only requires
   that both tones stay legible in both themes. The final SVG is an owner-approved asset.
3. **`All pets` label** — the household table keeps the `/pets` route; the plan labels it “All pets” to
   distinguish it from the sidebar list. Rename freely.
4. **Demo owner contact details** — Daniel Ludwig ships with **empty** email/phone so the “untouched
   persona” restore keeps working. If the owner wants them filled, the restore rule needs a decision.
5. **Theme default** — `system` (plan) vs always `light` for the school demo. One token/one setting.

---

## Appendix · File → phase index

| Path | P1 | P2 | P3 | P4 | P5 |
| --- | :-: | :-: | :-: | :-: | :-: |
| `index.html`, `public/favicon.svg` | ● | | | | |
| `src/styles/tokens.css`, `src/index.css` | ● | | | | |
| `src/components/layout/{PetLogMark,Wordmark,ThemeToggle}.tsx` (new) | ● | | | | |
| `src/lib/theme.ts`, `src/lib/hooks/useTheme.ts` (new) | ● | | | | |
| `src/lib/rules/{types,settings}.ts`, `src/lib/db/settings.ts` | ● | | | | |
| `src/app/first-run-takeover.tsx`, `src/app/error-boundary.tsx` | ● | | | | |
| UI/app colour sweep (§4.1–4.3) | ● | | | | |
| `src/lib/__tests__/theme-tokens.test.ts` (new) | ● | | | | |
| `src/app/router.tsx`, `src/lib/shell.ts`, `src/lib/hooks/useScope.ts` | | ● | | | |
| `src/components/layout/**` (shell), `src/components/app/PageHeading.tsx` | | ● | | | |
| `src/components/app/{PetTabs,PageAction}.tsx`, `src/lib/pet-tabs.ts`, `src/lib/rules/handoff.ts` (deleted) | | ● | | | |
| `src/routes/home/**`, `src/routes/pets/**`, `src/routes/pets.$petId/**` | | ● | | | |
| `src/routes/*/…Section.tsx` (new shared sections) | | ● | | | |
| `src/lib/{palette,desktop/commands,schedule/query,records-table,pets-table}.ts` | | ● | | | |
| `src/routes/journal/journal-filters.ts`, `src/routes/not-found.tsx`, `ProfilePage.tsx` | | ● | | | |
| `e2e/support/app.ts` + all specs, `e2e/README.md` | | ● | | | |
| `src/lib/rules/demo-ownership.ts`, `src/lib/db/seed/demo.ts`, `constants.ts` | | | ● | | |
| `src/lib/db/__tests__/*` seed tests, `e2e/preferences.spec.ts` | | | ● | | |
| `e2e/shots.spec.ts`, `e2e/perf.spec.ts`, `docs/build/GATE-11.md` | | | | ● | |
| `docs/plan/{00,01,02,03,04,05,06}`, `docs/build/ACCEPTANCE.md`, `README.md`, `docs/build/GATE-12.md` | | | | | ● |

## 11. Owner decisions after the first review (queued behind repair round 2)

Recorded while t8/t10/t9 are in flight; both are sequenced **after** the repair completes because they
touch files the repair currently holds.

**Q1 — Owner address: ADD (owner, 2026-12-02).** The brief lists five owner attributes; the schema has
name/email/phone. Add `address` as an optional string:
- `ownerSchema` / `ownerDraftSchema` / `Owner` / `OwnerDraft` gain `address: string` (empty allowed).
- Dexie **v1 → v2** with an `upgrade()` backfilling `''` for existing rows; a migration fixture proves an
  old household keeps its owner and gains an empty address.
- Profile form gains the field (optional, 0–200 chars, trimmed).
- Demo persona Daniel Ludwig carries a plausible address so the sample shows the field.
- Tests: owner round-trip, profile form save, demo seed, migration fixture.
- `docs/plan/02` entity table updated; ACCEPTANCE notes the brief's five attributes are now complete.

**Q2 — Legacy `?pet=` links: REDIRECT (owner, 2026-12-02).** After `?pet=` stops being a scope, an old
bookmark must not silently show the wrong thing. A route loader redirects
`/<section>?pet=<id>` (and `/pets?pet=<id>`) to `/pets/<id>/<section>` with a 301-style replace;
unknown pet ids fall through to the household view with a notice rather than a 404.
