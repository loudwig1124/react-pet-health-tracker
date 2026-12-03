# PetLog

PetLog is an offline household notebook for one owner, several pets, a shared journal, vet
appointments, vaccinations and correctable clinical notes (R5 as amended; no audit trail). It grew out of the Flutter Pet Health
Tracker and is now a desktop-first React app. The PetLog redesign (plan 07) lists the pets in the
sidebar and scopes every section to the selected pet. No accounts, no server, no network — everything
lives in this browser's own storage.

The approved plan is in [`docs/plan/`](./docs/plan/); `00-PLAN.md` is the approval record,
`06-build-plan.md` is the milestone contract and `07-petlog-redesign.md` is the PetLog identity +
scoped-shell contract, with [`08-shell-implementation.md`](./docs/plan/08-shell-implementation.md) for the
delivered shell, [`09-section-page-head.md`](./docs/plan/09-section-page-head.md) for the section page heads
and [`11-home-composition.md`](./docs/plan/11-home-composition.md) for the Home composition — **implemented**
(the two Home rows described below). [`12-flutter-parity.md`](./docs/plan/12-flutter-parity.md) is the
documentation reference for the Flutter comparison, and
[`13-mobile-layout.md`](./docs/plan/13-mobile-layout.md) holds the mobile plan. **The current acceptance
record is [`docs/build/ACCEPTANCE.md`](./docs/build/ACCEPTANCE.md) v2 (§9); release one is kept there as
history.** The gate reports are `docs/build/GATE-{1,3,5,6}.md`, `GATE-t5`, `GATE-t10`, `GATE-t12` plus the
Home rounds [`t18`](./docs/build/evidence/t18-report.md) and
[`t21`](./docs/build/evidence/t21-report.md). This README is the working entry point for the build.

## Identity

The visible product is **PetLog**; the internal data identifiers are deliberately unchanged (decision
C) so an existing household survives the rename: IndexedDB is still `pet-health`, settings are still
`pet-health.settings.v1`, and the package/repo name is unchanged.

- **Mark** — the owner's two-swoosh artwork (`docs/brand/petlog-mark-source.jpg`), exported as
  `favicon-32.png`, `apple-touch-icon.png`, `icon-192.png` and `icon-512.png` with the tile's rounded
  corners masked to transparency. `PetLogMark` paints the 192 px export as a same-origin CSS
  background (no hand-fitted geometry, no `<img>`), and the same artwork is used on light and dark
  chrome.
- **Wordmark** — `Pet` in the regular weight + ink colour, `Log` in the bold weight + brand accent;
  it sits in the sidebar brand row beside the mark (mark alone in the rail) and is not duplicated in
  the top nav.
- **Type** — the system stack, **0 font bytes** (decision 5). A self-hosted variable subset was
  rejected for this cycle: the ≤ 25 kB budget would not also buy a face that beats the wordmark's
  weight contrast, and the local-only e2e contract pins `document.fonts.size === 0`.
- **Theme** — light + dark palettes in `src/styles/tokens.css`, applied by the `.dark` class on
  `<html>`. The choice is one small key (`pet-health.theme.v1`) read synchronously by the pre-paint
  script in `index.html`, and the header toggle cycles system → light → dark. Its accessible name
  states the current preference (`Theme: system (light)`); the next action lives in `aria-description`
  and the tooltip.

## Stack

| Concern     | Choice (installed)                                                                                                                                                                                                                   |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Build       | Vite **8.3.8**, `@vitejs/plugin-react`, TypeScript **7.0.2** (`strict`, `noUncheckedIndexedAccess`)                                                                                                                                  |
| UI          | React **19.3.1**, React Router **8.5.3** (data router, lazy children)                                                                                                                                                                |
| Styling     | Tailwind CSS **4.3.5** via `@tailwindcss/vite` (CSS-first, no config file)                                                                                                                                                           |
| Components  | shadcn CLI **4.23.0**, base **radix**, preset **nova** (`style: "radix-nova"`), Lucide icons                                                                                                                                         |
| Magic UI    | **Progressive Blur** (band edge), **Number Ticker** (KPI strip), **Animated List** (journal append) and **Dot Pattern** (first-run backdrop) vendored under `src/components/ui/magicui/`; the four-effect set is the shipped garnish |
| Data        | Dexie **4.4.7** + `dexie-react-hooks` over IndexedDB, Zod **4.6.7** mirrors of the DDL checks                                                                                                                                        |
| Tests       | Vitest **5.1.1** (node + jsdom projects), Testing Library, `fake-indexeddb`, Playwright **1.65.1** (Chromium only)                                                                                                                   |
| Lint/format | oxlint **1.95**, oxfmt **0.80** (sorts imports and Tailwind classes)                                                                                                                                                                 |

## Getting started (from a fresh clone)

