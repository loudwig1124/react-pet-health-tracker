# t32 · Docs touch (final numbers) + delivery review after MERGE-01 — PASS

**Verdict: PASS — the frozen tree (including t27/t30/t31) is delivery-ready.** The record now cites the
final gate, the KPI strip delta and the MERGE-01 repair; the seven repaired sites render their intended
sizes, the guard is effective, the KPI strip is byte-identical to t29's reviewed version, and the earlier
findings stay closed. The reviewer implemented nothing in `src/**` and ran no git command; the only files
written are the docs below and this report.

## 0 · Snapshot (the bytes judged)

`dist/index.html` **2026-12-03 14:31:14** (the t31 build); `find src e2e -newermt '2026-12-03 14:25:00'`
returns only `e2e/README.md` (this docs pass), so the shell/test bytes are the t31-verified ones. Hashes
of the repaired/guarded/strip files:

| File | sha256 |
|---|---|
| `src/components/layout/AppSidebar.tsx` | `78aa8a68d18cae67be1d2da7a742e20428bdb342ac0730d2bb8e03c08c5ede89` |
| `src/components/app/RecordsTable.tsx` | `42ee5829ecd89e90b3bd921e6da980a7258c1070050cf3fc8ad092e6e6019e14` |
| `src/routes/journal/JournalPage.tsx` | `ca08535a4a2c18665368f70c51fd0c809196ccd5d6229e317a0f3cc78ec3aaa0` |
| `src/routes/dashboard/DashboardOverview.tsx` | `fa561aaa9b879ffdeb3ab083418e8f949c9dbd0c1b63f66f568f2580faf2912d` |
| `src/lib/__tests__/class-merge-guard.test.ts` | `9af5dffe125cee2a3f402596115d6a8b4aa6f927391b54f018c84ec4d1cfe735` |
| `e2e/typography.spec.ts` | `b46f2d4af0eb344ca1539a6c669a059890a7f00f1696734cf995ae3db444ccc7` |
| `src/routes/dashboard/HomeKpiStrip.tsx` | `03ceeaf6acb72d72125f31e4dd3f7fd3a4247d2a1ef5bcf0a5271deea5267840` (unchanged since t29) |
| `src/styles/tokens.css` | `e8b3e5834a3b5daddbb91af3bc31b5be3c983711deb55c2d977ee97d9923bf2f` (unchanged since t29) |
| `src/routes/dashboard/DashboardPage.tsx` | `bd076629a491952f08d245944833e1f7966e04ef5ee41e0ac45d9c0f1474946a` (unchanged since t29) |
| `e2e/layout.spec.ts` | `b6e751075dd2ca0704a60866bf16e4f5b75d6cbbd85d5f78d929a3725a8779df` |

Gate evidence: [`verify-t31-report.md`](./verify-t31-report.md) — **PASS**, no defects: typecheck · lint ·
format 267 · **514 Vitest / 66 files** · build **184.7/200 kB**, CSS 16.6/35, largest lazy 24.3/90,
DashboardOverview 7.3 · **92/92 Playwright** · typography harness 4/4 · guard probe RED→GREEN · no
console/page errors. The t31 report cites dist 14:25; the tree's current dist was rebuilt at 14:31:14 with
no source change, so the reviewed bytes are the same.

## 1 · Docs touch (DOC-01) — done in this pass

- **`docs/build/ACCEPTANCE.md`** — §9 header final gate is now **514 Vitest · 92/92 Playwright · 184.7 kB/200
  · 16.6 kB CSS/35**; the gate-reports row adds `verify-t28`/`verify-t31`; §9.1 adds the KPI strip +
  MERGE-01 bullet (40 px/700/tabular, one caption grammar, arrow retained; seven sites repaired, guard +
  typography spec; t31 verification); §9.2 history now ends at **t31 (final)** with t28 listed and the
  superseded t24 numeric row removed; §9.6 records t27/t30/t31 and the t25/t32 docs passes. Release one
  remains history at the top; the supersession inventory (§9.3) still names exactly one `SUPERSESSION`
  marker (`layout.spec.ts:160`) and explains the obsolete title-pin one.
- **`e2e/README.md`** — final gate **92/92**; adds the `typography.spec.ts` row and a **Guards** note for
  `class-merge-guard.test.ts` (t30 RED→GREEN probe logs); `GATE` examples use t31.
