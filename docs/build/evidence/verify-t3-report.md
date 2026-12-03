# t3 · P4 verification report — adopted shell (nav 01 + D1 + Home KPI Trends)

Tree: `pet-health-react/` as delivered by t1 (`2201016…`-free — no git commands were run, per the
task rule; the tree is uncommitted). Build under test: `dist/` written 2026-12-02 23:06, no `src/`
file newer than it. All renders below are of this build, served by a Playwright-managed **fresh**
`vite preview` on an isolated free port (never a stale preview).

## 1 · Gate table

| # | Command (from `pet-health-react/`) | Result | Evidence |
|---|---|---|---|
| 1 | `pnpm typecheck` (`tsc -b`) | **PASS** exit 0 | — |
| 2 | `pnpm lint` (`oxlint`) | **PASS** 0 errors, 5 pre-existing `docs/design/**` warnings | — |
| 3 | `pnpm format:check` (`oxfmt`) | **PASS** 262 files | — |
| 4 | `pnpm test` (`vitest run`) | **PASS** 65 files / **510 tests** | — |
| 5 | `pnpm build` (`tsc -b` + `vite build` + size gate) | **PASS** | size gate below |
| 6 | `PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=51026 pnpm exec playwright test --workers=1` (full suite, Playwright-managed fresh preview) | **PASS 83/83** in 2.5 m | `docs/build/evidence/verify-t3-playwright.log` |
| 7 | `PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=<free> pnpm exec playwright test e2e/t3-verify.spec.ts --workers=1` (verification harness: screenshots + hand-driving) | **PASS 8/8** in 53.8 s | `docs/build/evidence/verify-t3-visual-final.log` |

### Size (gzip, `node scripts/check-size.mjs`)

| Metric | Measured | Limit | Verdict |
|---|---|---|---|
| **First load (shell + `/`)** | **184.8 kB** | 200.0 kB | PASS |
| Initial CSS | 16.8 kB | 35.0 kB | PASS |
| Largest lazy route chunk | 24.3 kB (`write-helpers`) | 90.0 kB | PASS |
| `DashboardOverview` (Home island) | 7.7 kB | 90.0 kB | PASS |
| All JS chunks | 344.7 kB / 83 files | — | — |
| Eager-shell content (no table/calendar/palette/chart/motion markers) | leaked: none | — | PASS |

No dependency, CDN or webfont was added: `index.html`/`index.css`/tokens contain local imports only and
`font-sans` is the system stack; the suite's `no-network.spec` passes (1 local request, 0 external).

## 2 · Screenshots (all in `docs/build/shots/`)

| Frame | Path | Size |
|---|---|---|
| Home 1440 light | `t3-home-1440-light.png` | 1440×900 |
| Home 1440 dark | `t3-home-1440-dark.png` | 1440×900 |
| Home 1280 light | `t3-home-1280-light.png` | 1280×900 |
| Home 1280 dark | `t3-home-1280-dark.png` | 1280×900 |
| Home 1024 light | `t3-home-1024-light.png` | 1024×768 |
| Home 1024 dark | `t3-home-1024-dark.png` | 1024×768 |
| Home 900 light (forced rail) | `t3-home-900-light.png` | 900×800 |
| Home 900 dark (forced rail) | `t3-home-900-dark.png` | 900×800 |
| Sidebar @280 light (1280) | `t3-sidebar-280-1280-light.png` | 280×900 |
| Sidebar @280 dark (1280) | `t3-sidebar-280-1280-dark.png` | 280×900 |
| Sidebar @248 light (1024) | `t3-sidebar-248-1024-light.png` | 248×768 |
| Sidebar @248 dark (1024) | `t3-sidebar-248-1024-dark.png` | 248×768 |
| **Selected sidebar pet + focused, light** (never rendered in the design round) | `t3-focus-selected-sidebar-1440-light.png` | 1440×900 |
| **Selected sidebar pet + focused, dark** | `t3-focus-selected-sidebar-1440-dark.png` | 1440×900 |
| **Focused nav survivor, light** | `t3-focus-survivor-1440-light.png` | 1440×900 |
| **Focused nav survivor, dark** | `t3-focus-survivor-1440-dark.png` | 1440×900 |
| Skip link focused | `t3-skip-link-focused-1440-light.png` | 1440×900 |
| 1024 band with BOTH badges | `t3-nav-1024-both-badges-light.png` | 1024×768 |
| Scoped Vaccinations 1280 (overline dropped) | `t3-scoped-vaccinations-1280-light.png` | 1280×900 |
| Scoped Vaccinations 1024 (overline dropped) | `t3-scoped-vaccinations-1024-light.png` | 1024×768 |

