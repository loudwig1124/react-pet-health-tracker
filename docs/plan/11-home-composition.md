# 11 · Home composition — content over charts

> **Status: implemented (2026-12-03, t17 + t20).** The composition below shipped in t17 and was verified in
> t18; the narrow row-1 card was then changed from the Logging sparkline to the shared **Calendar** in t20
> (the owner's next decision), and the logging habit survives as the calendar card's one caption line.
> **Measured shipped result:** row 1 is **280.0 px on both cards** at 1440 light/dark and 1280 (equal tops and
> bottoms, Δ 0); row 2 is **natural, 186 px at 1440** in the Home-round fixture (Needs attention + Recent
> journal stretched; the demo household's longer lists make it 320 px); KPI strip,
> greeting, Quick log, band and sidebar are unchanged. The forecast and Next visit are deleted, not hidden
> (`DueForecastCard`, `NextVisit`, `buildDueForecast`, `nextVisitDay`), and `LoggingRhythmCard` went with the
> calendar change; the shipped cards are `NextAppointmentsCard` and `HomeCalendarCard`. Evidence:
> [`t18`](../build/evidence/t18-report.md) (composition, 54/54 checks) and
> [`t21`](../build/evidence/t21-report.md) (calendar, 44/44 checks; gate build 23:32:18: **552 Vitest ·
> 125/125 Playwright · 187.4/200 kB first load · 17.1/35 kB CSS**). Frames:
> `docs/build/shots/t21-home-{1440-light,1440-dark,1280-light,1024-light}.png`. The Flutter comparison
> reference for the documentation is [12 · Flutter parity](./12-flutter-parity.md).

Owner decision (2026-12-03): the Home reads like a stock dashboard. Revert the **composition** (not the shell,
not the styling) below the KPI strip, keeping the current card language and the flat counter strip.

## Why

Bars, gridlines, axes and a value-labelled forecast import the visual grammar of finance. The page's job is
"what is coming and what needs doing", which is a list problem, not a trend problem. The forecast also
re-projected information already available on Vaccinations, and a Pets card would have duplicated the sidebar.

## Resulting composition

```
greeting + Quick log
KPI strip (unchanged)
┌ Next appointments ────────── All appointments ┐  ┌ Calendar ─────────┐   row 1, 280 px
└───────────────────────────────────────────────┘  └───────────────────┘
┌ Needs attention ─────────── View all ────────┐  ┌ Recent journal ───┐   row 2, natural
└───────────────────────────────────────────────┘  └───────────────────┘
```

*Shipped:* the narrow row-1 card is the shared **Calendar** since t20 — it replaced the Logging sparkline this
plan originally kept, and the habit is one caption line on the card. Row 2 is natural height (**186 px at
1440**, 167 px at 1280 in the t21 fixture).

- **Next appointments** replaces the forecast in the wide column: **4 rows** pinned to the 280 px row,
  columns `When · Pet · Status` (the trimmed set — clinic and purpose stay on the Appointments page),
  header link `All appointments`, empty state `No upcoming visits` + `Book visit`.
- ~~**Logging** line chart stays~~ — **superseded by t20:** the narrow row-1 card is the shared month
  **Calendar** (marked visit days; a day click deep-links to `/appointments?day=…`), not a chart; the logging
  habit is the card's one caption line (`60 entries · 14 this week` on the demo household). There is **no
  chart on Home**.
- **Next visit is deleted**, not moved: the appointments card's first row is the next visit.
- **Recent journal** rises into the right column of row 2 and stretches; **Needs attention** keeps its place.
- **No Pets card** — the sidebar already lists pets with their status.

## Removals

- `DueForecastCard` + `buildDueForecast` (+ their tests) — no dead code left behind; git keeps it.
- `NextVisit` card (+ its tests and any e2e assertions).
- The t8/t16 chart-row equal-height work becomes moot: row 1 is pinned to 280 px, so both cards share it by
  construction and the forecast no longer drives the row.

## Invariants

- KPI strip, greeting, Quick log untouched; band/sidebar untouched.
- One card language: `rounded-xl`, hairline border, `bg-card`, header title + count chip + text link. The
  shipped card titles keep the existing `text-overline` header language instead of this plan's literal
  “title 14/600” (disclosed deviation, t18 report §N3).
- Rows 52 px, hairline dividers; appointment status badges reuse the Appointments page's
  `AppointmentStatusChip` (`DueBadge` is not used on Home); no icons; one focus ring.
- Row 1 pinned 280 px both cards; row 2 cards natural height (a shorter list leaves page background, as
  accepted for the current second row).
- Liveness unchanged (same live dashboard query).

## Tests

Update `dashboard.spec`, first-run tests and any card-count assertions; add: 4-row cap, trimmed columns,
`All appointments` link, empty state, chart count = 0 (the calendar replaced the one chart in t20), journal in
row 2, Next visit absent. Screenshots at 1440 light/dark and 1024.
