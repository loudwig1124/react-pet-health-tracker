# PetLog

PetLog is an offline household notebook for one owner, several pets, a shared journal, vet
appointments, vaccinations and append-only clinical notes. It grew out of the Flutter Pet Health
Tracker and is now a desktop-first React app. The PetLog redesign (plan 07) lists the pets in the
sidebar and scopes every section to the selected pet. No accounts, no server, no network — everything
lives in this browser's own storage.

The approved plan is in [`docs/plan/`](./docs/plan/); `00-PLAN.md` is the approval record,
`06-build-plan.md` is the milestone contract and `07-petlog-redesign.md` is the PetLog identity +
scoped-shell contract. **Release-one acceptance and the demo script live in
[`docs/build/ACCEPTANCE.md`](./docs/build/ACCEPTANCE.md)**; the milestone gate reports are
`docs/build/GATE-{1,3,5,6}.md`. This README is the working entry point for the build.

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

| Concern     | Choice (installed)                                                                                                                                                           |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Build       | Vite **8.3.8**, `@vitejs/plugin-react`, TypeScript **7.0.2** (`strict`, `noUncheckedIndexedAccess`)                                                                          |
| UI          | React **19.3.1**, React Router **8.5.3** (data router, lazy children)                                                                                                        |
| Styling     | Tailwind CSS **4.3.5** via `@tailwindcss/vite` (CSS-first, no config file)                                                                                                   |
| Components  | shadcn CLI **4.23.0**, base **radix**, preset **nova** (`style: "radix-nova"`), Lucide icons                                                                                 |
| Magic UI    | **Progressive Blur** vendored (`src/components/ui/magicui/`) for the sticky-header edge; the seven-component set is locked — the other six enter with their screens (see 06) |
| Data        | Dexie **4.4.7** + `dexie-react-hooks` over IndexedDB, Zod **4.6.7** mirrors of the DDL checks                                                                                |
| Tests       | Vitest **5.1.1** (node + jsdom projects), Testing Library, `fake-indexeddb`, Playwright **1.65.1** (Chromium only)                                                           |
| Lint/format | oxlint **1.95**, oxfmt **0.80** (sorts imports and Tailwind classes)                                                                                                         |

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
pnpm test:e2e       # pnpm build && Playwright Chromium smoke suite
```

**Playwright browsers live inside the repo** (the sandbox cannot write the macOS cache):

```bash
PLAYWRIGHT_BROWSERS_PATH=0 pnpm exec playwright install chromium
pnpm test:e2e          # sets PLAYWRIGHT_BROWSERS_PATH=0 for the test process
```

`pnpm exec playwright test` on its own needs the same env var, or use `pnpm e2e`.

## Storage and demo data

- IndexedDB database `pet-health` (Dexie v1, seven stores). `navigator.storage.persist()` is
  requested at boot; a blocked/failed boot renders a blocking storage-failure screen with Retry.
- The vaccine catalog is **always** seeded. The opt-in demo household (owner **Daniel Ludwig**:
  six pets, 40 vaccinations, 24 visits across two clinics, 30 clinical notes and 60 journal entries,
  all with literal `demo-*` ids and strictly increasing `createdAt`) seeds only when the persisted
  `sampleDataEnabled` setting is on — off by default.
- Settings are one JSON record in `localStorage` (`pet-health.settings.v1`), not a Dexie table.
- **Origins are separate households**: `:5173` (dev) and `:4173` (preview) each have their own
  IndexedDB + settings. Demo from one URL. Never use `file://` (module scripts are blocked).

## M1 layout (what exists now)

```
src/
├── main.tsx                     # createRoot + RouterProvider (the only eager route import)
├── app/
│   ├── router.tsx               # shell + lazy children, DB boot loader, 404
│   ├── providers.tsx            # TooltipProvider (400 ms)
│   ├── hydrate-fallback.tsx     # first-paint skeleton matching the shell
│   └── error-boundary.tsx       # blocking storage-failure screen
├── components/
│   ├── layout/                  # AppShell, AppSidebar, AppTopNav, AddPetDialog
│   └── ui/                      # owned shadcn source (button, avatar, tooltip, …)
│       └── magicui/             # Progressive Blur (static CSS stack)
├── lib/
│   ├── shell.ts                 # sections, pet scope, collapse rule (pure)
│   ├── hooks/                   # useSidebar, useOwner
│   ├── db/                      # db.ts, schema.ts, settings.ts, boot.ts,
│   │   ├── repositories/        #   one repository per entity + household
│   │   └── seed/                #   vaccine catalog (always) + demo household (opt-in)
│   └── rules/                   # pure R1–R10 rules (owned by rules-dev)
├── routes/                      # lazy route chunks (household + /pets/:id scoped sections)
└── styles/tokens.css            # the only file with hex values (04 §1)
```

The shell: a 240 px **pets sidebar** (one messenger-style row per pet with its worst-status dot and
line, a filter past 8 pets, and an **Add pet** button directly under the last row that scrolls with
the list; an empty household shows the same action), a 72 px rail below 1024 or when the user
collapses it (brand mark alone, an All-pets tile, pet tiles and Add pet), a 64/56 px sticky
**contextual top nav** (Home · Appointments · Vaccinations · Health Records · Journal), full-width
content (one 24/16 px gutter, no centred cap) and one scroll container. The sidebar brand row is one
link home with the mark + wordmark (the top nav deliberately has no duplicate logo). The top nav is
scope-aware: with a pet selected the same items open `/pets/:id/<section>`, without one they open the
household route; the path is the only pet scope (no `?pet=` query filter), Home/the logo clears it and
clicking the active pet returns to its overview. Profile is the avatar top-right, with the theme
toggle beside it; `/settings` is not a route. Route chunks are lazy; the size gate enforces the
split.

## Size gate

`scripts/check-size.mjs` reads `dist/.vite/manifest.json`, sums gzip sizes and fails the build when:

- first load (entry + static imports + `/` route) > **200 kB**
- any lazy route chunk > **90 kB**
- initial CSS > **35 kB**
- the eager shell contains table/calendar/palette/chart/motion code markers

Current numbers are printed by `pnpm build`. After the identity/theme + shell + repair phases:
**≈184 kB** first load, **≈16 kB** initial CSS, every lazy route chunk far below 90 kB, **0 font
bytes** (system stack). The verifier refreshes this line per gate.
