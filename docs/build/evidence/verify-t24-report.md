# t24 · Final verification of the frozen shell (delivery candidate)

Tree: `pet-health-react/` as left by t22 (About card) and t23 (Home polish) — no git commands were run;
the tree is uncommitted. Build under test: `dist/` written 2026-12-03 09:11, no `src/`/`e2e/` file newer
than it. Every frame was served by a Playwright-managed **fresh** `vite preview` on an isolated port.

**Result: PASS — no defects found.** All gated checks, the end-to-end product drive in both themes, the
responsive states and the capturable evidence are green. Nothing was added or changed in this pass
(verification only; harness removed afterwards).

## 1 · Gate table (frozen tree, fresh bytes)

| # | Command (from `pet-health-react/`) | Result | Evidence |
|---|---|---|---|
| 1 | `pnpm typecheck` | **PASS** exit 0 | — |
| 2 | `pnpm lint` | **PASS** 0 errors, 5 pre-existing `docs/design/**` warnings | — |
| 3 | `pnpm format:check` | **PASS** 263 files | — |
| 4 | `pnpm test` | **PASS** 65 files / **513 tests** | — |
| 5 | `pnpm build` + size gate | **PASS** | numbers below |
| 6 | `PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=62956 pnpm exec playwright test --workers=1` (full suite, Playwright-managed fresh preview) | **PASS 89/89** in 2.7 m | `t24-playwright.log` |
| 7 | `PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=<free> pnpm exec playwright test e2e/t24-verify.spec.ts --workers=1` (end-to-end harness) | **PASS 4/4** in 27.7 s | `t24-visual-run.log` |

### Size (gzip, `dist/`)

| Metric | Measured | Limit | Verdict |
|---|---|---|---|
| **First load (shell + `/`)** | **184.6 kB** | 200.0 kB | PASS |
| Initial CSS | **16.6 kB** | 35.0 kB | PASS |
| Largest lazy chunk | 24.3 kB (`write-helpers`) | 90.0 kB | PASS |
| `DashboardOverview` island | 7.3 kB | 90.0 kB | PASS |
| `JournalPage` chunk | 8.2 kB | 90.0 kB | PASS |
| All JS chunks | 345.2 kB / 84 files | — | — |
| Eager-shell content (no table/calendar/palette/chart/motion) | leaked: none | — | PASS |

No console or page error occurred in any run (the shared fixture console guard is active in every spec and
in the harness).

## 2 · The shipped design, driven end to end (demo household, 6 pets)

Evidence: `verify-t24-light.json`, `verify-t24-dark.json`, `verify-t24-responsive.json`,
`verify-t24-frames.json`; frames `docs/build/shots/t24-*.png`.

### 2.1 nav 02 band — no title, no icons, dot + weight current

- The band's only `h1` is `page-title` **sr-only 1×1** (measured width/height 1) and **never**
  `aria-current`; the header contains exactly that one heading, no visible duplicate.
- Nav links have **0 `svg`** icons. Current link: **700 weight / 16 px / accent dot**; the four siblings
  500 / 13 px. Exactly one nav `aria-current` on every section state.
- `/` overline is **“Household · 6 pets”** plain text (no link); `/pets/<id>` and its sections show
  **“Household › Bella”** with the Household half a real link (`href="/"`, accessible name
  “Household home”) and the separator + pet name plain text. **No caret** anywhere (nav svg 0, first-slot
  svg 0, no `Back to …` aria-label/title/text; first-slot accessible name = its label).
- Scope-relative first slot: **Home** on `/`, **Overview** on every pet route (href `/pets/<id>`).
  Overview is current on the pet home, at rest on a pet section; pressing it on the pet home is a no-op
  and from a section lands on the pet home, not the dashboard.

### 2.2 About card carries the removed descriptor

`/pets/demo-pet-bella`: `about-row-species` = **“Species Dog”**, `about-row-breed` =
**“Breed Golden Retriever mix”**; the band/header does **not** repeat “Golden Retriever”. D1 from t21 is
closed and nothing is lost from the page.

### 2.3 Palette

Opened from the band's Search button; `command-input` is auto-focused. There is **no accent ring** on the
input: every computed box-shadow layer has spread 0 (`maxRingSpread 0`, `outline: none`). The search glyph
tints to the accent while focused: `rgb(14, 107, 95)` light / `rgb(87, 199, 182)` dark. Searching
“Health records” shows the corrected copy **“Clinical notes you can correct or delete”**. Frames:
`t24-palette-1440-{light,dark}.png`.

### 2.4 Vaccinations row actions