**Prerequisites:** Node **22 or newer** (the build and tests run on 24), and **pnpm 10**
(`npm i -g pnpm@10`, or `corepack enable`).

```bash
git clone https://github.com/loudwig1124/react-pet-health-tracker.git
cd react-pet-health-tracker
pnpm install          # resolves the lockfile; no postinstall scripts run
pnpm dev              # http://127.0.0.1:5173
```

First launch shows the **Welcome** card: your name, your first pet, or one tap to load the sample
household. Nothing leaves the browser — no account, no server, no network calls.

**A hosted copy lives at <https://loudwig1124.github.io/react-pet-health-tracker/>** (same app, same
local-only storage, deployed by `.github/workflows/deploy-web.yml`).

> On the machine this was developed on, `~/Library/Caches` is read-only under a sandbox, so a local
> (gitignored) `.npmrc` points pnpm's store at `../.pnpm-store`. A fresh clone does not have that
> file and does not need it.

## Commands

Run everything from this directory.

```bash
pnpm install

pnpm dev            # Vite dev server on http://127.0.0.1:5173
pnpm typecheck      # tsc -b
pnpm lint           # oxlint (layer rules in .oxlintrc.json)
pnpm format         # oxfmt --write
pnpm format:check   # oxfmt --check
pnpm test           # vitest run (node rules/db + jsdom shell)
pnpm build          # tsc -b && vite build && node scripts/check-size.mjs
pnpm size           # re-run the gzip gate against dist/
pnpm preview         # static preview on http://127.0.0.1:4173
pnpm test:e2e       # pnpm build && the full Chromium Playwright suite (125 tests at the t21 gate)
```

**Playwright browsers live inside the repo** (the sandbox cannot write the macOS cache):

```bash
PLAYWRIGHT_BROWSERS_PATH=0 pnpm exec playwright install chromium
pnpm test:e2e          # sets PLAYWRIGHT_BROWSERS_PATH=0 for the test process
```

`pnpm exec playwright test` on its own needs the same env var, or use `pnpm e2e`.

## Storage and demo data

- IndexedDB database `pet-health` (Dexie **v2**, seven stores; the v2 upgrade backfills the owner `address`). `navigator.storage.persist()` is
  requested at boot; a blocked/failed boot renders a blocking storage-failure screen with Retry.
- The vaccine catalog is **always** seeded. The opt-in demo household (owner **Daniel Ludwig**:
  six pets, 40 vaccinations, 24 visits across two clinics, 30 clinical notes and 60 journal entries,
  all with literal `demo-*` ids and strictly increasing `createdAt`) seeds only when the persisted
  `sampleDataEnabled` setting is on — off by default.
- Settings are one JSON record in `localStorage` (`pet-health.settings.v1`), not a Dexie table.
- **Origins are separate households**: `:5173` (dev) and `:4173` (preview) each have their own
  IndexedDB + settings. Demo from one URL. Never use `file://` (module scripts are blocked).

## Layout (what exists now)

```
src/
├── main.tsx                     # createRoot + RouterProvider (the only eager route import)
├── app/
│   ├── router.tsx               # shell + lazy children, DB boot loader, 404, legacy ?pet= redirects
│   ├── providers.tsx            # TooltipProvider (400 ms)
│   ├── hydrate-fallback.tsx     # first-paint skeleton matching the shell
│   └── error-boundary.tsx       # blocking storage-failure screen
├── components/
│   ├── app/                     # shared surfaces: AppointmentCalendar (Home + /appointments), tables, dialogs, chips
│   ├── layout/                  # AppShell, AppSidebar, AppTopNav, PageToolbar, AddPetDialog
│   └── ui/                      # owned shadcn source (button, avatar, tooltip, …)
│       └── magicui/             # Progressive Blur, Number Ticker, Animated List, Dot Pattern
├── lib/
│   ├── shell.ts                 # sections, pet scope, collapse rule + band model (pure)
│   ├── hooks/                   # useDashboardData, useSidebar, useOwner, …
│   ├── derivations/             # upcoming appointments + logging rhythm (pure)
│   ├── db/                      # db.ts (Dexie v2), repositories/, seed/, settings.ts,
│   ├── rules/                   #   pure R1–R10 rules
│   └── ...
├── routes/
│   ├── dashboard/               # DashboardPage, DashboardOverview (lazy island), HomeKpiStrip,
│   │                            #   NextAppointmentsCard, HomeCalendarCard, card header, Quick log
│   └── ...                      # lazy route chunks (household + /pets/:id scoped sections)
└── styles/tokens.css            # the only file with hex values (light + dark palettes)
```

