# t28 · Verify the KPI strip emphasis and caption grammar

Tree: `pet-health-react/` after t27 (KPI emphasis + caption pass) and t25 (docs re-read) — no git commands
were run; the tree is uncommitted. Build under test: `dist/` written 2026-12-03 09:37; the only code
changes since the t24 gate are t27's (`HomeKpiStrip.tsx`, `tokens.css`, `dashboard.spec.ts`). Every frame
was served by a Playwright-managed **fresh** `vite preview` on an isolated port.

**Result: PASS — no defects found.** The strip was read from the render, not from CSS.

## 1 · Gate table (fresh bytes)

| # | Command (from `pet-health-react/`) | Result | Evidence |
|---|---|---|---|
| 1 | `pnpm typecheck` | **PASS** exit 0 | — |
| 2 | `pnpm lint` | **PASS** 0 errors, 5 pre-existing `docs/design/**` warnings | — |
| 3 | `pnpm format:check` | **PASS** 264 files | — |
| 4 | `pnpm test` | **PASS** 65 files / **513 tests** | — |
| 5 | `pnpm build` + size gate | **PASS** | numbers below |
| 6 | `PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=50458 pnpm exec playwright test --workers=1` (full suite, Playwright-managed fresh preview) | **PASS 90/90** in 2.4 m | `t28-playwright.log` |
| 7 | `PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=<free> pnpm exec playwright test e2e/t28-verify.spec.ts --workers=1` (strip harness) | **PASS 4/4** in 25.9 s | `t28-visual-run.log` |

### Size (gzip, `dist/`)

| Metric | Measured | Limit | Verdict |
|---|---|---|---|
| **First load (shell + `/`)** | **184.7 kB** | 200.0 kB | PASS |
| Initial CSS | **16.6 kB** | 35.0 kB | PASS |
| Largest lazy chunk | 24.3 kB (`write-helpers`) | 90.0 kB | PASS |
| `DashboardOverview` island | 7.3 kB | 90.0 kB | PASS |
| All JS chunks | 345.2 kB / 84 files | — | — |

No console or page error occurred in any run (shared fixture console guard active everywhere).

## 2 · The rendered strip (demo household, measured in both themes)

Evidence: `verify-t28-strip.json`, `verify-t28-responsive.json`, `verify-t28-arrow.json`,
`verify-t28-frames.json`; frames `docs/build/shots/t28-*.png`.

### 2.1 Numbers are the hero

| Cell | value | computed | colour (light / dark) | contrast (light / dark) |
|---|---|---|---|---|
| Pets | 6 | **40 px / 700 / tabular-nums** | ink `rgb(27,26,24)` / `rgb(244,241,236)` | **17.39 / 14.23** |
| Overdue | 2 | 40 px / 700 / tabular-nums | red `rgb(179,38,30)` / `rgb(255,122,112)` | **6.54 / 6.31** |
| Due soon | 3 | 40 px / 700 / tabular-nums | amber `rgb(161,96,0)` / `rgb(242,178,78)` | **5.01 / 8.59** |
| Visits this week | 1 | 40 px / 700 / tabular-nums | accent `rgb(14,107,95)` / `rgb(87,199,182)` | **6.39 / 7.82** |

- One row at **1440**: all four cells share top **199**; strip top 198 / bottom 300; **cell height 100 px**
  (both themes).
- Labels are **11 px / 700 / uppercase**, captions **12 px**, both muted
  (`rgb(107,102,96)` light / `rgb(169,163,155)` dark, contrast **5.68 / 6.41** — AA). The 40 px number is
  the largest text in every cell; the greeting stays 28 px (`text-stat`) as t27 intended.
- 1024: approved **2×2** (unique tops `[265, 365]`, cell heights 100/100/101/101), no overflow X/Y,
  captions full (clientWidth = scrollWidth, single 16 px line). 900: same 2×2, no overflow.
  Document overflow 0 at every width. (The brief's “1024 four columns” is not the frozen layout; t27 kept
  the approved 2×2 and this render confirms it fits.)