`/vaccinations` (demo, 40 rows): **exactly one `Manage` per row**, zero legacy `Edit` / `+ Add dose`
controls. At 1440 the header content right, cell content right and Manage right are all **1407 px**
(Δ 0), button height **28 px**; Manage opens the actions dialog offering **Edit this dose** and
**Add a dose for <pet>**, and both reach the existing `vaccination-form` (open + Escape back).
Frame: `t24-manage-1440-light.png`.

### 2.5 Home — solid forecast, overline KPI labels

- Forecast has **7 buckets** (`overdue` + six months). Every bucket with a value > 0 is a **solid bar**:
  no `fill-opacity` attribute, computed `fill-opacity 1`, computed `opacity 1`, fill from the tone token —
  light `rgb(179,38,30)` overdue / `rgb(161,96,0)` due soon / `rgb(14,107,95)` months;
  dark `rgb(255,122,112)` / `rgb(242,178,78)` / `rgb(87,199,182)`.
- The demo's zero month (April, 0 doses) keeps the approved **dashed zero placeholder** — a marker, not a
  bar; no bar anywhere uses transparency.
- Heavy month is annotated in text (`“May is the heavy month — 7 doses.”`) and the legend names every
  colour, including **“months ahead”**.
- KPI strip labels: computed **uppercase, 11 px, 700, letter-spacing 1.54 px**, muted
  `rgb(107,102,96)` light / `rgb(169,163,155)` dark; values/captions unchanged.

### 2.6 Responsive states with both demo badges (Appointments 1, Vaccinations 5)

| Metric | 1440 (light + dark) | 1280 | **1024** |
|---|---|---|---|
| sidebar | 280 | 280 | **248 expanded** |
| nav links | 5 | 5 | **5** |
| nav clientWidth / scrollWidth | fits (see layout suite) | **602 / 602** | **475 / 475** |
| last link right / actions left | — | 1058.7 / 1134 | **865.7 / 878 (12.3 px slack)** |
| clipped items | none | **[]** | **[]** |
| document / header / main overflow | 0 / 0 / 0 | **0 / 0 / 0** | **0 / 0 / 0** |
| breadcrumb | full `Household › Bella` visible | **full** (separator + pet visible) | **degraded to the “Household” link only** (separator/pet `display:none`, link 10 px, `href="/"`) |

Frames: `t24-band-1280-both-badges-light.png`, `t24-band-1024-both-badges-light.png`.

### 2.7 Focus, skip link, mark, page-title

- Selected+focused frames in **both themes** (`t24-focus-current-1440-{light,dark}.png` — current nav link
  focused; `t24-focus-selected-sidebar-1440-{light,dark}.png` — selected sidebar pet row focused). One
  focus style: `:focus-visible`, `outline: none`, accent ring `rgb(14,107,95) 0 0 0 2px` light /
  `rgb(87,199,182)` dark, on both regions; the selected row has weight 700 and a transparent background.
- **Single mark:** `petlog-mark` = 1, `band-brand` = 0 on every state.
- **Skip link:** first Tab focuses `skip-link`; Enter focuses `#main-content`.
- **page-title:** 14 routes checked — one `page-title` and one `h1` each, sr-only (≤2 px), not
  `aria-current`, old strings intact: Home, All pets, Bella (pet overview + 4 sections), Appointments,
  Vaccinations, Health Records, Journal, Profile, Page not found, Pet not found.

## 3 · Defects