No nav item can be *selected* by design (the current section leaves the nav, plan §1), so the
“selected + focused” frames capture the actual selected state — the band `h1` with
`aria-current="page"` and the selected sidebar pet row (700 + accent avatar ring) — with that same
row focused (2 px accent ring), plus a focused surviving nav link. Both themes.

**Before / after pair:** before = `docs/build/shots/m5-1440-dashboard.png` (old shell: “Pet Health
Tracker”, 64 px header, a filled active sidebar row, content `PageHeading`, four tinted KPI cards);
after = `docs/build/shots/t3-home-1440-light.png` (PetLog band + h1, 280 px Quiet column, flat KPI
strip, 7-bar forecast, 10-week rhythm). Design references: `docs/design/nav/01-title-band/home-light-1440.png`
and `docs/design/home/kpi-trends/screenshots/home-kpi-trends-1440-light.png`.

## 3 · What I saw

- **Band, 1440 light/dark:** 76 px one-row band; brand mark in the 24 px gutter, h1 (“Home”) with the
  `HOUSEHOLD · 6 PETS` overline and the 2 px accent rule; four sibling links (Appointments,
  Vaccinations + badge 5, Health Records, Journal) at one 500 weight and `--nav-link` colour; right
  cluster search / theme / avatar / the only sidebar toggle. No selected or hover fill anywhere.
- **Sidebar, 280/248:** brand row mark + wordmark, `PETS` overline, `All pets` + count 6, six 52 px
  single-line rows with 32 px avatars, status right-aligned in tabular figures with dot + text,
  `Add pet` under the last row. Selected = 700 ink + 2 px accent avatar ring (offset 2). Width steps
  measured exactly **280 / 280 / 248 / 72** at 1440 / 1280 / 1024 / 900 (`verify-t3-visual-*.json`).