The shell: a **76 px nav 02 band** — no visible page title and no icons in the section nav. Leading: the
**sidebar toggle** (34 px; absent below 1024) and a 1×24 hairline rule, then the **scope line** —
`Household · N pets` on household routes, or the **breadcrumb** `Household › Bella` on pet paths (the
Household half is a link home; full ≥1280, the plain `Household` link at 1024, hidden below 1024). Then
**five text links on every route**; the **first slot is scope-relative** (`Home` at household level,
`Overview` inside a pet) and the current item is **16/700 ink + a 6 px accent dot** (15/700 at 1024),
siblings 13/500 muted (12/500 at 1024); hover is ink only, and no state paints a fill, underline, 2 px
rule or caret. The right cluster is **Search / theme / avatar only**; the route's one `h1` is
`page-title` — the visible V1 page head on the four section pages, visually hidden on heading-free routes.
Then a **pets sidebar** (one 52 px row per pet with its
worst-status line right-aligned in tabular figures, a filter past 8 pets, and an **Add pet** button
directly under the last row that scrolls with the list; an empty household shows the same action), a
72 px rail below 1024 or when the user collapses it (brand mark alone, an All-pets tile, pet tiles and
Add pet), and full-width content (one 24/16 px gutter, no centred cap) in one scroll container. The
sidebar brand row is one link home with the mark + wordmark (the band deliberately has no duplicate
logo). The path is the only pet scope (no `?pet=` query filter — legacy links redirect to
`/pets/:id/<section>`); the breadcrumb's Household link and the logo clear it, and the first slot's
`Overview` returns to the pet home. **Pet pages** put the descriptor in the About card (Owner, Born,
Species, Breed, Age, Sex, Microchip; breed falls back to “Not recorded”); the **vaccinations table** has
one Manage action per row. **Home** is the flat KPI strip with **40 px/700/tabular** numbers on one caption
grammar (_Pets in the household / Pets with a past-due dose / Pets due within the N-day window / Visits booked
Mon–Sun_), which keeps its hover/focus arrow; the seven MERGE-01 size/colour merges found in the final
review are repaired and guarded by `src/lib/__tests__/class-merge-guard.test.ts` + `e2e/typography.spec.ts`.
Profile is the avatar top-right, with the theme
toggle beside it; `/settings` is not a route. Route chunks are lazy; the size gate enforces the split.

### Home (plan 11 + 12)

Below the KPI strip Home is two content rows, with Quick log on the greeting row above them:

| Row | Wide column                                                                                                                                | Narrow column                                                                                                                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | **Next appointments** — 4 rows max, `When · Pet · Status`, count chip, `All appointments`, empty state `No upcoming visits` + `Book visit` | **Calendar** — the shared `AppointmentCalendar`, the month's visit days marked, count chip, a day click deep-links to `/appointments?day=YYYY-MM-DD`; one caption line carries the logging habit |
| 2   | **Needs attention** — overdue/due-soon doses, `View all vaccinations`                                                                      | **Recent journal** — 3–6 rows by breakpoint, `View all`                                                                                                                                          |

Row 1 is pinned to **280 px** on both cards (equal tops/bottoms at 1440 light/dark and 1280); row 2 is natural
(**186 px** at 1440 in the test fixture, the Recent journal card stretching to the row; the demo
household's longer lists make it 320 px). Below 1200 the calendar and Recent journal
hide and Next appointments + Needs attention stay; there is **no chart on Home**. Component inventory:
`NextAppointmentsCard` and `HomeCalendarCard` exist; `DueForecastCard`, `NextVisit` and `LoggingRhythmCard` are
**gone** (deleted, not hidden), as are `buildDueForecast` and `nextVisitDay`. `buildUpcomingAppointments` feeds
the appointments rows and the calendar's marked days from the dashboard's already-loaded rows (no second
query); `buildLoggingRhythm` survives only for the caption. Evidence: the
[`t18`](./docs/build/evidence/t18-report.md) and [`t21`](./docs/build/evidence/t21-report.md) reports,
`docs/build/shots/t21-home-{1440-light,1440-dark,1280-light,1024-light}.png` and
`docs/build/evidence/t21-home-calendar.json`. The Flutter comparison reference is
[plan 12](./docs/plan/12-flutter-parity.md).

## Size gate

`scripts/check-size.mjs` reads `dist/.vite/manifest.json`, sums gzip sizes and fails the build when:

- first load (entry + static imports + `/` route) > **200 kB**
- any lazy route chunk > **90 kB**
- initial CSS > **35 kB**
- the eager shell contains table/calendar/palette/chart/motion code markers

Current numbers are printed by `pnpm build`. At the current full gate (Home round, build 23:32:18, the Home
calendar in the tree): **187.4 kB** first load / 200, **17.1 kB** initial CSS / 35, largest lazy chunk 24.3/90, every lazy
route chunk far below 90 kB, all JS **344.9 kB gzip across 85 files**, **0 font bytes** (system stack). The
verifier refreshes this line per gate.
