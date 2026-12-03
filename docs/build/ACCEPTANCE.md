# ACCEPTANCE — Pet Health Tracker / PetLog

> **Reading note.** This file holds **two acceptance records**. Release one (§1–§8 below) is the
> historical 2026-11-25 acceptance of the pre-PetLog shell and is kept as the gate record; its shell,
> theme and records statements are superseded. The current record for the delivered **PetLog** build is
> **v2** at [§9](#9--v2--petlog-shell-identity-and-theme-2026-12-03). Where they differ, v2 wins.

| | |
| --- | --- |
| Verdict | **PASS — release one accepted** (historical; PetLog v2 is §9) |
| Date | 2026-11-25 (Asia/Manila) |
| Signed by | qa-reviewer (final acceptance, t8; amended for the owner-requested shortcut removal, t15) |
| Frozen tree | `pet-health-react/` at GATE-7; product code unchanged after that gate |
| Final gate | [`GATE-7.md`](./GATE-7.md) · log [`evidence/gate-7.log`](./evidence/gate-7.log) · literal acceptance sequence [`evidence/final-acceptance.log`](./evidence/final-acceptance.log) |
| Milestone gates | [`GATE-1.md`](./GATE-1.md) (M1) · [`GATE-3.md`](./GATE-3.md) (M2+M3) · [`GATE-5.md`](./GATE-5.md) (M5 freeze) · [`GATE-6.md`](./GATE-6.md) (post-polish) · [`GATE-7.md`](./GATE-7.md) (shortcut-free final) |
| Owner change | **Keyboard shortcuts were removed at the owner's request** (t14); the command palette remains, opened by the header **Search** button. The shell is mouse-first and the layout is full-width (t14). |

This document is enough for someone else to run, verify and demo release one. The approved scope is
[`docs/plan/00-PLAN.md`](../plan/00-PLAN.md); the milestone contract is
[`06-build-plan.md`](../plan/06-build-plan.md).

## 1 · What shipped

**The product** — a desktop-first, local-only rebuild of the Flutter Pet Health Tracker: one household,
several pets, vaccinations with R1 due status, vet appointments with the R3 state machine, correctable
clinical notes (R5 as amended), a shared journal with 3 s Undo, profile/preferences, first-run onboarding and an
opt-in sample household. No accounts, no server, no network: the data lives in this browser's
IndexedDB on this laptop, and the app never calls another origin (verified below).

**Routes (all deep-linkable, reload-safe)**

| Route | What it is |
| --- | --- |
| `/` | Desktop dashboard: greeting, quick log, four counters (pets / overdue / due soon / visits this week), pets list, needs-attention rail, next visit, recent journal; first-run takeover is a mode of this route |
| `/pets` | Sortable/filterable household table (TanStack v9 in the route chunk), add/edit/delete with R9 validation |
| `/pets/:petId/:tab?` | Pet detail: header + due chip, ABOUT, DUE AT A GLANCE, five path-addressable tabs (Overview / Vaccinations / Records / Appointments / Journal), context rail |
| `/appointments` | Upcoming/Past segmented table, lazy month calendar (`?view=calendar&day=`), booking, complete / cancel-with-reason / no-show / atomic reschedule |
| `/vaccinations` | Household dose table with per-dose R1 status, superseded history rows, status/pet/vaccine filters, add-dose with catalog prefill |
| `/records` | Read-only household clinical history; add-only dialog; no edit/delete affordance anywhere |
| `/journal` | Three columns ≥1280 (filters · day-grouped feed · inline editor), feed + Sheet below; create/edit/delete with 3 s Undo; URL filters |
| `/profile` | Owner, pets summary, preferences (window/units/density), sample-data toggle, reset household, version |
| `*` | In-shell 404 (including `/settings`, which is not a route; Settings lives in Profile) |

**Shell** — 240 px sidebar / 72 px forced rail below 1024 (expand-on-demand 1024–1279), 64/56 px sticky
header, one scroll container, six Lucide destinations + pinned Profile footer, visible focus,
reduced-motion support, no webfonts. Full-width layout: header and content span the main column with a
single 24 px gutter (16 px <1024), no max-width or centred dead margins. Mouse-first: a single-press
header **Search** opens the command palette, the rail toggle lives in the sidebar brand row, and
navigation/create/Profile are clicks. **No global keyboard shortcuts** (removed at the owner's request,
t14); nothing advertises them and the negative spec proves the old keys are inert.

**Data layer** — Dexie 4 database `pet-health` (seven stores with the 02 §4 indexes and unique
constraints), one repository per entity, Zod mirrors of the DDL checks, Dexie live queries so every
write refreshes every mounted surface (R10), settings/density in `localStorage`, `navigator.storage.persist()`
at boot with a blocking storage-failure screen.

**Rules R1–R10** — pure `src/lib/rules` (no React/Dexie/clock): R1 newest-dose due status, R2 settings
and unit conversion, R3 appointment state machine, R4 one local calendar day, R5 correctable notes,
R6 journal edits/undo, R7 exact-id demo ownership, R8 reset semantics, R9 pet validation, R10 one write
path + hand-off. 128 rule tests + 42 repository integration tests.

**Desktop additions** — five Musts are green and F4 is superseded by the owner-requested shortcut
removal (its click-path equivalents are tested); of the Shoulds,
**F7** and **F9** ship, while **F8** (`?` shortcut sheet) was removed together with the other shortcuts
(see §3). Four Magic UI components are vendored and in use: **Progressive Blur** (header edge),
**Number Ticker** (four dashboard counters), **Animated List** (journal append), **Dot Pattern**
(first-run backdrop). The wider catalogue's Shine Border / Scroll Progress / Glare Hover were not
needed; 06's four-component shortlist allows that.

## 2 · Final verification (run on the frozen tree)

The task's acceptance sequence was run verbatim and saved in
[`evidence/final-acceptance.log`](./evidence/final-acceptance.log):

```bash
cd pet-health-react
pnpm install --frozen-lockfile   # up to date; supply-chain policy passes
pnpm typecheck                   # exit 0
pnpm lint                        # 0 warnings, 0 errors
pnpm exec vitest run             # 57 files / 397 tests passed
pnpm build                       # tsc + vite + size gate: exit 0
node scripts/check-size.mjs      # repeated size gate: PASS
pnpm e2e                         # Chromium, 67/67, 0 console errors, 0 skipped
```

| Gate | Result |
| --- | --- |
| First load (eager shell + `/`) | **172.8 kB** / 200 kB |
| Largest lazy chunk | 24.3 / 90 kB |
| `/pets` · `/pets/:petId/:tab?` · `/profile` | 13.4 · 6.9 · 6.9 kB (limit 90) |
| Calendar chunk | 20.1 / 45 kB |
| Initial CSS | 15.4 / 35 kB |
| Eager chunk scan (table/calendar/palette/chart/motion) | clean |
| LCP · DOM · route swap · long tasks | 32 ms · 255 · 13.1 ms · none |
| Reduced motion · two tabs · service worker | pass · pass · none |

The 24.3 kB “largest lazy chunk” is the shared zod/write-helper graph used by the forms; the largest
route chunk is `/pets` at 13.4 kB.

## 3 · Must / Should audit (00-PLAN §3, 05 register, 06 §2 M5)

### Must — green, with F4 superseded by the owner's shortcut removal

| Item | Status | Evidence |
| --- | --- | --- |
| **F1 Dashboard overview** — four counters (pets, overdue, due soon, visits this week) + needs-attention rail; each counter drills into its filtered list | **PASS** | `e2e/dashboard.spec.ts › counters match the rules…` (3/1/1/1 from seeded R1/R4 data; overdue → `/vaccinations?status=overdue`); attention rows + next visit asserted; Vitest `desktop-attention` |
| **F2 Sidebar attention counts** — overdue + due-soon doses (Vaccinations) and today's visits (Appointments), visible from every route, tooltip split, zeros hidden | **PASS** | `dashboard.spec.ts › sidebar badges split…` (count 2, title “1 overdue · 1 due soon”; today = 1) + `badges hide when nothing needs attention`; rail counter covered by GATE-6 screenshots |
| **F3 Command palette** — navigate, find a pet/record/note/visit, run every create command, 8 per group | **PASS** | `dashboard.spec.ts`: click **header Search** → search Bella → Enter → pet page; all five create commands open their dialogs; every group ≤8; Escape closes; lazy 3.6 kB chunk; recents group `command-group-recent` |
| **F4 Keyboard-first flow** — originally ⌘1–6/⌘K/⌘N/⌘B/⌘,/Esc | **SUPERSEDED by owner request** | t14 removed every global shortcut at the owner's request; the equivalent paths are click affordances: sidebar items, header Search for the palette, header primary action/empty-state buttons for create, the sidebar brand-row toggle for the rail, the Profile footer. `shell.spec.ts`, `dashboard.spec.ts` and `layout.spec.ts` are mouse-only; `no-shortcuts.spec.ts` asserts ⌘K/⌘1–6/⌘N/⌘B/⌘,/`?`/plain keys do nothing. Visible focus and in-widget keyboard (typing, dialog Tab/Enter, table rows) remain |
| **F5 Sortable/filterable tables** — pets, appointments, vaccinations (data table), records (plain sorted table) | **PASS** | `pets.spec.ts` (sort + species/due/pet/search filters), `schedule.spec.ts` (status/pet/vaccine filters, 5-column sort), records sort/filter; Vitest comparators (`pets-table` 17, `records-table` 12, schedule read models) |
| **F6 Views survive reload** — sort, filters, selected calendar day in the URL | **PASS** | `pets.spec.ts › sort and filters live in the URL…`, `schedule.spec.ts` status/pet/sort + calendar `?view=calendar&day=` reload; Vitest parse/serialise suites |

### Should — F7/F9 green; F8 removed by owner request

| Item | Status | Evidence |
| --- | --- | --- |
| **F7 Row quick actions** — act on a row without leaving the list | **PASS** | Pets rows: `pet-edit-<id>` / `pet-delete-<id>` (covered by the CRUD e2e); Appointments rows: `appointment-actions-<id>` → complete/cancel/no-show/reschedule dialog (covered by the schedule e2e); Vaccinations rows: `vaccination-add-dose-<id>`. Delivered as visible row actions rather than a hover-only menu; same handlers as the M3 dialog |
| **F8 `?` shortcut sheet** | **REMOVED by owner request** | t14 deleted the global shortcut layer and the sheet itself; `no-shortcuts.spec.ts` proves `?`/Shift+? are inert. The palette is still reachable from the header **Search** button |
| **F9 Palette recents** | **PASS** | Empty palette shows `command-group-recent` with the last five destinations/pets, stale ids pruned; Vitest `palette.test.ts › palette recents (05 F9)` |

### Milestone gates (06 §2)

| Gate | Verdict | Report |
| --- | --- | --- |
| M1 · Foundation | PASS | [GATE-1](./GATE-1.md) |
| M2 · Pets & records | PASS | [GATE-3](./GATE-3.md) |
| M3 · Vaccinations & appointments | PASS | [GATE-3](./GATE-3.md) |
| M4 · Journal, profile, onboarding | PASS (M4 gate evidence in its owner report; regression-covered in GATE-5/6) | [GATE-5](./GATE-5.md) §5 |
| M5 · Desktop extras + performance | PASS | [GATE-5](./GATE-5.md), re-run as [GATE-6](./GATE-6.md) |
| Final acceptance (post-polish) | PASS | [GATE-6](./GATE-6.md) |
| Final acceptance after shortcut removal + full-width layout | PASS | [GATE-7](./GATE-7.md) |

### Parity floor (02 §1, rules R1–R10)

Every Flutter surface keeps its screen/action/rule: dashboard/home, pets, pet detail, pet form,
clinical records (correctable; R5 as amended), vaccinations, appointments + actions + calendar, journal, profile/
settings, first-run/welcome, sample household, about/version. The rules are the §4 port:
R1 newest dose, R2 settings/lb, R3 state machine, R4 local day, R5 correctable notes, R6 journal, R7 demo
ids, R8 reset, R9 pet validation, R10 live refresh/hand-off. Evidence: `src/lib/rules` + `src/lib/db/__tests__`
(128 + 42 tests inside the 397) and the milestone gate reports.

## 4 · Release-one exclusions verified

Verified by source/dependency greps, the built output, and a dedicated runtime audit
(`e2e/no-network.spec.ts`, part of GATE-7): across all seven routes and an open palette, the app makes
**no request outside its own origin**.

| Exclusion | Verified how | Result |
| --- | --- | --- |
| **Photos** | no `photo` field in the data model; no file input, `<img>`, `FileReader`/`createObjectURL`; `PetAvatar` = species paw + initial, profile/sidebar = initials avatar; runtime audit counts `<img>` = 0 | PASS |
| **CSV export** | no CSV code/string anywhere; no export button | PASS |
| **Charting** | no chart dependency (`recharts` etc. absent from package.json); no chart chunk in `dist`; eager-shell scan clean | PASS |
| **Service worker** | no `serviceWorker.register` anywhere; runtime audit: 0 registrations | PASS |
| **Auth** | no login/sign-in/token/session-code; one household, no users (the only “login” string is the first-run copy “not a login”) | PASS |
| **Server calls** | no `fetch(`, `axios`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon` in `src`; runtime audit sees only same-origin requests, no external anchors, no cookies | PASS |
| **Webfonts** | system font stack, no `@font-face`, no font/image files in `dist` (only `favicon.svg`); `document.fonts.size` = 0 | PASS |
| **Storage scope** | runtime audit: cookies empty, only `pet-health.*` localStorage keys, only the `pet-health` IndexedDB | PASS |
| **Also out per plan** | dark mode (tokens are light-only, no toggle), mobile layout (desktop-first; forced rail <1024 is the phone-free floor), browser notifications, bulk actions, multi-window, column visibility, split view, Insights, print summary, JSON backup (F17), hosting | PASS — no code/deps for any of them |

## 5 · Visual fixes and the owner-requested shell change

### 5a · Polish fixes after the M5 freeze

Three defects found by the captain in the M5 screenshots were fixed and verified **by looking at the
re-captured screenshots**, not only by the suite:

| Defect | Fixed in | Before (evidence) | After (evidence) |
| --- | --- | --- | --- |
| Dashboard left-column void under “Next visit” (that card was later removed by plan 11); duplicated “Pets · 3 pets” | t11 (desktop-dev) | `shots/m5-1440-dashboard.png`, `shots/m5-1024-dashboard.png` | `shots/m6-1440-dashboard.png`, `shots/m6-1024-dashboard.png` (+ `shots/polish-1280-dashboard.png`) |
| `/journal` showed two primary “Log entry” buttons | t12 (journal-dev) | `shots/m5-1440-journal.png`, `shots/m5-1024-journal.png` | `shots/m6-1440-journal.png`, `shots/m6-1024-journal.png` |
| Pets pinned identity column painted an opaque band at rest | t13 (pets-dev) | `shots/m5-1440-pets.png`, `shots/m5-1024-pets.png` | `shots/m6-1440-pets.png`, `shots/m6-1024-pets.png` |

Re-checked at 1440 and 1024: the void is gone and the heading reads “Pets [3]”; the journal has a single
“+ Log entry”; the pets identity column blends with the paper at rest. No regression to specs or the
200 kB budget (GATE-6: 62/62 e2e, first load 174.4 kB). Those `m5-*` → `m6-*` shots remain the
before/after record for the polish.

### 5b · Shortcuts removed and full-width layout (t14, owner request)

The owner asked for the shortcuts to be gone completely and for content to use the full width:

- the shortcut layer, shortcut sheet, Kbd affordances and every visible key hint were **deleted**;
  ⌘K/⌘1–6/⌘N/⌘B/⌘,/`?` and the plain-key aliases are inert (negative spec `no-shortcuts.spec.ts`);
- the command palette remains, opened by the header **Search** button; its internal arrow/Enter/Escape
  behaviour is unchanged and tested;
- the shell is full-width (one 24 px gutter, 16 px <1024, no centred max-width); the rail toggle moved
  into the sidebar brand row (visible air both sides when expanded, centred with the brand in the rail,
  absent in the forced <1024 rail);
- `edge-{1440,1024}-{dashboard,pets,appointments,journal}.png` were re-captured from the frozen build
  and inspected: title/cards share the 24 px gutter, the toggle sits inside the sidebar with air on
  both sides, the rail shows no orphan toggle, cards/table reach viewport−24 and there are no centred
  dead margins. `layout.spec.ts` asserts the same geometry at 1440/1280/1024 (0 px overflow) and that
  the forced rail hides the toggle.

Final numbers after this change: **172.8 kB** first load, 15.4 kB CSS, 67/67 e2e, 397 Vitest tests
([GATE-7](./GATE-7.md)). The final screenshot set is
`docs/build/shots/m7-{1440,1024,900}-{dashboard,pets,appointments,journal}.png` plus the eight
`edge-*` full-width shots.

### 5c · Doses can be corrected (owner decision A + C, 2026-11-27)

A misclicked vaccine or date was permanent, because the repository only exposed `appendVaccination`.
The owner approved corrections, and this is what shipped:

- **Correct in place** — every `/vaccinations` row (and the pet-detail Vaccinations tab) has an
  **Edit** action. The dialog opens prefilled ("Edit vaccination" / "Save changes") and the row keeps its
  `id` and `createdAt`, so an edit cannot reorder the R1 tie-break by accident. The same draft schema
  that guards creation re-validates the edit; a date change re-derives the next-due date instead of
  keeping a stale one that would fail validation.
- **Delete with a confirm** — "Delete dose" arms to "Delete permanently?" before it removes the row.
  Both surfaces announce the result.
- **Undo after recording** — a newly saved dose raises the same three-second toast-with-Undo the
  journal uses (`vaccination-undo`), so the common accident is recoverable without opening a dialog.

Evidence: `vaccination-correction.test.ts` (correcting a typo flips the pet from *overdue* to *up to
date* through R1; a rejected edit leaves the stored row untouched; delete empties the history),
`vaccinations-page.test.tsx` (prefilled edit, two-click delete, Undo) and
`schedule.spec.ts › a misclicked dose can be corrected, deleted, and undone after recording`
(end-to-end on the real build).

**Honest limitation:** corrections rewrite history — there is no audit trail and no "voided" state, a
deliberate choice for a single-household notebook (option B was declined). R5 still governs clinical records (correctable, never bulk-wiped).

Final numbers after this change: **172.5 kB** first load, 15.4 kB CSS, 68/68 e2e, 403 Vitest tests.

### 5d · Clinical notes can be corrected (owner decision C, 2026-11-27)

Health records were the last entity that still forbade corrections, so a misclicked diagnosis could never be fixed. The
owner chose full parity with vaccinations, accepting that **corrections rewrite history**:

- `health_record` now exposes `listHealthRecordsForPet`, `appendHealthRecord`, `updateHealthRecord` and
  `deleteHealthRecord`; the export-surface test asserts exactly that list, and still forbids any bulk
  wipe (`clearHealthRecords` and friends).
- **R5 was amended**, not quietly dropped: a note still requires a condition or a diagnosis, an edit
  re-runs the same draft rule, and deleting a pet still cascades to its notes. `docs/plan/02` and the
  build plan carry the new wording.
- The records table has an **Edit** action per row; the dialog prefills from the stored note, saving
  replaces it in place (same `id` and `createdAt`, so its place in the history is stable), and delete
  arms to *"Delete permanently?"* before removing anything.

Evidence: `health-record-correction.test.ts` (a correction keeps `id`/`createdAt` and replaces the
diagnosis; an edit that fails the draft rule leaves the stored row untouched; deleting one note leaves
the pet and its other notes intact), `health-records-surface.test.ts` (surface + no bulk wipe),
`seed-and-household.test.ts`, `pets.spec.ts › records can be added and corrected from the household
list` and `records.spec.ts › a note can be recorded, corrected in place, and deleted after a confirm`.

**Honest limitation:** no audit trail and no "voided" state — the corrected text replaces the original.
That is the trade the owner chose over the no-corrections rule.

Final numbers after this change: **172.5 kB** first load, 69/69 e2e, 406 Vitest tests.

### 5e · Owner address (owner decision Q1, 2026-12-02)

The brief lists five owner attributes; the Release-one schema only stored three (name, email, phone).
The owner approved adding the address, and this is what shipped:

- **Schema, end to end** — `Owner`, `OwnerDraft`, `ownerSchema` and `ownerDraftSchema` carry
  `address: string`: optional free text, trimmed, 0–200 characters, empty allowed. A name-only edit
  keeps the stored address, exactly like email and phone.
- **Dexie v1 → v2** — the database moves to **version 2** with an `upgrade()` that backfills
  `address: ''` on the existing owner row. No store or index changes, so an existing household opens
  with its name/email/phone and every pet/visit/note/journal row untouched; a migration fixture seeds
  a raw v1-shaped owner and proves the row survives the upgrade.
- **Profile** — the edit dialog has an optional **Address** field, and the owner card shows the value
  with an “Add an address” affordance when it is empty (matching email/phone).
- **Demo persona** — Daniel Ludwig now ships with `18 Rosario Street, Barangay Poblacion, Makati City
  1210`. Clearing the sample household still restores the placeholder exactly (the “untouched persona”
  check compares all three contact fields, so a user edit to any of them is kept).

Evidence: `owner-address.test.ts` (round-trip, trim, empty allowed, >200 rejected, boot default),
`owner-migration.test.ts` (v1 owner → v2 with `address: ''` and name/email/phone intact; a stored
address survives reopening), `profile-page.test.tsx` (address saves and renders live; name-only edit
keeps it), `OwnerFormDialog.test.tsx`, `demo-seed.test.ts`, and
`preferences.spec.ts › owner name and address edits persist across reload`.

**Honest limitation:** a grandfathered v1 household gets an empty address, not a guessed one; the
field is plain free text (no structured country/postcode parsing) — the notebook only ever displays
and stores it. The brief's five owner attributes (name, email, phone, address and the single household
profile those fields live on) are now complete.

## 6 · Demo script — from a fresh build

```bash
cd pet-health-react
pnpm install
pnpm build                 # ends with the size gate table (all PASS)
pnpm preview --port 4173   # serve the production build
```

Then open **http://127.0.0.1:4173** in **Chrome** at **1440×900**, zoom 100%. You can turn Wi-Fi off —
the build is served from localhost and the app makes no external requests.

1. **First run** (fresh browser profile): the takeover asks for your name and first pet, or
   **“Or start with the sample household”** → Bella and Miso appear with an overdue rabies dose and a
   due-soon FeLV dose. (A one-click demo path; the sample data can be turned off later without touching
   your own rows.)
2. **Dashboard** — read the counters aloud: 3 pets, 1 overdue, 1 due soon, 1 visit this week. Click
   **1 overdue** → the filtered vaccination table shows the rabies dose. Back, then open **Needs
   attention → Review** on Miso → filtered to that pet.
3. **Pet detail** — click **Bella** → Overview shows next visit and last visit; walk the tabs
   Vaccinations / Records / Appointments / Journal (each is a deep link; reload keeps the tab).
4. **Book and close a visit** — `/appointments` → **Book visit** (pet, clinic, purpose, date, time) →
   Manage → **Mark completed**; the row moves to Past and is read-only. Try **Mark no-show** on a future
   visit (blocked until the scheduled time).
5. **Quick log + Undo** — on the dashboard, Quick log → **Walk**; the entry appears in Recent journal
   with a 3 s **Undo** toast; press Undo to remove it.
6. **Journal** — `/journal`, filter by pet/kind; log an entry in the inline editor (or the Sheet below
   1280), edit its time and watch it move day sections; delete and Undo from the toast.
7. **Sort survives reload** — `/vaccinations`, sort by Next due, choose status Overdue; copy the URL,
   reload — the same filtered, sorted view returns.
8. **Mouse paths + palette** — click the header **Search** button, type “Bella” and click the pet
   result (or use the Create group to open a create dialog); close it and click sidebar destinations;
   toggle the rail with the arrow button in the sidebar brand row. There are no keyboard shortcuts by
   owner request; the old keys do nothing.
9. **Settings** — `/profile`: change Density to Compact → table/journal rows tighten (spacing only);
   switch Weight units kg→lb → 12.4 kg reads 27.3 lb; toggle **Sample data** off → only your rows remain.
10. **Finish on the size gate** — show the end of `pnpm build` (172.8/200 kB first load, 15.4/35 kB CSS,
    all lazy chunks ≤20.1/90, 67/67 e2e) and the Wi-Fi-off/local-only claim.

Reset between demos: **Profile → Reset household** (optionally “Also forget my name and details”) returns
to the Welcome takeover. Dev (`:5173`) and preview (`:4173`) are **different origins with different
databases** — always demo from one URL, never `file://`.

## 7 · Known limitations

- **Chromium is the tested browser.** Playwright is Chromium-only; Safari/Firefox are untested and the
  demo runs in Chrome (plan risk R6). No polyfills are claimed.
- **Local-only by design.** One household per browser origin; clearing site data or a browser profile
  deletes the household. `navigator.storage.persist()` is requested at boot, and a blocked storage
  environment gets a blocking error screen rather than a silent fallback.
- **No export/backup in release one.** CSV was dropped and F17 JSON backup is deferred to v1.1 (the
  data layer is designed for it; the UI is not built).
- **No hosting / no service worker.** The deliverable is `pnpm build && pnpm preview`; `file://` is
  rejected. A hosted PWA is a later decision.
- **No keyboard shortcuts (owner request).** The former global shortcuts were removed completely in
  t14; navigation, create, the palette (header Search), the rail toggle and Profile are mouse paths.
  Typing, dialog Tab/Enter and in-widget table/palette keys still work, but no global key is bound and
  no shortcut hints are shown.
- **No photos, no dark mode, no mobile redesign.** Every pet uses a species paw/initial placeholder;
  the theme is light-only; below 1024 the app shows the forced 72 px rail (desktop floor), not a phone UI.
- **Desktop-first density.** Density changes spacing only, never type size; it is a profile preference.
- **Native date/time inputs follow the browser locale** (e.g. a US profile shows `11/25/2026` and
  `01:10 PM` in the controls); display dates elsewhere use `Intl` per 02.
- **R9 DOB boundary deviation.** The port accepts exactly `today − 40 years` inclusive; the Flutter
  source used 1 January of `today.year − 40`. This is the deliberate deviation recorded in the rules
  task and 06; it is a one-line change if Flutter-exact parity is ever required.
- **First-run gating.** The takeover shows while the household has no pets and the owner is unnamed
  (or a reset was requested in this tab); a named, pet-less household is not re-onboarded on a normal
  reload. Reset always requests the takeover.
- **In-app “toasts” are a ~2 kB local store**, not Sonner, to protect the 200 kB first-load budget; the
  accessible contract (polite status, Undo button, 3 s dwell) is kept.
- **Dependency hygiene nits** (non-user-facing): `@tanstack/react-virtual` and the `shadcn` CLI package
  are declared but not imported by `src`; `cn` supplies the class-name helper instead of
  `clsx`/`tailwind-merge`. None affects the build, budgets or behaviour.

## 8 · Evidence index

| Artefact | Path |
| --- | --- |
| Final gate report | [`GATE-7.md`](./GATE-7.md) (supersedes GATE-6 numbers after t14) |
| Milestone gate reports | [`GATE-1.md`](./GATE-1.md), [`GATE-3.md`](./GATE-3.md), [`GATE-5.md`](./GATE-5.md) |
| Command logs | [`evidence/gate-1.log`](./evidence/gate-1.log), `gate-3.log`, `gate-5.log`, `gate-6.log`, `gate-7.log`, [`evidence/final-acceptance.log`](./evidence/final-acceptance.log), `preview-3.log`, `preview-5.log` |
| Final screenshots | `shots/m7-{1440,1024,900}-{dashboard,pets,appointments,journal}.png` (final) · `shots/edge-{1440,1024}-{dashboard,pets,appointments,journal}.png` (full-width layout) |
| Before-fix screenshots | `shots/m5-*` (dashboard void/duplicate heading, duplicate Log entry, sticky seam), `shots/polish-*` (supplementary) |
| E2E suite | `e2e/` — 14 specs, 67 tests, mouse-only; `no-shortcuts.spec.ts` is the negative shortcut guard and `layout.spec.ts` the full-width geometry check; `e2e/README.md` documents the conventions |
| Gate runner | `scripts/gate.sh` (`GATE=<n> bash scripts/gate.sh`) |

**Acceptance decision: PASS.** Every Must and Should item is evidenced green, every milestone gate
passed, the release-one exclusions are verified in source, built output and a runtime network audit, and
the three post-freeze visual defects are fixed and visually verified. The only open items are the
documented limitations above and the deferred v1.1 features named in `00-PLAN.md`.

> **This section is release-one history.** The delivered product is **PetLog**; the current acceptance
> record is **v2** at the end of this document (§9). Release one's shell/theme/records statements are
> superseded by v2 (pets-only sidebar + nav 02 band, dark theme, path-scoped sections, the R5
> amendment) and are kept only as the historical gate record.

---

## 9 · v2 — PetLog shell, identity and theme (2026-12-03)

| | |
| --- | --- |
| Verdict | **PASS — PetLog delivery accepted** |
| Date | 2026-12-03 (Asia/Manila) |
| Signed by | verifier (final gate t31; Home rounds, see the gate reports) · reviewer (delivery re-read t32) · this Home docs refresh |
| Frozen tree | `pet-health-react/` after t5–t31 plus the plan-09 section page head and the plan-11/12 Home work (composition, dead-code cleanup, calendar, shared-calendar pointer fix); no `src/**` change in this docs pass |
| Final gate | **current full gate (Home round, build 23:32:18): 552 Vitest (71 files) · 125/125 Playwright (Chromium, 22 specs) · 187.4 kB first load (200) · 17.1 kB CSS (35)** |
| Gate reports | [`GATE-t5`](./GATE-t5.md) · [`GATE-t10`](./GATE-t10.md) · [`GATE-t12`](./GATE-t12.md) · [`verify-t3`](./evidence/verify-t3-report.md) · [`verify-t8`](./evidence/verify-t8-report.md) · [`verify-t21`](./evidence/verify-t21-report.md) · [`verify-t24`](./evidence/verify-t24-report.md) · [`verify-t28`](./evidence/verify-t28-report.md) · [`verify-t31`](./evidence/verify-t31-report.md) · [`t18`](./evidence/t18-report.md) (plan 11) · [`t21`](./evidence/t21-report.md) (Home calendar) · [`t30`](./evidence/t30-report.md) (calendar pointers) |
| Independent review | [`review-t9`](./evidence/review-t9-report.md) (t4 closed) · [`review-t26`](./evidence/review-t26-report.md) (delivery) · [`review-t29`](./evidence/review-t29-report.md) (strip delta; MERGE-01 raised) · t32 (this record) |

### 9.1 · What shipped since release one

- **PetLog identity + raster mark.** The visible product is **PetLog**; internal data identifiers are unchanged (`pet-health` IndexedDB, `pet-health.*` storage keys, package/repo). The owner's two-swoosh artwork ships as `favicon-32.png`, `apple-touch-icon.png`, `icon-192.png` and `icon-512.png` (rounded corners masked); `PetLogMark` paints the 192 px export, the wordmark sits in the sidebar brand row, and there is **exactly one mark** in the shell (the band draws no logo). See [07](../plan/07-petlog-redesign.md) and the README identity section.
- **Dark theme + pre-paint script.** A second palette in `src/styles/tokens.css` (`:root.dark`), applied by the inline pre-paint script before the first frame (no flash) and the header tri-state toggle (system → light → dark; `pet-health.theme.v1`). The whole app — band, sidebar, cards, calendar, tables, chips — was captured in both themes; no light surface survives in dark.
- **nav 02 · Weight & Air band + D1 Quiet sidebar + KPI Home.** One **76 px** band with **no visible page title and no icons** in the section nav ([02 design notes](../design/nav/02-weight-air/NOTES.md)): the leading **sidebar toggle** (34 px, `aria-expanded` + `aria-controls="pets-sidebar"`; absent below 1024) + a 1×24 hairline rule, then the **scope line** — `Household · N pets` on household routes, or the **breadcrumb** `Household › Bella` on pet paths (the `Household` half is a link home; full at ≥1280, degraded to the plain `Household` link at 1024, hidden below 1024). Then **five text links on every route**: the **first slot is scope-relative** (`Home` at household level, `Overview` inside a pet), and the current item is **16/700 ink + a 6 px accent dot** (15/700 at 1024), siblings 13/500 muted (12/500 at 1024); hover is ink only and **no state paints a fill, underline, 2 px rule or caret**. The right cluster is **Search / theme / avatar only** (Search icon 36 px; label ≥1440). The route's one `h1` is `page-title`: the visible V1 section head on the four section pages ([plan 09](../plan/09-section-page-head.md)), visually hidden on the heading-free routes; the pet descriptor lives in the **About card** (Owner, Born, **Species**, **Breed**, Age, Sex, Microchip; breed falls back to “Not recorded”). The sidebar is **pets-only** (brand row, `PETS`, All pets + count, 52 px pet rows with status right-aligned in tabular figures, Add pet under the last row; 280 px ≥1280 / 248 px 1024–1279 / 72 px rail) and selection is **700 weight + a 2 px accent avatar ring — no fill**. Home is the flat KPI strip with **overline labels** over the plan-11/12 composition — **Next appointments + Calendar** (both 280 px; the calendar marks the month's visit days and a day click deep-links to the filtered `/appointments?day=…`) and **Needs attention + Recent journal** (natural, 186 px) — with the logging habit as one caption line on the calendar card and **no chart on Home**. The vaccinations table has **one Manage action per row** (Edit this dose / Add a dose); the palette opens from header Search and shows focus through the caret + accent search glyph.
- **Home composition + Home calendar (plan 11 implemented; plan 12 is the documentation reference).** Below the greeting row and the KPI strip, Home is two content rows, and the written record matches the delivered code exactly ([plan 11](../plan/11-home-composition.md) marked implemented; Flutter comparison reference [plan 12](../plan/12-flutter-parity.md)):
  - **Row 1 — Next appointments (wide) + Calendar (narrow), pinned 280 px.** `NextAppointmentsCard` shows at most **4** upcoming visits, soonest first, columns `When · Pet · Status`, with the full count in the header chip, `All appointments` as the header link and the `No upcoming visits` + `Book visit` empty state; the rows come from the dashboard's already-loaded appointments via `buildUpcomingAppointments` (no second query). `HomeCalendarCard` wraps the **same shared `AppointmentCalendar` the Appointments page uses** (one implementation; the optional `compact` prop is the only difference): the visible month's scheduled-visit days are marked (fixture **6**: 04–09 Dec; demo **6**: 05, 07, 10, 14, 19, 24 Dec), the header carries the count chip, a day click deep-links to `/appointments?day=YYYY-MM-DD` (fixture `2026-12-04` → one filtered row; Back restores Home unchanged), and month arrows work by real pointer and keyboard. The **logging habit is one caption line** on that card (`6 entries · 6 this week` fixture; `60 entries · 14 this week` demo) from the existing `buildLoggingRhythm`; `LoggingRhythmCard` and the chart are gone.
  - **Row 2 — Needs attention (wide) + Recent journal (narrow), natural height.** Measured **186 px** at 1440 with the journal card stretched to the row (Home-round fixture); the attention rail keeps its live dose list and `View all vaccinations`, the journal its 3–6 rows by breakpoint and `View all`.
  - **Measured and removed.** Row 1 is **280.0 px on both cards** with equal tops/bottoms at 1440 light/dark and 1280 (Δ 0); row 2 is natural (186 px at 1440 and 167 px at 1280 in the Home-round fixture; the demo household's longer lists make it 320 px). Below 1200 the rows collapse and the calendar + Recent journal hide, while Next appointments + Needs attention stay; no document overflow at 1440/1280/1024. The due forecast and the Next visit card are **deleted, not hidden** (`DueForecastCard`, `NextVisit`, `buildDueForecast`, `nextVisitDay`), and no `due-forecast` / `forecast-bar-*` / `logging-rhythm` / `next-visit` node exists; `svg[role="img"]` on Home is **0**.
  - **Evidence.** Reports [`t18`](./evidence/t18-report.md) (54/54 checks) and [`t21`](./evidence/t21-report.md) (44/44 checks; raw [`t21-home-calendar.json`](./evidence/t21-home-calendar.json)); frames `docs/build/shots/t21-home-1440-light.png`, `-1440-dark.png`, `-1280-light.png`, `-1024-light.png`, `t21-home-calendar-1440.png`, `t21-home-demo-1440-light.png` and `t21-appointments-day-1440.png`. The gate on that tree: **552 Vitest tests (71 files) · 125/125 Playwright · 187.4/200 kB first load · 17.1/35 kB CSS**.
- **KPI strip polish + MERGE-01 repair.** The Home strip leads with **40 px / 700 / tabular** numbers (strip-only `--text-kpi`; the greeting stays 28 px), one caption grammar — *Pets in the household / Pets with a past-due dose / Pets due within the N-day window / Visits booked Mon–Sun* — with no repeated count, and the hover/focus arrow retained. The t29 whole-tree review found the same `tailwind-merge` size/colour trap outside the strip; **t30** repaired all seven sites (sidebar status/Add pet/empty state, records cells, journal chips, attention detail) with the t27 pattern (size in a plain class/wrapper, colour through `cn()`) and added `src/lib/__tests__/class-merge-guard.test.ts` (source guard; 66 files / **514** tests) plus `e2e/typography.spec.ts` (rendered sizes both themes; full suite **92/92**). **t31** verified the seven rendered sizes (12/13/12/13/13/13/12 px), the guard RED→GREEN probe, and no collateral.

- **Path scope + removed `?pet=` scheme.** `/pets/:petId` and the four `/pets/:petId/{appointments,vaccinations,records,journal}` sections are the only pet scope; the household `?pet=` query filter was removed and legacy links redirect (replace-state) to the scoped path, preserving other query state. Unknown ids land on the household view with a visible `role="status"` notice, not a 404. See [`GATE-t12`](./GATE-t12.md) §5.
- **Owner address with Dexie v2.** The owner entity carries an optional `address` (trimmed, 0–200); the database is **v2** with an upgrade that backfills `address: ''` on the existing owner row, no store/index changes, and a v1-fixture migration test. Profile shows/edits the address; the demo persona ships with the seeded address and clearing restores the placeholder exactly. See [`GATE-t12`](./GATE-t12.md) §3–§4 and §5e of this document.
- **R5 amendment.** Clinical notes are **correctable, never bulk-wiped** (read + append + update + delete, no bulk clear; the corrected row keeps its id/createdAt; no audit trail). The R5 wording in [02](../plan/02-parity-and-data.md) and [06](../plan/06-build-plan.md) is the amended rule; see §5d of this document.

### 9.2 · Gate numbers (final and history)

| Gate | Vitest | Playwright | First load / 200 | CSS / 35 | Notes |
| --- | --- | --- | --- | --- | --- |
| t5 (PetLog round 1) | 467 | 72/72 | 181.6 kB | 16.47 kB | 0 console errors; one labelled nav repair |
| t10 (shell round 2) | 464 | 74/74 | 184.1 kB | 16.50 kB | tri-state toggle, icons, placement |
| t12 (address + redirects) | 486 | 82/82 | 184.7 kB | 16.51 kB | Dexie v2 migration proven in a real browser |
| t3 (shell P4) | 510 | 83/83 | 184.8 kB | 16.8 kB | band/sidebar/focus/scope evidence |
| t8 (nav 01 title band) | 511 | 84/84 | 185.2 kB | 16.8 kB | the pre-nav-02 shell; largest lazy 24.3/90 |
| t21 (nav 02 / option C) | 512 | 87/87 | 184.6 kB | 16.6 kB | one verifier defect (About card) fixed by t22 |
| t28 (KPI strip) | 513 | 90/90 | 184.7 kB | 16.6 kB | 40 px numbers, one caption grammar, arrow retained; zero month dashed; 0 console/page errors |
| t31 (v2 shell delivery) | 514 | 92/92 | 184.7 kB | 16.6 kB | MERGE-01 repair + guard (66 files/514); largest lazy 24.3/90; all JS 345.2 kB/84; 0 console/page errors |
| Home round · plan 11 (build 21:15:58; `t18-report`) | 540 | 111/111 | 185.2 kB | 16.7 kB | Next appointments + Logging row 1 280 px, row 2 186 px; forecast + Next visit deleted; 69 unit files; all JS 343.8 kB/85 |
| **Home round · calendar (build 23:32:18; `t21-report`) — current** | **552** | **125/125** | **187.4 kB** | **17.1 kB** | the shared Calendar replaces the logging chart (row 1 280 px, row 2 186 px); 71 unit files; 22 specs; all JS **344.9 kB/85**; largest lazy 24.3/90; 320 DOM nodes; 0 console/page errors |

The two Home-round rows are the later plan-11/12 work; `t18-report` and `t21-report` are its evidence filenames (task numbers recur across rounds, so the rows are labelled by build and report).

**Honest limits:** every gate in this table is **Chromium-only** (Safari/Firefox untested); the t8 verifier applied **one labelled `oxfmt` repair** to `src/lib/__tests__/shell.test.ts` (whitespace only, diff [`t8-format-repair.diff`](./evidence/t8-format-repair.diff); t7's format claim was stale) and re-ran the gate; and the **1024 band is metric-compressed** to fit five links + both badges (active 15/700, rest 12/500, breadcrumb 10 px; measured 475/475 with 12.3 px slack — no clip, but dense). The current Home-round gate (23:32:18) ran its unit step with `--maxWorkers=2` because the host was heavily loaded: **552/552** passed there, while the canonical default-parallel `pnpm test` flaked on unrelated lazy-chunk/Suspense timing tests in the same period (each passed in isolation); format:check was **282 files clean**. Focus states were first captured in the P4 phase (the t3/t24 frames are the record). The MERGE-01 source guard scans `src/**/*.tsx` `cn()` calls and excludes variant-prefixed classes by design (they merge in their own group); the rendered `e2e/typography.spec.ts` covers the seven repaired surfaces in both themes.

### 9.3 · Supersession inventory

`grep SUPERSESSION e2e/layout.spec.ts` finds **exactly one** marker at the final tree:

| Marker | What it supersedes | Why |
| --- | --- | --- |
| `layout.spec.ts:160` | “the header hosts no toggle” reverses; the header hosts the **only** toggle and the sidebar none | nav 01 decision, retained by nav 02: the band owns the only toggle (leading edge); the sidebar keeps none |

The second documented supersession — the old h1 pin at `main.left + 24` — is **obsolete rather than
relaxed**: the nav 02 band has no visible title, so there is nothing to pin there; the Home h1 is sr-only and
asserted ≤1×1, and the replacements are stricter in the ways that matter (toggle at the gutter + 1×24 rule,
scope-line/nav start stability, exactly one current link, the 1024 five-link fit). Plan 09 later restored a
visible section head, so on the four section pages the single `h1` is the route-owned page head, not a band
title (see [plan 09](../plan/09-section-page-head.md)). It was re-declared in t12 → t15 → t16
→ t20; see [`verify-t21`](./evidence/verify-t21-report.md) §4. Changed assertions since the t11 tree are
listed there (layout, shell, dashboard, journal, schedule); no `test.skip`, `.only` or `fixme` exists in
the suite, and no other assertion was silently relaxed.

### 9.4 · `aria-current` rule (per set)

`aria-current="page"` marks **one current item per navigation set**, not one per page:

- **Sections set** — exactly one current nav link when the route maps to one: a section route marks its
  section, `/` marks `Home`, a pet home marks the first slot (`Overview`); `/pets`, `/profile` and the
  404 mark none (the first slot is at rest). The current item is 16/700 + the 6 px dot +
  `aria-current="page"`; the route h1 is never `aria-current`.
- **Pets set** — exactly one sidebar row (`sidebar-pet-<id>`) when a pet is selected; none on household
  routes. The sidebar marker is **kept**: a pet route has 2 `aria-current` nodes by design, one per set —
  not a defect and not a duplicate to remove.

### 9.5 · Known and open (recorded, not fixed in code by this docs pass)

- **Home row 2 is natural height (accepted).** Since plan 11 the row is no longer stretched to a chart: at
  1440 the fixture measures **186 px** for both cards with the `Recent journal` card stretching to the row
  (t21), and 167 px at 1280. When one list is shorter than the other, page background shows under the shorter
  card — data-dependent and accepted, not a defect. The old “background strip under `Recent journal`” note is
  obsolete (the journal card now stretches).

1. **Stale code comments (doc-only).** `src/lib/shell.ts:132-141` still describes the nav 01 promotion
   rule (“the current section is promoted into the h1”); `src/lib/shell.ts:167-168` repeats it in the
   `BandModel` docs; `src/lib/shell.ts:200-210` says the current section “must leave the nav” and the
   row is “four (or five) siblings”. nav 02 keeps all five on every route and has no visible title.
   Comments only; a one-line doc pass on the next code touch is enough.
2. **Per-set `aria-current` cardinality assertion (test-only).** The permanent specs assert the expected
   current element (and the route h1 not-current); `layout.spec` asserts exactly one current link in
   its viewport loop, but there is no count assertion per set in the suite — “exactly one
   `[aria-current="page"]` inside `#topnav` / `#pets-sidebar`” is evidenced by the t21/t24 harness JSON.
   Recommend adding one count assertion per set.
3. **Demo-date rollover (cosmetic).** The demo seed is relative to “today”, so post-midnight captures of the
   Home calendar mark different days than a fixed-date design mock (the design's dates are tied to its mock
   date). The shipped contract — the visible month's scheduled-and-future visit days are marked and the count
   chip matches — is correct; not a defect.
4. **1024 band density (accepted compression).** At 1024 with five links and both badges the band
   compresses the active label to 15/700, siblings to 12/500 and the breadcrumb to a 10 px `Household`
   link; it fits (475/475, 12.3 px slack, no clip) but is visibly denser than 1440. Recorded as the
   accepted cost of keeping the five links + badges at the floor, not a defect.

### 9.6 · Delivery record

- **Implementers (t14/t16/t17/t20/t22/t23/t27/t30):** Manage row action, nav 02 band, option C first slot +
  Household breadcrumb, About Species/Breed, Home solid bars/overline labels, KPI strip emphasis/caption
  grammar (t27), and the seven-site MERGE-01 repair + guard (t30). No gate was skipped; each task's report
  lists the assertions it changed.
- **Verifier (t21/t24/t28/t31):** t21 verified option C/breadcrumb/no-caret/1024 and raised D1 (About card),
  fixed by t22; t24 ran the delivery-candidate gate; t28 verified the KPI strip delta; t31 verified the
  MERGE-01 repair, the seven rendered sizes and the guard RED→GREEN probe. The only verifier repair in the cycle is the
  t8 whitespace `oxfmt` fix noted above.
- **Home rounds (plan 11/12; reports [`t18`](./evidence/t18-report.md), [`t21`](./evidence/t21-report.md), [`t30`](./evidence/t30-report.md)):** plan 11 composition (Next appointments + Logging row 1
  280 px; forecast and Next visit deleted), the dead `nextVisitDay` cleanup (t19), the calendar-for-logging
  change with marked visit days, day deep link and the one caption line (t20/t21), and the shared month
  arrows' pointer fix + re-verification (t29/t30). Evidence: [`t18`](./evidence/t18-report.md),
  [`t21`](./evidence/t21-report.md), [`t30`](./evidence/t30-report.md); each report lists the assertions it
  changed. No gate was skipped.
- **Docs re-read (t25/t32 plus this Home docs pass):** t25 updated plans 00–06, this document, `e2e/README.md` and `README.md` to nav 02;
  t32 refreshed the final gate numbers (514/92/92/184.7/16.6), added the KPI strip + MERGE-01 record, and
  kept release one as history. **This Home docs pass refreshed the Home record**: ACCEPTANCE §9, `README.md` and
  `e2e/README.md` now describe the shipped composition (Next appointments + Calendar, logging as one caption
  line), list the removed `DueForecastCard` / `NextVisit` / `LoggingRhythmCard` and the new
  `NextAppointmentsCard` / `HomeCalendarCard`, cite the current gate numbers, mark plan 11 implemented and
  name plan 12 as the Flutter documentation reference. No `src/**` or test file was changed by any docs pass;
  no git command was run. The four low items above are recorded, not silently fixed.
- **No agent committed anything.** The owner authorises the delivery commit.