- **`README.md`** — final gate **92 tests**, **184.7 kB** first load (t31); the Home paragraph now names
  the 40 px/700/tabular numbers, the one caption grammar and the retained arrow, and records the
  MERGE-01 repair + its unit/e2e guards.
- No claim contradicts the code; every internal link resolves (0 broken); `pnpm format:check` PASS
  (266 files). No `src/**` file was edited by this pass.

## 2 · Delivery criteria

| Criterion | Result | Evidence |
|---|---|---|
| **Seven repaired sites render intended sizes** | **PASS** | t31 render table: sidebar status **12 px** beside the **14.5 px** name, Add pet **13**, empty state **12**, records date/treatment **13**, journal chip **13**, attention detail **12**, both themes; colours preserved (muted `rgb(107,102,96)`/`rgb(169,163,155)`, status red, chip ink). Code pattern: size outside `cn()` at `AppSidebar.tsx:127/297/361`, `RecordsTable.tsx:114/139`, `JournalPage.tsx:665`, `DashboardOverview.tsx:195-199` (`className={\`text-caption ${cn(…)}\`}`) |
| **Guard exists, is meaningful, would fail on a reintroduced collision** | **PASS** | `src/lib/__tests__/class-merge-guard.test.ts` scans every `src/**/*.tsx` `cn()` call (string/template/comment aware), detects size+colour tokens, reports `file:line`, and asserts `toEqual([])`; t31 probe `src/__t31-guard-probe.tsx` with `cn('text-caption text-muted-foreground')` → **RED exit 1** naming the file:line, deleted → **GREEN** (logs `t31-guard-probe-{fail,green}.log`); guard green in the full run (514 tests, 66 files). A broad read-only scan over `src/**/*.ts(x)` with an expanded colour set finds no residual real collision — only the variant-prefixed `xl:text-small` (excluded by design; it merges in its own variant group) and the guard test's own explanatory comment in a `.ts` file |
| **KPI strip unchanged** | **PASS** | `HomeKpiStrip.tsx`, `tokens.css` and `DashboardPage.tsx` hashes are identical to the t29-reviewed versions; t28's 40 px/700/tabular numbers, one caption grammar, one arrow per cell (hover + focus) and 2×2 layout remain; t31 dark JSON re-confirms 40 px values, exact captions and one arrow/cell |
| **Earlier findings stay closed** | **PASS** | t4 SHELL-01/SHELL-02/HOVER-01/NAV-01/BRAND-01 closed at t26; t21 D1 closed by t22; MERGE-01 closed by t30/t31 (seven rendered sizes + guard). The t30 repair touched only the seven sites and AppSidebar (idle implementer; no write collision) |
| **Hygiene** | **PASS** | `grep SUPERSESSION e2e src` = **1** (`layout.spec.ts:160`, header toggle); zero `test.skip`/`fixme`/`.only`; budget **184.7/200**, CSS **16.6/35**, largest lazy **24.3/90**; Playwright **92/92**, Vitest **514/66**; no console/page errors |
| **Record cites the final gate** | **PASS** | ACCEPTANCE §9 header/§9.2 final row, e2e README, README all cite 514/92/184.7/16.6 (the t24 numeric row removed; remaining 184.6 references are explicitly historical t21/t8 rows); the KPI strip line and the MERGE-01 repair+guard line are present; one supersession marker + obsolete title-pin explanation retained |
| **Reviewer implemented nothing in `src/**`, no git** | **PASS** | Only `docs/build/ACCEPTANCE.md`, `e2e/README.md`, `README.md` and this report were written; no source/test file changed; no git command was run |

## 3 · Observations (non-blocking)

- The guard's colour-token set covers the app's common text colours and all `text-status-*`; future colour
  tokens (e.g. another `text-*-foreground`) would need adding to the set. The rendered typography spec and
  the broad scan show no current gap; this is a small future-proofing note, not a defect.
- The historical gate rows (t5/t10/t12/t3/t8/t21/t28) keep their own numbers by design; the final gate row
  is t31 and the superseded t24 numeric row was removed per DOC-01.

## 4 · Verdict

**PASS — delivery-ready.** The record cites the t31 gate (514 Vitest, 92/92 Playwright, 184.7/200 kB,
16.6/35 kB CSS), the KPI strip delta and the MERGE-01 repair + guard; the seven repaired sites render
their intended sizes; the guard is effective; the strip is unchanged; exactly one supersession marker
remains with the obsolete title-pin one explained; no skips/`.only`; no `src/**` implementation by this
review. The owner authorises the commit.
