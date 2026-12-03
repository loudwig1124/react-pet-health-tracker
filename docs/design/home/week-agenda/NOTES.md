# Home concept 2 — “The week, then the month” (calendar/agenda-first)

**Files:** `index.html` (self-contained) · `screenshots/` · this note.
**Mock date:** Wednesday 2 December 2026, 19:30 local (fixed for reproducible renders).
**Data:** the demo household — 6 pets, 24 appointments (6 upcoming), 40 doses, 60 journal entries in 90 days, 2 clinics. Week = **Monday–Sunday**, the rule in `computeHouseholdAttention` / `weekBounds`.

| Capture | Size | State |
|---|---|---|
| `screenshots/home-week-agenda-1440-light.png` | 1440×900 | populated, light |
| `screenshots/home-week-agenda-1440-dark.png` | 1440×900 | populated, dark |
| `screenshots/home-week-agenda-1024-light.png` | 1024×900 | populated, light |
| `screenshots/home-week-agenda-empty-1440-light.png` | 1440×900 | no pets, light |
| `screenshots/home-week-agenda-hover-1440-light.png` | 1440×900 | Friday visit chip hovered |

## Intent

Home should answer a **temporal** question: *what is happening this week, what carried over, and what is coming in the next seven weeks?* The hero is a seven-column week board — an agenda, **not a copy of the month calendar** on Appointments. Below it, one hand-rolled SVG timeline plots visits and due doses from two weeks back to six weeks ahead, with a “Today” rule through both lanes. Counts collapse to one status line in the opener so the board has room.

## What this answers that Home does not today

