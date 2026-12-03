# t31 · Verify the MERGE-01 repair and its guard

Tree: `pet-health-react/` after t30 (seven `cn()` size/colour collisions repaired + guard) — no git
commands were run; the tree is uncommitted. Build under test: `dist/` written 2026-12-03 14:25; no
`src/`/`e2e/` code file is newer than it. Every frame was served by a Playwright-managed **fresh**
`vite preview` on an isolated port.

**Result: PASS — no defects found.** All seven sites render at their intended sizes in both themes, the
guard fails on a reintroduced collision and names the file:line, and there is no collateral.

## 1 · Gate table (fresh bytes)

| # | Command (from `pet-health-react/`) | Result | Evidence |
|---|---|---|---|
| 1 | `pnpm typecheck` | **PASS** exit 0 | — |
| 2 | `pnpm lint` (`oxlint`) | **PASS** 0 errors, 5 pre-existing `docs/design/**` warnings | — |
| 3 | `pnpm format:check` | **PASS** 267 files | — |
| 4 | `pnpm test` (**including the new guard**) | **PASS** 66 files / **514 tests** | — |
| 5 | `pnpm build` + size gate | **PASS** | numbers below |
| 6 | `PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=63867 pnpm exec playwright test --workers=1` (full suite, fresh managed preview) | **PASS 92/92** in 2.7 m | `t31-playwright.log` |
| 7 | `PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=<free> pnpm exec playwright test e2e/t31-verify.spec.ts --workers=1` (typography harness) | **PASS 4/4** in 19.4 s | `t31-visual-run2.log` |

### Size (gzip, `dist/`)

| Metric | Measured | Limit | Verdict |
|---|---|---|---|
| **First load (shell + `/`)** | **184.7 kB** | 200.0 kB | PASS |
| Initial CSS | **16.6 kB** | 35.0 kB | PASS |
| Largest lazy chunk | 24.3 kB (`write-helpers`) | 90.0 kB | PASS |
| `DashboardOverview` island | 7.3 kB | 90.0 kB | PASS |
| All JS chunks | 345.2 kB / 84 files | — | — |

No console or page error in any run (the shared fixture console guard is active).

## 2 · The seven repaired sites, measured from the render (1440, both themes)

Evidence `verify-t31-light.json`, `verify-t31-dark.json`, `verify-t31-empty.json`; frames
`docs/build/shots/t31-*.png`.

| Site | Element measured | light | dark | Verdict |
|---|---|---|---|---|
| Sidebar pet status | status span in the Bella row | **12 px**, muted `rgb(107,102,96)`, `text-caption` | **12 px**, muted `rgb(169,163,155)` | PASS |
| Sidebar pet name (reference) | name span | **14.5 px** | 14.5 px | name > status PASS |
| Sidebar Add pet | label span (`sidebar-add-pet span`) | **13 px**, `text-small` | 13 px | PASS |
| Sidebar empty state | `sidebar-pets-empty span` (owner-only household) | **12 px**, `text-caption` | — (same token) | PASS |
| Records date cell | first data row `td:first-child span` | **13 px**, `text-small`, cell muted `rgb(107,102,96)` | 13 px, muted `rgb(169,163,155)` | PASS |
| Records treatment cell | `td:nth-child(5) span` | **13 px**, `text-small` | 13 px | PASS |
| Journal filter chip | first `button[aria-pressed]` | **13 px**, `text-small`, active ink `rgb(27,26,24)`, height 32, 8 chips | 13 px, ink `rgb(244,241,236)` | PASS |
| Attention detail | `attention-row-*` second line | **12 px**, `text-caption`, `text-status-overdue` `rgb(179,38,30)` | 12 px, `rgb(255,122,112)` | PASS |

Layout sanity: sidebar row stays **52 px**; document overflow 0 on Home, records and journal; the
screenshot crops show no spacing that reads broken (`t31-sidebar`, `t31-records`, `t31-journal-chips`,
`t31-attention`, `t31-sidebar-empty`, each 1440 light+dark except the empty state).

**Fix pattern confirmed:** each size is a plain class (or plain child span) and the colour stays inside
`cn()` — `AppSidebar.tsx:127` (Add pet), `:294` (empty state span), `:361` (status), `RecordsTable.tsx:114`
(date), `:139` (treatment), `JournalPage.tsx:665` (chip), `DashboardOverview.tsx:197` (attention detail).
**No `!important`** in any repaired file.

