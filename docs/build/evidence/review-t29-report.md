# t29 · Final review of the KPI strip delta (delivery binds t27)

**Verdict: needs_revision.** The KPI strip delta itself is correct and fully evidenced, but the final
whole-tree pass found that the exact `tailwind-merge` size/colour collision t27 worked around **in the
strip** still silently drops custom type sizes in other shell surfaces. The frozen tree is therefore not
delivery-ready until that class of bug is fixed (or explicitly accepted) and the gate re-run.

The reviewer implemented nothing and ran no git command. The only file written is this report.

## 0 · Snapshot (the bytes judged)

`dist/index.html` **2026-12-03 09:41:13** (the t28 build). `find src e2e -type f -newermt '2026-12-03
09:37:00'` returns nothing, so the shell/test bytes are the t28-verified ones. Hashes of the strip files:

| File | sha256 |
|---|---|
| `src/routes/dashboard/HomeKpiStrip.tsx` | `03ceeaf6acb72d72125f31e4dd3f7fd3a4247d2a1ef5bcf0a5271deea5267840` |
| `src/routes/dashboard/DashboardPage.tsx` | `bd076629a491952f08d245944833e1f7966e04ef5ee41e0ac45d9c0f1474946a` |
| `src/styles/tokens.css` | `e8b3e5834a3b5daddbb91af3bc31b5be3c983711deb55c2d977ee97d9923bf2f` |
| `src/routes/dashboard/DueForecastCard.tsx` | `59de3de0f67cd59afb579a04272a03a6db812be6123352413255fe2fbe8e2843` |
| `src/routes/dashboard/LoggingRhythmCard.tsx` | `6955a07428bd9d459d5a03f4b884b81d6822840e1d760a1954bc70c2d4ca43cf` |
| `e2e/layout.spec.ts` | `b6e751075dd2ca0704a60866bf16e4f5b75d6cbbd85d5f78d929a3725a8779df` |

Gate evidence: [`verify-t28-report.md`](./verify-t28-report.md) (PASS on the strip) and its JSON
(`verify-t28-{strip,responsive,arrow,frames}.json`), `t28-playwright.log` (90/90),
`t28-visual-run.log` (4/4), frames `docs/build/shots/t28-*.png`. Gate: typecheck · lint · format ·
**513 Vitest / 65 files** · build **184.7 kB/200**, CSS 16.6/35, largest lazy 24.3/90 · **90/90
Playwright** · 4/4 harness · no console/page errors.

## 1 · KPI strip delta — all criteria pass

| Criterion | Result | Evidence |
|---|---|---|
| **Numbers hero** — 40/700/tabular, loudest in every cell; greeting stays 28 | **PASS** | `HomeKpiStrip.tsx:14-18,95-101` puts `text-kpi` on the colour-free wrapper and the tone on `NumberTicker`; `tokens.css:336-343` defines `--text-kpi: 40px/44px/700`; `DashboardPage.tsx:71` still `text-stat` (28); t28 §2.1 measured 40px/700/tabular in all four cells both themes and greeting 28 |
| **Caption grammar** — one shape, each states what it counts, no repeated count, dose detail absent | **PASS** | `HomeKpiStrip.tsx:28-33,146-181`: “Pets in the household” · “Pets with a past-due dose” · “Pets due within the ${windowDays}-day window” · “Visits booked Mon–Sun”; t28 §2.2 exact rendered copy, no value repeated, no “2 doses past due” anywhere |
| **Arrow** — all four cells, hover + focus-visible, untouched | **PASS** | `HomeKpiStrip.tsx:108-112` one `ArrowRight` per cell, `opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100`; `verify-t28-arrow.json`: hover opacity 1 in all four; keyboard focus (27 Tabs) opacity 1, `:focus-visible`, accent 2px ring, outline none |
| **Contrast** — value tones + muted label/caption AA both themes | **PASS** | t28 §2.1: values light 17.39 / 6.54 / 5.01 / 6.39 and dark 14.23 / 6.31 / 8.59 / 7.82; labels/captions muted 5.68 / 6.41 — all ≥4.5 |
| **Layout** — one row 1440; approved 2×2 at 1024/900; no clip; forecast/rhythm below | **PASS** | `verify-t28-responsive.json`: 1440 one row (cell top 199, height 100); 1024 and 900 2×2 (tops 265/365), `overflowX/Y = 0`, caption `clientWidth = scrollWidth`; strip bottom 300, forecast top 324; t28 §2.4 |
| **Containment** — strip-only `--text-kpi`; greeting keeps 28 | **PASS** | `grep text-kpi src` = tokens + HomeKpiStrip only; greeting still `text-stat` (28px), t28 measured |
| **Hygiene: one `SUPERSESSION`, no skips/`.only`, budget** | **PASS** | `grep SUPERSESSION` = 1 (`layout.spec.ts:160`, header toggle); `test.skip|fixme|.only` = 0; t28 gate 90/90, 513 Vitest, 184.7/200, 16.6/35, 24.3/90 |