**None found on the frozen tree.** One clarification, not a defect: the acceptance phrase “seven solid
forecast bars” is verified as *seven buckets, every positive bucket solid*; the demo's April bucket is
zero and therefore renders the approved dashed zero placeholder (t23's declared behaviour), never a
transparent bar.

## 4 · Assertion / supersession inventory

No code or test was changed in this pass. The frozen tree's changes since the last verified delivery
(t11) are all declared; the t12–t20 detail is in `verify-t21-report.md` §4 and is unchanged by t22/t23.
Delta added after t21:

| File | Change | Provenance |
|---|---|---|
| `e2e/pets.spec.ts` | **New** test: About card `Species`/`Breed` values, breed `null` → “Not recorded”, the band does not repeat the descriptor, `page-title` + breadcrumb intact. Additive `about-row-*` testids. No existing assertion changed. | t22 |
| `e2e/dashboard.spec.ts` | **New** test: “forecast bars are solid and the strip labels use the overline treatment (light + dark)”. The palette focus-cue assertion now **polls** the 120 ms glyph colour transition (same intent — flake fix). Additive `${testId}-label` testids. | t23 |
| `src/routes/dashboard/__tests__/dashboard-overview.test.tsx` | **New** unit test: every forecast bar solid, legend names the accent. | t23 |
| `src/routes/pets.$petId/page.tsx` (t22) | `+Species`/`+Breed` rows and AboutRow testids; lg About column 200→220 px (measured: breed dd 126/126 at 220, clipped at 200). | t22 |
| `src/routes/dashboard/{DueForecastCard,HomeKpiStrip}.tsx` (t23) | Solid `barFill` (fillOpacity branch deleted), “months ahead” legend entry, `uppercase` on the overline label. | t23 |

Consolidated inventory of every changed assertion in the frozen shell: `layout.spec` (nav 02 geometry,
scope-line pin, NAV-01 option C/breadcrumb/fit), `shell.spec` (option C, breadcrumb, scope-relative first
slot, pet home), `dashboard.spec` (palette t18 + t20 breadcrumb + t23 solid/labels), `journal.spec` ×2
(breadcrumb), `schedule.spec` (t14 Manage flows/edge/one-control + t20 breadcrumb), plus the unit tests
listed in `verify-t21-report.md` §4 and the two t22/t23 unit additions above.

- **Skips / `.only`:** `grep` over `e2e/` and `src/` = **0**.
- **Supersession count: one marker remains** — `e2e/layout.spec.ts:160`
  (“SUPERSESSION (owner-approved): the header hosts the ONLY sidebar toggle”). The obsolete title-pin
  supersession is **explained, not hidden**: nav 02 has no visible title (the h1 is sr-only), so a
  `title.left = main.left + 24` pin no longer exists; t12 → t15 → t16 each declared its replacement in
  turn, and the current assertions are stricter (sr-only h1 size, rule geometry, nav-start stability,
  exactly one current link). No assertion was silently relaxed anywhere.

## 5 · Captured frames (all in `docs/build/shots/`, sizes verified in-run and with `sips`)

| File | Size | State |
|---|---|---|
| `t24-home-1440-light.png` / `t24-home-1440-dark.png` | 1440×900 | Home, both themes (nav 02, solid forecast, overline labels) |
| `t24-pet-home-1440-light.png` / `t24-pet-home-1440-dark.png` | 1440×900 | pet home (Overview current, breadcrumb, About Species/Breed) |
| `t24-pet-section-1440-light.png` / `t24-pet-section-1440-dark.png` | 1440×900 | pet section (section current, Overview at rest) |
| `t24-palette-1440-light.png` / `t24-palette-1440-dark.png` | 1440×900 | palette: no input ring, glyph tint, corrected copy |
| `t24-manage-1440-light.png` | 1440×900 | one Manage per row, flush with the header edge |
| `t24-focus-current-1440-light.png` / `-dark.png` | 1440×900 | selected+focused current nav link |
| `t24-focus-selected-sidebar-1440-light.png` / `-dark.png` | 1440×900 | selected+focused sidebar pet row |
| `t24-band-1280-both-badges-light.png` | 1280×900 | five links, both badges, full breadcrumb, 602/602 |
| `t24-band-1024-both-badges-light.png` | 1024×768 | 248 sidebar, five links, both badges, degraded Household link, 475/475 |

## 6 · Gate timing vs the concurrent docs task (t25)

The gate table above was run on the frozen shell bytes at 09:13–09:14 (dist 09:11); `format:check` was
**PASS (263 files)** then. While this verification was finishing, the concurrently running docs task **t25**
began editing `e2e/README.md`; at 09:21 that file temporarily fails `format:check` (`Format issues found in
e2e/README.md`, mtime 09:21). No `src/**` or `e2e/**` code/test file is newer than the build
(`find src e2e -name '*.ts' -o -name '*.tsx' -o -name '*.css' -newer dist/index.html` → empty), so the
verified shell bytes are unchanged. The delivery gate should be re-run after t25 completes — this is a
docs-file formatting state owned by t25, not a shell finding.

## 7 · Artifacts and cleanup

- Harness: `docs/build/evidence/t24-verify.spec.ts` (removed from `e2e/` after the final run; the tree has
  no `src/**`/`e2e/**` file newer than the build). `t24-playwright.log` (89/89), `t24-visual-run.log`
  (4/4), `verify-t24-{light,dark,responsive,frames}.json`.
- Re-ran after cleanup: `pnpm typecheck` PASS · `pnpm lint` PASS (0 errors, 5 pre-existing warnings) ·
  `pnpm format:check` PASS.
- No git commands were run.
