# t21 · Verify option C + Household breadcrumb (round 3)

Tree: `pet-health-react/` after t15–t20 (no git commands were run; uncommitted). Build under test:
`dist/` written 2026-12-03 08:41 and **no `src/`/`e2e/` file newer than it** at gate time. Every frame was
served by a Playwright-managed **fresh** `vite preview` on an isolated port.

**Outcome: one acceptance item fails — the pet About card does not show species/breed.** Option C, the
breadcrumb, the no-caret rule and the 1024 band all verify. The defect is item D1 below; left to the code
owner (the task's in-scope paths are the evidence directories only).

## 1 · Gate table (fresh bytes)

| # | Command (from `pet-health-react/`) | Result | Evidence |
|---|---|---|---|
| 1 | `pnpm typecheck` | **PASS** exit 0 | — |
| 2 | `pnpm lint` | **PASS** 0 errors, 5 pre-existing `docs/design/**` warnings | — |
| 3 | `pnpm format:check` | **PASS** 263 files | — |
| 4 | `pnpm test` | **PASS** 65 files / **512 tests** | — |
| 5 | `pnpm build` + size gate | **PASS** | numbers below |
| 6 | `PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=53426 pnpm exec playwright test --workers=1` (full suite, Playwright-managed fresh preview) | **PASS 87/87** in 2.6 m | `t21-playwright.log` |
| 7 | `PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=<free> pnpm exec playwright test e2e/t21-verify.spec.ts --workers=1` (browser harness) | **3/4 PASS — the failing check is D1**; the other checks + all captures pass | `t21-visual-final.log` |

Size gate: first load **184.6 kB gzip / 200**, initial CSS **16.6 kB / 35**, all JS 345.2 kB/84 files,
eager-shell content PASS. No console/page error in any run (the shared fixture console guard would fail a
spec; the full suite and harness were green on that guard).

## 2 · What was driven by hand (demo household, Daniel Ludwig, six pets)

`docs/build/evidence/verify-t21-band.json`, `verify-t21-responsive.json`, `verify-t21-dark.json`,
`verify-t21-descriptor.json`; frames in `docs/build/shots/t21-*.png`.

### 2.1 `/` — Home current, household overline

- nav: Home / Appointments / Vaccinations / Health Records / Journal — **one** `aria-current="page"`, on
  `topnav-home`; current computed **700 weight, 16 px, accent dot**; siblings 500 / 13 px.
- `page-section`: **“Household · 6 pets”**, plain text (0 links, no breadcrumb attribute), visible.
- `page-title` is the one `h1`, **sr-only 1×1**, not `aria-current`; no selected sidebar pet.
- Frame: `t21-home-1440-light.png` / `t21-home-1440-dark.png` (both 1440×900).

### 2.2 `/pets/demo-pet-bella` — Overview current, sidebar pet marked, breadcrumb

- first slot: text **“Overview”**, href `/pets/demo-pet-bella`, `aria-current="page"`; computed **700 /
  16 px / accent dot**; the other four at rest (500 / 13 px). Exactly one nav `aria-current`.
- sidebar: `sidebar-pet-demo-pet-bella` carries `aria-current="page"` (the pet row).
- overline: DOM text `Household›Bella` (rendered “HOUSEHOLD › BELLA”), `data-breadcrumb="true"`;
  the **Household** half is a real `<a href="/">` with accessible name **“Household home”**, the separator
  and “Bella” plain text; 1 link total.
- Clicking **Overview** on this route leaves the URL at `/pets/demo-pet-bella` (no-op, still current).
- Frame: `t21-pet-home-1440-light.png` / `-dark.png` (both 1440×900).

### 2.3 `/pets/demo-pet-bella/vaccinations` — section current, Overview at rest

- current link is `topnav-vaccinations` (the only nav `aria-current`); **Overview at rest** (500 / 13 px,
  no `aria-current`), still href `/pets/demo-pet-bella`.
- sidebar pet row still marked; breadcrumb unchanged (`Household › Bella`).
- Pressing **Overview** lands on `/pets/demo-pet-bella` (the pet home), never `/`.
- Frame: `t21-pet-section-1440-light.png` / `-dark.png` (both 1440×900).

### 2.4 Breadcrumb works

From `/pets/demo-pet-bella/vaccinations`, clicking the overline's **“Household home”** link lands on `/`
and Home becomes the current link. The link's accessible name is exactly “Household home” (aria-label),
href `/`.

### 2.5 No caret anywhere

Measured on all states: nav `svg` count **0**, first-slot `svg` count **0**, `[aria-label^="Back to"]` **0**,
`[title^="Back to"]` **0**, no “Back to ” text in the body (demo pet-not-found not reachable). The first
slot's accessible name equals its visible label (“Home” / “Overview”; no aria-label, no title).

### 2.6 1024 — five links, 248 sidebar, both badges; breadcrumb behaviour + numbers

State: pet section, demo household, page clock pinned to the demo's own first upcoming visit day so both
attention badges are real demo data (Appointments **1**, Vaccinations **5**, both visible).

| Metric | 1280 (full breadcrumb) | **1024 (degraded)** |
|---|---|---|
| sidebar | 280 expanded | **248 expanded** |
| nav links | 5 | **5** |
| nav clientWidth / scrollWidth | 602 / 602 | **475 / 475** |
| last link right / actions left | 1058.7 / 1134 | **865.7 / 878 (12.3 px slack)** |
| clipped items | none | **none** |
| document / header overflow | 0 / 0 | **0 / 0** |
| breadcrumb | `Household › Bella` (separator + pet visible) | **degraded to the “Household” link only** — separator and pet-name `display:none`, link computed **10 px** (t20's number), `href="/"`, accessible name “Household home” |

Frame: `t21-band-1024-both-badges-light.png` (1024×768).

### 2.7 Off-section routes

`/appointments` → `topnav-appointments` current (1). `/pets`, `/profile`, `/settings` → **no nav
`aria-current`** (0). Matches t20's rule.

### 2.8 Still holds

- **Single mark:** `petlog-mark` = 1, `band-brand` = 0 on every state.
- **Skip link:** first Tab focuses `skip-link`; Enter focuses `#main-content`.
- **One focus style:** focused current link has `:focus-visible`, `outline: none`, accent ring
  `rgb(14,107,95) 0 0 0 2px` light (2 px), same style as the rest of the app.
- **page-title:** one `h1` on each route, sr-only, old strings preserved (the full suite's text
  assertions are green).

## 3 · Defect (blocking acceptance item)

### D1 · MEDIUM/HIGH — the pet About card does not show species/breed; the descriptor is now nowhere on the pet home

- Acceptance says: “The pet descriptor no longer appears in the band, and the pet About card still shows
  species/breed so nothing is lost.” The first half is true; the second is false.
- Measured on `/pets/demo-pet-bella` (`verify-t21-descriptor.json`):
  - band/header text: `Bella HOUSEHOLD › BELLA Overview Appointments Vaccinations 5 Health Records
    Journal Search D` — no `Dog`, no `Golden Retriever`.
  - About card (`pet-about`): `About Owner Daniel Ludwig Born 03 Oct 2021 Age 5 yrs Sex Female Microchip
    900215004123456 …` — **no Species, no Breed**.
  - pet meta line: `5 yrs · 12.4 kg` — no descriptor. Full content text has no species/breed either.
- Code:
  - `src/routes/pets.$petId/page.tsx:209-213` — the About `<dl>` has Owner / Born / Age / Sex / Microchip
    only; there is no Species or Breed row, and `pet.species`/`pet.breed` are not rendered anywhere on
    this page (grep: only the stale comment).
  - `src/routes/pets.$petId/page.tsx:138-140` — stale comment “Species and breed are the band's overline
    now…” is no longer true after t20 moved the band to the Household breadcrumb.
- **Required fix (owner: home-implementer):** add `Species` and `Breed` rows to the pet About card
  (`pet.species`; `pet.breed ?? 'Not recorded'`), update the comment, re-run the gate and re-capture the
  pet-home frames. This is exactly where t20's report says the descriptor lives, so no design decision is
  being reopened.
- The verifier did not edit `src/**`: t21's in-scope paths are the evidence directories; the repair
  belongs to the code owner.

## 4 · Changed e2e assertions since the last verified tree (t11) + supersession audit

Files changed: `e2e/layout.spec.ts`, `e2e/shell.spec.ts`, `e2e/dashboard.spec.ts`,
`e2e/journal.spec.ts`, `e2e/schedule.spec.ts` (no other spec changed). No skips, no `.only`,
no `test.fixme` anywhere (`grep` = 0).

| File | Changed assertions | Provenance |
|---|---|---|
| `layout.spec.ts` | Header rewritten for nav 02. Full-width loop: toggle at `main.left+24`, hairline rule follows it (1×24, vertically centred), sr-only h1 ≤1×1, scope overline visible ≥1280 / hidden at 1024, nav starts after the rule/overline, exactly one current link. “Title block pinned” → “household scope line keeps the nav row start stable” (:202). NAV-01 (:223) now asserts option C: first slot “Overview”, not current, no aria-label/title/svg, breadcrumb `Household home` href `/`, degraded form at 1024 (separator/pet hidden) and the same 475/475 fit. | t15→t16→t20 (each declared); t12's toggle-at-gutter and t15's cell assertions were superseded by t16's nav 02 |
| `shell.spec.ts` | Boots at 1440: all five links, no svg, Home current, h1 not `aria-current`. Deep-link pet loop: breadcrumb overline + Overview text/href/not-current. Pet overview: Overview current, no aria-label/title/svg, sidebar pet marked. “Mouse navigation … Home clears it” → “the breadcrumb leaves it” (Overview stays, breadcrumb → `/`, wordmark → `/`). t17's hierarchical-Home test replaced by “first slot is scope-relative (Home / Overview); the breadcrumb leaves the pet” (:204). Household-sections loop asserts the section stays in the nav and Home is at rest. | t16, t17 (caret/hierarchy), t20 (replaced caret/hierarchy with option C) |
| `dashboard.spec.ts` | t18 palette block: focused input has no 2 px ring layer; search glyph tints accent. Attention-row test's `page-section` expectation → breadcrumb (`Household …`) at t20. | t18, t20 |
| `journal.spec.ts` | ×2: `page-section` “Dog” → breadcrumb text; h1 stays not-current, section nav link current. | t20 |
| `schedule.spec.ts` | t14: the two misclick flows row-click → **Manage → Edit this dose**; new Manage → Add-a-dose test; new one-Manage-per-row + right-edge test (1440/1024). t20: ×2 `page-section` breadcrumb. | t14, t20 |
| unit tests (not e2e, listed for completeness) | `src/lib/__tests__/shell.test.ts` (navSections five; then band-model `overline`/`breadcrumbPet`, `homeTargetFor` removed), `src/app/__tests__/shell.test.tsx` (sr-only h1/nav marker; then option C), `src/app/__tests__/desktop-shell.test.tsx` (band-row/sr-only structure), `src/routes/vaccinations/__tests__/vaccinations-page.test.tsx` (Manage flows + one-per-row). | t14, t16, t17→t20 |

**Supersession audit.** `grep` finds exactly **one** `SUPERSESSION` marker in `layout.spec.ts:160`
(“header hosts the ONLY sidebar toggle”, owner-approved in nav 01). The second documented supersession
(the h1 title pinned at `main.left + 24`) is **obsolete rather than relaxed**: nav 02 has no visible title
to pin (the h1 is sr-only), and t12 → t15 → t16 each declared its replacement in turn (toggle at the
gutter → cell → nav 02's sr-only title + rule + scope-line/nav-start stability + one-current-link). The
current assertions are stricter than the old pin in the ways that matter here (sr-only size, rule geometry,
exactly one current link). No assertion was silently relaxed; every change above is forced by nav 02 /
option C and was listed by its task.

## 5 · Captured frames (all in `docs/build/shots/`, sizes re-checked with `sips`)

| File | Size | State |
|---|---|---|
| `t21-home-1440-light.png` | **1440×900** | `/` — Home current, `Household · 6 pets` |
| `t21-home-1440-dark.png` | **1440×900** | `/` in dark |
| `t21-pet-home-1440-light.png` | **1440×900** | `/pets/<id>` — Overview current, breadcrumb, About card |
| `t21-pet-home-1440-dark.png` | **1440×900** | pet home in dark |
| `t21-pet-section-1440-light.png` | **1440×900** | `/pets/<id>/vaccinations` — section current, Overview at rest |
| `t21-pet-section-1440-dark.png` | **1440×900** | pet section in dark |
| `t21-band-1024-both-badges-light.png` | **1024×768** | pet section, 248 sidebar, five links, both badges, degraded breadcrumb |

Evidence/logs: `verify-t21-{band,responsive,dark,descriptor}.json`, `t21-playwright.log`,
`t21-visual-final.log`, harness at `docs/build/evidence/t21-verify.spec.ts` (removed from `e2e/` after the
final run; typecheck/lint/format re-run green afterwards).