The strip workaround itself is **safe, not a hack**: the wrapper owns the size and the
`NumberTicker` owns the tone colour, so no merge conflict exists inside the strip, and the measured
40px/700/tabular result proves it. The `--text-kpi` containment is correct.

## 2 · Finding — the same collision persists outside the strip

### MERGE-01 · HIGH · blocking — `cn()` silently drops custom type sizes on four shell surfaces

`cn` here is the shadcn `cn` package (clsx + a Tailwind class-merge engine). It classifies the project's
custom `text-*` size tokens (`text-small`, `text-caption`, …) as text **colour** (they are not in its
default font-size scale), so a later colour token in the same `cn()` call wins and the size is dropped.
The strip was fixed for this; the same pattern remains at:

| File:line | Call | Effect (verified) |
|---|---|---|
| `src/components/layout/AppSidebar.tsx:119-121` | `cn('text-small text-muted-foreground …')` (Add pet) | `text-small` dropped → **16px** instead of 13px (live measurement) |
| `src/components/layout/AppSidebar.tsx:293-295` | `cn('text-caption text-muted-foreground', …)` (empty state) | `text-caption` dropped → 16px instead of 12px |
| `src/components/layout/AppSidebar.tsx:359-363` | `cn('text-caption text-muted-foreground tabular-nums', active && …)` (pet status line) | `text-caption` dropped → **16px** instead of 12px (live measurement; the status line is now larger than the 14.5px pet name) |
| `src/components/app/RecordsTable.tsx:105-110` | `cn(STICKY_IDENTITY_CELL, 'text-small text-muted-foreground …')` | `text-small` dropped → 16px instead of 13px |
| `src/components/app/RecordsTable.tsx:134-139` | `cn('text-small text-muted-foreground …')` | `text-small` dropped → 16px |
| `src/routes/journal/JournalPage.tsx:663-668` | `cn('text-small …', active ? 'text-foreground' : 'text-muted-foreground')` | `text-small` dropped → 16px instead of 13px |
| `src/routes/dashboard/DashboardOverview.tsx:195-199` | `cn('text-caption', status === … ? 'text-status-overdue' : …)` | `text-caption` dropped → 16px instead of 12px |

Proof: the merge engine itself is deterministic — `node -e "cn('text-caption text-muted-foreground')"`
returns only `text-muted-foreground` (same for `text-small text-muted-foreground`); a live measurement of
the t28 build shows the sidebar status line and the Add pet control computed at **16px**, while the
adjacent “All pets” row (plain `className`, no `cn`) is correctly **13px**. The intended classes are
already in the source; the merge is silently removing them. This is pre-existing (not introduced by
t27), but the final delivery review binds the whole tree, and the sidebar status is a primary D1 surface:
at 16px it is larger than the 14.5px pet name, which inverts the intended hierarchy in the owner-approved
Quiet column.

**RequiredFix:** apply the same separation t27 used in the strip to the seven call sites — keep the size
token in a plain `className`/wrapper (or split the colour onto the inner element), never in the same
`cn()` as a colour token — and add a guard so the bug class cannot return (a unit test asserting the
merged class list for the known size/colour pairs, or a small lint rule). Then re-run the full gate and
re-capture the affected surfaces (sidebar status/Add pet, records table, journal filters, attention rail).
No design decision is reopened: the intended sizes are already written in the code.

## 3 · Finding — the delivery record still cites t24 numbers

### DOC-01 · LOW · non-blocking — final numbers/pre-t27 state in the written record

The t25 docs pass predates t27. `docs/build/ACCEPTANCE.md:388,411` still presents **513 Vitest · 89/89
Playwright · 184.6 kB/16.6 kB** as the final gate; `e2e/README.md:5` says 89/89; `README.md` says 89
tests and 184.6/16.6; none mention the KPI emphasis/caption pass. The actual frozen tree is t28:
**90/90 Playwright, 513 Vitest, 184.7 kB/200, 16.6/35**. RequiredFix (docs owner, after MERGE-01 is
fixed and re-gated): update the final-gate line/table and the spec count, and add one line for the strip
delta (40px numbers, one caption grammar, arrow unchanged). This is not a code defect, but the delivery
record should cite the tree it commits.

## 4 · Earlier findings

The t26 delivery review's closure still holds: t4 SHELL-01/SHELL-02/HOVER-01/NAV-01/BRAND-01 closed;
t21 D1 closed by t22; nav 02, breadcrumb, Manage, palette, About, forecast/rhythm unchanged by t27
(t28 §2.4 confirms Home context). The strip delta adds no regression to those surfaces. Supersession
inventory remains one marker (`layout.spec.ts:160`), zero skips/`.only`; the title-pin supersession is
obsolete and explained as before.

## 5 · Verdict

**needs_revision.** The KPI strip delta passes every criterion, but the frozen tree is not delivery-ready
while the same `tailwind-merge` collision silently drops the intended type sizes on the sidebar status
line, Add pet, records table, journal filters and attention rail. MERGE-01 is blocking (HIGH); DOC-01 is
low and can be batched with the repair. The reviewer implemented nothing and ran no git command.