## 3 · The guard actually fails on a reintroduced collision

`src/lib/__tests__/class-merge-guard.test.ts` scans every `src/**/*.tsx` `cn(` call (string/template/comment
aware; variant-prefixed classes excluded), collects a `MergeCollision { file, line, sizes, colours }` when a
custom size token and a colour token share one call, and asserts:

```ts
expect(
  collisions,
  collisions.length === 0
    ? ''
    : `tailwind-merge would drop the size token(s):\n${report}\n\nPut the size in a plain className (or a colour-free wrapper) and pass the colour separately.`,
).toEqual([])
```

where `report` is `${collision.file}:${collision.line} — ${sizes} + ${colours}`.

**Probe demonstration (temporary, removed):** a probe file
`src/__t31-guard-probe.tsx` was added with `cn('text-caption text-muted-foreground')`, then
`pnpm exec vitest run src/lib/__tests__/class-merge-guard.test.ts`:

- **RED** (probe present, exit 1) — `docs/build/evidence/t31-guard-probe-fail.log`:
  `AssertionError: tailwind-merge would drop the size token(s): src/__t31-guard-probe.tsx:4 — text-caption + text-muted-foreground`
  (the guard names **file:line** and the dropped/rejected tokens as required).
- **GREEN** (probe deleted, exit 0) — `docs/build/evidence/t31-guard-probe-green.log`: 1 test passed.

The probe was deleted immediately after the check; no code newer than the build exists.

## 4 · No collateral

- **KPI strip unchanged:** all four values still computed **40 px**, the four captions are the agreed
  grammar (`Pets in the household` / `Pets with a past-due dose` / `Pets due within the 30-day window` /
  `Visits booked Mon–Sun`), each cell still has one hover arrow (`opacity 0` at rest).
- No document horizontal overflow on Home, records or journal; sidebar/table/chip heights unchanged
  (sidebar row 52, chip 32).
- No console/page errors.

## 5 · Changed assertions / guard inventory

- **Added (t30):** `src/lib/__tests__/class-merge-guard.test.ts` (new guard; Vitest now **66 files / 514
  tests**) and `e2e/typography.spec.ts` (2 tests; full Playwright now **92/92**). No existing assertion was
  changed. No unit/e2e assertions were changed by this verification.
- **No skips, no `.only`, no `test.fixme`** in `e2e/` or `src/` (grep = 0).
- **Supersessions:** one `SUPERSESSION` marker remains — `e2e/layout.spec.ts:160` (owner-approved header
  hosts the only toggle). The second documented relaxation (the h1 title-pin) is obsolete rather than
  relaxed: nav 02 has no visible title (sr-only h1), and t12 → t15 → t16 each declared a stricter
  replacement; nothing was silently relaxed and this pass adds no relaxation.
- **No new dependency** (the guard test uses `node:fs`/`node:path` only), no `!important` added.

## 6 · Captured frames (all in `docs/build/shots/`, sizes verified in-run and with `sips`)

| File | Size | Content |
|---|---|---|
| `t31-sidebar-1440-light.png` / `t31-sidebar-1440-dark.png` | 280×900 | sidebar: 14.5 px names, 12 px status lines, 13 px Add pet |
| `t31-records-1440-light.png` / `t31-records-1440-dark.png` | 1112×329 | records table: 13 px date/treatment cells |
| `t31-journal-chips-1440-light.png` / `t31-journal-chips-1440-dark.png` | 200×290 | journal filter chips: 13 px, active ink |
| `t31-attention-1440-light.png` / `t31-attention-1440-dark.png` | 712×320 | attention card: 12 px status detail, tone colour |
| `t31-sidebar-empty-1440-light.png` | 280×900 | sidebar empty state: 12 px caption |

## 7 · Artifacts and cleanup

- Harness: `docs/build/evidence/t31-verify.spec.ts` (removed from `e2e/` after the final run; no
  `src/**`/`e2e/**` code file newer than the build). Logs `t31-playwright.log` (92/92),
  `t31-visual-run2.log` (4/4), guard probe logs above; JSON `verify-t31-{light,dark,empty,frames}.json`.
- Re-ran after cleanup: typecheck, lint, format, vitest (see task update).
- No git commands were run.