- **The shape of the week.** Today Home shows the next visit day only (and only the first day's visits). The board shows Mon–Sun: nothing booked Mon–Thu, Bella on Friday 09:30, Miso on Sunday 14:15, plus how many entries were logged each day (4 / 2 / 7).
- **What carried over.** “2 overdue carry over” is attached to the week, so the overdue doses are not a separate list the reader has to reconcile with the schedule.
- **Visits and doses in one time frame.** The lane places 6 visits and 6 current doses on one axis from 18 Nov to 6 Jan. The overdue pair sits left of the Today rule; the December cluster and January dose are visible as positions, not just counts.
- **Attention is grouped, not mixed.** Overdue (2) and Due soon (3) are separate groups with due dates, so the reader knows what is late versus what is approaching.
- **Today is a working surface.** The Today card pairs Quick log with the four newest entries (7 entries today), instead of a generic recent-journal list.

## Numbers: derivable today vs new query

| Number / visual | Where it comes from today | New work |
|---|---|---|
| Week range Mon 30 Nov – Sun 6 Dec | `weekBounds(today)` (R4) | **none** |
| 2 bookings this week · 2 overdue · 3 due soon | `computeHouseholdAttention` (`visitsThisWeek`, counter split) | **none** |
| Sunday 6 Dec Miso 14:15; Friday 4 Dec Bella 09:30 (chips) | appointment rows are already loaded by `loadAttentionRows()`; local day via `localDayOfInstant` | **none** for the events; the day bucketing is a pure helper |
| Lane: 6 visits (4, 6, 9, 13, 18, 23 Dec) and 6 doses (20 Nov … 6 Jan) | all appointments + doses are in the same `loadAttentionRows()` payload; status from R1 | **new pure derivation only — no new query** |
| Per-day log counts 4 / 2 / 7 / 0 / 0 / 0 / 0; “13 logged” | journal rows; the dashboard currently reads the newest 6 | **wider journal read** (all rows or a `since` range using the existing `occurredAt` index). No schema or index change. |
| Today 7 entries + 4 rows | the same wider journal read, filtered to today | no additional read |
| 5 attention rows with phrases and due dates | `attention` array | **none** |
| “6 visits before 24 December” | count of upcoming visits in the lane window | none |

**Not shown:** a bookable “next week” control (the mock is the current week only), travel time, visit duration, and any reminder/notification state — none exists in the data model.

## Empty household

`screenshots/home-week-agenda-empty-1440-light.png` (`?state=empty`) is the named owner with no pets: the week board keeps its seven columns and Today rule but every cell is blank with a “—” log line; the lane keeps its axis and Today line with a centred “No visits or doses scheduled yet”; the attention card collapses to “Nothing needs attention”. One callout above the board carries the only action. A callout, not a shrunken dashboard, so the week’s structure is still legible.

A brand-new household is handled earlier by the first-run takeover (`AppShell` / `03 §5`); this capture is the reachable empty state after a reset or deleting the last pet.

## Cost

**Visual — CSS + inline SVG.** The board is CSS grid; the lane is one hand-rolled SVG. Two variants exist because the 1440 lane needs names («Bella», «Nala · FVRCP») and the 1024 lane needs fewer labels and a smaller viewBox; the wide/narrow pair is toggled by one media query. No chart library, no CDN, no webfont. Inline SVG markup is ~7 kB; the file is 80.3 kB because the brand mark is embedded for self-containment.

**Data — more logic than pixels, no schema.**
- One pure event deriver: appointments → local-day events, doses → due-date events, journal → per-day counts, with the lane window anchored to today (~100–140 lines including types).
- One wider journal read (same as concept 1); reuse `listJournal` or add `since` to its query. No schema, index, or migration.
- Two SVG builders (wide and narrow) share the same data; ~70 lines.
- Tests: week start is Monday independent of locale; Sunday 23:59/local-day boundaries; DST; overdue doses are drawn to the left of Today, not as future events.

**Budget / performance.** No dependency. The board is static server-rendered markup; the lane is computed once per data change. Keep the whole thing inside the existing lazy dashboard island; expect ~1.5–2 kB gzip of logic and no new chunk. The fixed week height means no layout shift. The wider journal read is 60 rows; at scale, add a 90-day `since` filter (index exists).

**1024.** The board stays seven columns with tighter chips (purpose clamps to two lines); the lane switches to the compact 704 viewBox with initials only and four date ticks; the status line sits inline with the greeting; the Today card is hidden (the log remains one click away in Journal). CSS only.

## Accessibility

- The lane is `role="img"` with a full `<title>`/`<desc>` listing every visit and dose; name labels are visible at 1440. At 1024 the dots fall back to initials, so a real implementation should add `<title>` per dot or keep the names in an adjacent list — the SVG desc is the mockup's fallback.
- Today is marked three ways: the accent top rule, the accent date and `aria-current="date"`; the lane adds a visible “Today” text label, so it is not colour-only.
- Every visit chip is a link; the day cells are not clickable (nothing to open), so no dead targets. 2 px focus ring.
- Status dots always sit beside text (“Overdue · 2”, “12 days overdue”); the amber/red dots are redundant. Text contrasts on the surface: overdue 6.54:1 light / 6.31:1 dark, due-soon 5.01 / 8.59, muted 5.68 / 6.41.
- The week has one `h2` heading; day names are text, not headings, so the heading outline does not explode into seven levels. One visually hidden `h1` (“Home”) keeps the page structure; the nav band owns the visible title.
- No tablist semantics: this is a display board, not a tab widget. Any future week navigation should be links with `aria-current` rather than tabs.

## Assumptions / limits

- **Shell baseline, not evaluated here:** weight + 2 px rule for the active nav item (no filled pill), light `paper-raised` list hover, collapse control in the brand row, 24 px gutter. The nav/sidebar explorations own those decisions.
- The demo seed places two upcoming visits on Sundays (6 and 13 December). Kept as-is; if the product forbids weekend bookings, the seed needs adjusting.
- At 1024 the purpose text truncates (“Annual wellness…”). A vertical agenda is the alternative if the purpose must never truncate; this mock preserves the calendar-week shape and accepts the ellipsis.
- The lane is a fixed “18 Nov – 6 Jan” window around the mock date; the real version would derive both ends from today (e.g. −14 / +35 days) and keep the seven weekly ticks.

## Verification

```bash
cd pet-health-react
node docs/design/home/_build/build.cjs
node docs/design/home/_build/render.cjs week-agenda
```

- Every 1440 capture measured **1440×900**; the 1024 capture **1024×900**.
- `?theme=light|dark&state=empty` rendered from `file://` with **0 external requests and 0 console/page errors**.
- No `<link>`, no font import, no CDN URL in `index.html`; the only image is the base64 PetLog mark.
