# 09 · Section page head (V1) — implementation plan

Owner decision: adopt **V1 page head** for the four section pages — Appointments, Vaccinations, Health
Records, Journal — as scored by the design round (`docs/design/section-pages/REVIEW.md`: V1 32/40,
V3 24, V2 23 and disqualified for breaking the frozen band).

## What the page becomes

```
┌ content, 24px gutter ────────────────────────────────────────────────┐
│ Vaccinations                                    [ + Add vaccination ]│  h1 + meta left, action right
│ 8 doses · 1 overdue                                                  │
│                                                                      │
│ [Status ▾] [Vaccine ▾]                                               │  existing secondary row, same gutter
│ ┌──────────────────────── table ───────────────────────────────────┐ │
```

- **Head:** visible `h1` (section name) + one meta line; primary action right, vertically centred on the
  head block, right edge on the table's right edge.
- **Secondary row:** unchanged controls (selects / segmented toggles / chips), re-anchored to the 24px
  gutter — it must not sit under the action.
- **Count:** lives in the meta line only. The duplicate that currently sits far right of the secondary row
  (`8 doses · 1 pet · 1 overdue`, `1 visit`, `records-count`, `journal-count`) is removed from there.

## Meta content

The band already states the section and, on pet routes, the pet (breadcrumb). So the meta states
**scope + amount**, and must not repeat what the band says:

| Page | Pet scope | Household scope |
| --- | --- | --- |
| Vaccinations | `8 doses · 1 overdue` | `40 doses · 2 overdue` |
| Appointments | `1 visit` | `24 visits · 2 upcoming` |
| Health Records | `30 notes` | `30 notes · 2 pets` |
| Journal | `12 entries` | `60 entries` |

Exact wording is the implementer's, but the rule is fixed: no pet name, no section name, no duplicated
count.

## Type and metrics

- `h1` **20/26 at 600** — the working hypothesis (24/30 is the fallback). Measure both; choose the larger
  that still keeps the meta on one line at 1024.
- **Spacing follows the approved mockup, not a gate of my own** (revised 2026-12-03). The original
  "table top ≤ 250" was my invention and it forced the implementation 20px tighter than the frame the
  owner approved: 4px title→meta and 8px head→secondary shipped, against the mockup's 8 and 24. Targets
  now: `254/236` table tops (Vaccinations/Appointments) at 1440 and the matching values at 1024, tolerance
  **≤ 256**. The owner accepted the +24px cost when choosing V1; the job is to spend it like the mockup.
- meta 13/18 muted, **8px** below the title; head to secondary row **24px**.
- action 32px high, unchanged size; right edge = table right edge.
- head top = 24px below the band; gap to the secondary row **24px** (8px was the pre-t10 value — corrected
  after t11 measured the shipped page against the mockup).

## Heading ownership (required consequence)

V1 gives section pages a visible `h1`. There can only be one, so **the band stops rendering the sr-only
`page-title` h1**. Each route owns its heading instead:

- Section pages: visible `h1` = section name, `data-testid="page-title"`.
- Home: sr-only `h1` "Home". Pet home: sr-only `h1` "Bella". `/pets`: "All pets". `/profile`: "Profile".
  Not-found: "Page not found".
- The strings and the single-node `page-title` contract stay exactly as they are, so the existing route
  assertions keep working; new assertions pin **exactly one `h1` per route**.

## Files

`src/components/layout/PageToolbar.tsx` (extend with an optional title, or add `PageHead` next to it —
decide in the task and say which), `AppTopNav.tsx` (drop the sr-only h1), the four section routes,
`dashboard/DashboardPage.tsx`, `pets.$petId/page.tsx`, `pets/page.tsx`, `profile/ProfilePage.tsx`,
not-found route, plus unit/e2e updates.

## Risks

1. **1024 wrap:** long meta + 20px title in a 728px column; the vaccination meta must not wrap under the title.
2. **Test churn:** `page-title` appears in ~36 assertions; the single-node contract must hold while its
   owner moves from band to pages.
3. **Double h1** on any route is a defect, not a warning.
4. **`/pets` and `/profile` keep their current meta-only toolbar**; do not restyle them in this change.
5. **Appointments 1024 table overflow** (770 in 726) is pre-existing and stays on the backlog — V1 must not
   silently "fix" it by shortening content.
