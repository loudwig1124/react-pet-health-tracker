# Home concept 3 — “The household roster” (pet-centric grid)

**Files:** `index.html` (self-contained) · `screenshots/` · this note.
**Mock date:** Wednesday 2 December 2026, 19:30 local (fixed for reproducible renders).
**Data:** the demo household — 6 pets (Bella, Miso, Coco, Nala, Pepper, Juniper), 40 doses, 24 appointments (6 upcoming), 60 journal entries in 90 days, 2 clinics.

| Capture | Size | State |
|---|---|---|
| `screenshots/home-pet-grid-1440-light.png` | 1440×900 | populated, light |
| `screenshots/home-pet-grid-1440-dark.png` | 1440×900 | populated, dark |
| `screenshots/home-pet-grid-1024-light.png` | 1024×900 | populated, light |
| `screenshots/home-pet-grid-empty-1440-light.png` | 1440×900 | no pets, light |
| `screenshots/home-pet-grid-hover-1440-light.png` | 1440×900 | Nala's card hovered |

## Intent

Home is **the household roster**: one card per pet, sorted worst first, each answering *what does this pet need next?* — its worst status, the headline dose and how close it is (a hand-rolled SVG ring), the next visit with clinic, and the last thing logged. Household totals collapse into one **status mix bar** in the opener; there is no separate pets list or attention rail, because the cards are the list and the rail.

## What this answers that Home does not today

- Today Home shows pets as a **list with a badge** and puts the next visit in a **household-level** card. Neither tells you *which pet's* next visit is which, or what each pet's headline dose is.
- The grid puts the per-pet next due item (**name + phrase + due date**) and the per-pet next visit together for the first time. Juniper's “No visit booked” is visible as a real gap, not hidden behind a household visit.
- The ring is a comparable **time-to-due** signal across all six pets: full red for Nala (12 days overdue) and Bella (5), a short amber arc for Miso (10 days), a green arc for Juniper (35 days). The exact number and phrase are always next to it.
- The mix bar answers the household question in one glance — **2 overdue · 3 due soon · 1 in date** — without four tinted counters.
- “Last log … · N this week” gives a low-effort read on whether each pet is still being recorded.

## Numbers: derivable today vs new query

| Number / visual | Where it comes from today | New work |
|---|---|---|
| 6 pets · 2 overdue · 3 due soon · 1 in date; mix-bar segments | `computeHouseholdAttention` + `listPetSummaries` (R1/R4) | **none** |
| Worst-status label and dot per pet | `petDueSummary` / `listPetSummaries` | **none** |
| Headline dose per pet: FVRCP, Rabies, FeLV, RHDV2 + due date + phrase | `petDueSummary(doses, today, window).headline` already returns `{ dose, status }` in R1 | **one derived field** on the dashboard read model; all doses are already in `loadAttentionRows()` — **no new query** |
| Ring day count (5, 12, 10, 18, 25, 35) | `nextDueDate` − today, via R4 `daysBetween` | same derived field; the **60-day ring horizon is a design constant**, not data |
| Next visit per pet (date, time, purpose, clinic) | appointments are already in the dashboard payload | **new pure `nextVisitByPet` derivation** over the same rows — no new query |
| “No visit booked” for Juniper | no scheduled appointment linked to Juniper's `petId` | same derivation |
| Last log time/kind + “N this week” per pet | journal rows; dashboard reads the newest 6 today | **wider journal read**, grouped by `petId` (all rows, or a `since` range using `[petId+occurredAt]`). No schema or index change. |
| Species · breed, avatars | `loadAttentionRows().pets` (full `Pet` rows) | **none** |
| Worst-first order | status rank, then overdue days | pure sort |

**Product decision:** the laneless household visit on 23 Dec (`petId: null`) is **not** attributed to any pet in this mock. If a household visit should count as every pet's next visit, the derivation (and copy) must say “Household visit”, not “Annual wellness check”. Decide before building.

**Deliberately not shown:** weight trend (no history), age-based advice, reminders, and clinic-level aggregates — no data or no decision value.

## Empty household