- **Home, 1440/1280:** flat 4×1 strip (Pets 6, Overdue 2, Due soon 3, Visits this week 2), **7-bar**
  forecast (Overdue 2, Dec 3, Jan 7, Feb 2, Mar 1, Apr 0, May 7 — the design's 2/3/7/2/1/0/7), a
  10-dot logging rhythm (60 entries · 90 days, 13 this week, 11 last week, 4.6/week), needs-attention,
  next visit and recent journal. The KPI values, chart data and heavy-month caption are the design's
  numbers.
- **1024/900:** strip 2×2, forecast + needs-attention keep the width, logging/next-visit/recent
  journal are CSS-hidden below 1200 (design's rule); 900 forces the 72 px rail. Dark is complete at
  every width; no light surface survives.
- **Focus states (never rendered before):** exactly **one** focus style — 2 px accent ring
  (`box-shadow … rgb(14,107,95) 0 0 0 2px` light / `rgb(87,199,182)` dark), `outline: none`,
  `:focus-visible` true — on both the focused nav survivor and the focused sidebar row.
- **Overline:** visible at 1440 expanded and in the rail; dropped at 1280/1024 expanded (the mock's
  documented trade-off). `page-title` is one node on every route with the old strings.

## 4 · Driven by hand (evidence JSON in `docs/build/evidence/`)

| Check | Result | Evidence |
|---|---|---|
| Current section leaves the nav; h1 carries `aria-current="page"` | PASS — e.g. on `/appointments` the nav is Home / Vaccinations / Health Records / Journal and the h1 is “Appointments” with `aria-current="page"`; the same holds for every section and for scoped pet routes (section = overline) | `verify-t3-titles.json` |
| Four survivors do not read disabled | PASS — no `aria-disabled`/`:disabled`/`pointer-events:none`; weight 500; contrast **8.15:1** light, **9.74:1** dark | `verify-t3-scope.json` |
| Sidebar pet → Appointments lands on that pet's appointments | PASS — `/pets/demo-pet-bella` → `/pets/demo-pet-bella/appointments`, h1 “Bella”, overline “Appointments”, nav hrefs stay scoped | `verify-t3-scope.json` |
| Home clears it | PASS — `/` with no `aria-current` in the sidebar and no pet in any nav href | `verify-t3-scope.json` |
| Reload + deep link keep the scope | PASS — `/pets/demo-pet-bella/vaccinations` before and after reload: h1 “Bella”, overline “Vaccinations”, scoped nav hrefs | `verify-t3-scope.json` |
| Skip link reaches content | PASS — first Tab focuses `skip-link` (“Skip to content”, 120×36, slides into view), Enter focuses `#main-content` (`app-scroll`) | `verify-t3-skip-toggle-fill.json` |
| Toggle exists only in the band | PASS — header 1 / sidebar 0 at 1440 and 1024; 0 everywhere at 900 (forced rail); `aria-expanded` + `aria-controls="pets-sidebar"`, click collapses/expands | `verify-t3-skip-toggle-fill.json` |
| No fill | PASS — selected row `background-color: rgba(0,0,0,0)`, `background-image: none`, in rest and hover; nav links transparent at rest and hover; selection = 700 + avatar ring | `verify-t3-skip-toggle-fill.json` |
| `page-title` on every route, old strings, one `h1` | PASS — 13 routes: Home / All pets / pet name / Appointments / Vaccinations / Health Records / Journal / Profile / Page not found; one `page-title` and one `h1` each; `page-section` overline correct | `verify-t3-titles.json` |
| `page-title` reference gate | PASS — 48 occurrences in 12 e2e files + 34 in 9 `src/` files all resolve; runtime checked on all 13 routes | `verify-t3-titles.json` |
| 7-bar forecast / 10-week rhythm | PASS — 7 groups (`overdue` + current month … +5) with values 2/3/7/2/1/0/7; 10 `r=2.4` dots; both charts `role="img"` with title+desc | `verify-t3-visual-light.json` |
| 1024 band with both badges | **FAIL (variant)** — see defect F1 | `verify-t3-nav-fit-1024.json`, `t3-nav-1024-both-badges-light.png` |

## 5 · The seven declared e2e supersessions (audit)

The shell declared two (`layout.spec`) and Home five (`dashboard.spec` + unit tests). Each is
genuinely forced by the adopted design; none silently weakens coverage. Grep confirms **only**
`e2e/layout.spec.ts:97` and `:105` carry a SUPERSESSION marker.

| # | Supersession | Forced by | Verdict |
|---|---|---|---|
| S1 | `layout.spec`: h1 no longer pinned at `main.left + 24`; band brand holds the gutter and the h1 follows it; new pin test (nav row start ≤ 4 px across routes) | band owns the h1 outside `<main>` | forced; coverage adapted (+ pin test) |
| S2 | `layout.spec`: “header hosts no toggle” reverses → header 1, sidebar 0 | band owns the only toggle (plan §3) | forced; added sidebar-zero assertion |
| H1 | `dashboard.spec`: top-nav `aria-current` → band `page-title` `aria-current` + `page-section` “Vaccinations” | plan §1 mitigation 1 | forced; assertion still present on the marker |
| H2 | recent-journal cap 3/4/5/6 → 1024 layout test; **1440 = 6 and 1280 = 5 rows still asserted**, <1200 secondary cards hidden | design `docs/design/home/kpi-trends/NOTES.md` §1024 (logging + bottom-right stack hidden) | forced; coverage migrated + 1024/900 visibility tests added |
| H3 | first-run sample signal `dashboard-pets` → `counter-pets` (6) | Home pets roster removed; sidebar owns the roster (KPI signal board; REVIEW rejects roster duplication) | forced; counter reads the seeded pets |
| H4 | `dashboard-page` empty signal → `dashboard-onboarding` | designed empty Home (`kpi-trends` empty frame) | forced; new test is stronger (onboarding + zero counters + both empty panels + actions + no duplicate empty list) |
| H5 | overview pets-card test → forecast + rhythm tests | same roster removal | forced; replacement asserts 7-bar data subset, role=img/desc, legend, heavy month, and the wider journal read; 7-bar cardinality is covered by `src/lib/__tests__/home-signals.test.ts:139,148,218` |

The other changed e2e assertions (shell screen labels 5→4 + `topnav-home` count 0, header 76 px,
360/404 nav target, journal/schedule `topnav-*` → `page-title`/`page-section`, reduced-motion hover on
the first survivor, Home-clears-scope via `band-brand`) are contract adaptations with equal or
stronger assertions, not relaxations. `perf.spec` is unchanged.

## 6 · Defects and observations

### F1 · MEDIUM — 1024 band overflows by 9 px when **both** badges are present; “Journal” clips

- Measured on the demo household + one visit today (the realistic both-badges state), 1024×768,
  sidebar expanded at 248:
  - nav `clientWidth 386`, `scrollWidth 395` → **9 px internal overflow**;
  - last link `topnav-journal` spans x 782.0 → **838.6**, nav right edge 830 → **~8.6 px clipped at
    rest** (`scrollLeft 0`); the clipped letter sits under the right cluster in
    `docs/build/shots/t3-nav-1024-both-badges-light.png`;
  - page/document overflow is still 0 and `main` overflow 0; at 1440/1280 the nav fits exactly
    (669/669, 559/559).
- The t1 report claimed “at 1024 with BOTH badges nav scrollWidth 387 vs client 386”; on the current
  bytes and with both badges visible it is **395 vs 386**. The 1 px claim does not hold.
- Code: `src/components/layout/AppTopNav.tsx:123` (`overflow-x-auto` inside the band),
  `:134-156` (nav item padding `px-1.5`, plus badges on two items), title pin `:99`
  (`lg:min-w-[120px]`). The nav being a scroller is the declared fallback, but plan risk #1 asked for
  a measured fit at 1024; the last label is visibly clipped.
- Fix owner: **shell implementer (t1)** — needs a metric choice (e.g. nav item `px-1` below 1280,
  which saves 16 px across four items, or a 110 px title pin), then `layout/shell` e2e + a fresh
  1024 screenshot. Not repaired by the verifier: it changes a measured design metric, so it returns
  to the code owner per the task rule.

### O1 · LOW — pet-scoped section identity disappears at 1024–1439 with the sidebar expanded

- On `/pets/demo-pet-bella/vaccinations` at 1280 and 1024 the overline renders `display:none`
  (`src/index.css:129-133`) **and** the current section has left the nav
  (`src/lib/shell.ts:240-247`), so the band prints only “Bella”; `Vaccinations` appears nowhere in
  the header (`header.innerText` = “Bella Home Appointments Health Records Journal D”). At 1440 the
  overline prints “VACCINATIONS”. Screenshots `t3-scoped-vaccinations-1280/1024-light.png`;
  `verify-t3-observations.json`.
- This is the literal interaction of plan §1 (“the current section leaves the nav”) with the mock's
  <1440 overline drop; the 01 mock instead kept the active section in the nav on pet routes (t1
  flagged the divergence). Reviewer/owner to decide: keep as the accepted cost, or keep the section
  in the nav on pet routes.

### O2 · LOW — the PetLog mark appears twice at 1440/1280 (sidebar brand + band brand)

- `src/components/layout/AppSidebar.tsx:147-158` renders mark + wordmark; `AppTopNav.tsx:88-98`
  renders the mark again as `band-brand` (the Home affordance now that Home leaves the nav). The
  plan's P1 describes the band zones as h1/overline + nav + right cluster, and the 01 mock shows one
  brand; but `layout.spec.ts:100` deliberately pins the band brand as the gutter holder. Declared in
  t1's report, not silent. Reviewer to judge plan fidelity.

### O3 · LOW — Home order/report mismatch: quick log renders **above** the KPI strip

- Current bytes: `src/routes/dashboard/DashboardOverview.tsx:446-452` (Quick log slot) before
  `:448` (`HomeKpiStrip`), while t2's output describes “strip → quick log → forecast + rhythm” and
  the design mock puts the quick-log controls on the greeting row with the strip immediately below.
  Functionally fine and plan-neutral (P3 names the strip and the two charts, not their order), but
  the claim and the bytes disagree; the reviewer may want the report corrected or the order aligned.

## 7 · Limitations

- No git commands were run (task rule), so “unchanged elsewhere” is evidenced by the full suite and
  by file/source inspection, not by a diff.
- Screenshots use the seeded demo household; the 1024 both-badges state adds one visit today to the
  demo seed through the same raw fixture writer the e2e suite uses.
- `docs/build/evidence/t3-verify.spec.ts` is the temporary harness kept for reproduction (it was
  removed from `e2e/` after the run; `pnpm lint`/`format:check`/`typecheck` were re-run green on the
  final tree).