### 2.2 Captions — one grammar, no duplicated count

Exact rendered copy (browser text, all four):

1. **Pets in the household**
2. **Pets with a past-due dose**
3. **Pets due within the 30-day window**
4. **Visits booked Mon–Sun**

All four are “noun + scope” phrases; each says what its number counts and none repeats the value. The old
per-cell “2 doses past due” detail is **absent everywhere**; the only dose wording is the category phrase
“Pets with a past-due dose”, consistent with the other three. The window length follows the setting (30).

### 2.3 Hover arrow — present in all four, on hover and on keyboard focus

- Every cell has exactly **one** arrow `svg`, `opacity 0` at rest, with `group-hover` + `group-focus-visible`
  classes intact (behaviour unchanged).
- Pointer: hovering each cell in turn gives arrow `opacity 1` in all four; frame
  `t28-hover-1440-light.png` (pointer over Overdue; arrow visible, cell hover tint).
- Keyboard: 27 Tabs reach `counter-overdue`; the arrow is `opacity 1`, `:focus-visible` true, ring
  `rgb(14,107,95) 0 0 0 2px`, `outline: none`; frame `t28-focus-1440-light.png`.

### 2.4 No regression elsewhere on Home

- Forecast and logging rhythm both render **below** the strip (tops 324 vs strip bottom 300) and are
  visible at 1440 in both themes; quick log still rides the greeting row (same row, measured geometry).
- No console errors.

## 3 · Defects

**None found.** The strip emphasis (40 px numbers, 100 px cells), caption grammar, tone colours/contrast,
arrow behaviour and Home context all match the brief.

## 4 · Assertion / supersession inventory

- t27 changed code (strip token + captions) and **added one e2e test** (“KPI strip: the number is the hero,
  one caption grammar, arrows stay (light + dark)”, `e2e/dashboard.spec.ts:342`) plus additive
  `text-kpi`/label testids. **No existing assertion changed**; no unit test changed (513 tests, same count
  as t24). t25 was docs-only.
- **No skips, no `.only`, no `test.fixme`** in `e2e/` or `src/` (grep = 0).
- **Supersession count: one marker remains** — `e2e/layout.spec.ts:160` (owner-approved header-toggle
  supersession). The second documented relaxation (the h1 title-pin) is obsolete rather than relaxed: nav
  02 has no visible title (sr-only h1), and t12 → t15 → t16 each declared a stricter replacement; nothing
  was silently relaxed, and this pass adds no relaxation. (Consistent with t24/t25's ACCEPTANCE record.)

## 5 · Captured frames (all in `docs/build/shots/`, sizes verified in-run and with `sips`)

| File | Size | Content |
|---|---|---|
| `t28-home-1440-light.png` / `t28-home-1440-dark.png` | 1440×900 | Home with the emphasised strip, forecast/rhythm below, quick log on the greeting row |
| `t28-strip-1440-light.png` / `t28-strip-1440-dark.png` | 1112×102 | strip-only crop (four cells, one row) |
| `t28-home-1024-light.png` | 1024×768 | Home at 1024 (2×2 strip) |
| `t28-strip-1024-light.png` | 728×203 | 2×2 strip crop, nothing clipped |
| `t28-home-900-light.png` | 900×800 | Home at the forced rail |
| `t28-strip-900-light.png` | 796×203 | 2×2 strip crop at 900 |
| `t28-hover-1440-light.png` | 1440×900 | pointer over the Overdue cell; hover arrow visible |
| `t28-focus-1440-light.png` | 1440×900 | keyboard focus on the Overdue cell; arrow + accent focus ring |

## 6 · Artifacts and cleanup

- Harness: `docs/build/evidence/t28-verify.spec.ts` (removed from `e2e/` after the final run; no `src/**`
  or `e2e/**` code file is newer than the build). Logs `t28-playwright.log` (90/90),
  `t28-visual-run.log` (4/4); JSON `verify-t28-{strip,responsive,arrow,frames}.json`.
- Re-ran after cleanup: typecheck, lint, format (see the task update).
- No git commands were run.