`screenshots/home-pet-grid-empty-1440-light.png` (`?state=empty`) is the named owner with no pets: the sidebar empties, the grid is replaced by one centred “No pets yet” panel with the only primary action, plus three preview cards describing exactly what will appear per pet (Next due / Next visit / Last log). No fake cards, no empty rings, no mix bar. A brand-new household still sees the first-run takeover (`AppShell`, `03 §5`); this is the reachable empty state after a reset.

## Cost

**Visual — CSS + inline SVG.** The mix bar is three rounded rects; each ring is a track circle + one arc path + a centred number (a 30-line helper). Card hover lifts by 1 px and adds a soft shadow, with no fill. 6 cards × 1 ring is trivial. No chart library, no CDN, no webfont; the HTML is 72.2 kB because the brand mark is embedded.

**Data — the cheapest of the three concepts.**
- **Headline dose:** expose `headline` from the existing R1 `petDueSummary` on `DashboardData` (or a per-pet read-model row). No new DB read.
- **Next visit per pet:** a pure function over `rows.appointments` (~30 lines), same payload as the counters.
- **Last log / weekly count:** one wider journal read (60 rows) grouped by `petId`; alternatively six indexed per-pet reads — prefer the single read.
- **Rings/mix:** pure render helpers.
- No schema, index, or migration. Tests: headline selection when a pet has two current doses, `nextVisitByPet` with a household visit and with none, and last-log ordering on equal timestamps.

**Budget / performance.** Expect ~1–1.5 kB gzip of added JS + SVG markup; no dependency, no new route. The grid is CSS; the cards' fixed content means no layout shift. At 6 pets the roster fits two rows at 1440 and three at 1024. **Scale limit:** above ~9 pets the board would push the page; the sidebar already adds a filter at 8 pets (`PET_FILTER_THRESHOLD`), so Home should cap the board (e.g. first 6 worst-first + “All pets”) or paginate — the mock does not decide this.

**1024.** Two columns and a compact card: the due-date line is hidden (the phrase stays), blocks tighten, the mix bar sits inline with the greeting at 300 px. All CSS; no data change. The sidebar is expanded at 1024 per the current shell rule; the 72 px rail is a separate exploration.

## Accessibility

- Each card is one link; its accessible name is the explicit `aria-label` (“Nala — Overdue. Next due FVRCP, 12 days overdue. Next visit Sun 13 Dec · 11:30.”). In a real build, prefer naming the link from its visible content rather than an `aria-label` that can drift, or add the hidden text to the name deliberately.
- Status is dot + word + the phrase; the 2 px top edge and the ring colour are redundant. Text contrasts on the card surface: overdue 6.54:1 light / 6.31:1 dark, due-soon 5.01 / 8.59, in-date 6.37 / 8.59, muted 5.68 / 6.41.
- The ring is `role="img"` with “12 days overdue” as its label; the same figure is printed in the centre and in the phrase, so the arc is never the only carrier.
- One `h1` (visually hidden “Home”), one `h2` in the empty panel; card names are `<span>`s, not headings, so the outline stays shallow.
- Hover changes the border, adds a shadow and moves the “Open” arrow; nothing is hover-only. Focus uses the 2 px ring.

## Assumptions / limits

- **Shell baseline, not evaluated here:** weight + 2 px rule for the active nav (no filled pill), light `paper-raised` hover on the sidebar rows, collapse control in the brand row, 24 px gutter.
- The demo seed's two Sunday visits (6 and 13 Dec) are kept as seeded. If weekend visits are not bookable, the seed needs adjusting.
- The ring's 60-day horizon is a deliberate visual constant; a different horizon changes the arc but not the printed days. It is not a percentage “health score”.
- The roster order (Nala, Bella, Miso, Coco, Pepper, Juniper) is worst-first by status and overdue days; it is static in the mock, not a sort control.
- A household visit (`petId: null`) is not attributed to the cards — see the product decision above.

## Verification

```bash
cd pet-health-react
node docs/design/home/_build/build.cjs
node docs/design/home/_build/render.cjs pet-grid
```

- Every 1440 capture measured **1440×900**; the 1024 capture **1024×900**.
- `?theme=light|dark&state=empty` loaded from `file://`: **0 external requests, 0 console/page errors**.
- No `<link>`, no font import, no CDN URL; the only image is the base64 PetLog mark.
