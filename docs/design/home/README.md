# Home — three divergent concepts

Three self-contained Home mockups for PetLog, rendered at 1440×900 in light and dark, with a 1024 capture, an empty-household capture and one hover state each. All numbers are the demo household; all charts are hand-rolled SVG; nothing is fetched at render time.

| Concept | Primary question | Hero | Charts (all inline SVG) | Extra data work beyond today | 1024 behaviour |
|---|---|---|---|---|---|
| [`kpi-trends/`](kpi-trends/NOTES.md) | Is anything wrong, what is coming due, are we keeping up? | Flat KPI strip + due forecast | 7-bar due forecast (6 months + overdue); 10-week logging area sparkline | Wider journal read for the weekly series; a pure forecast deriver | Strip 2×2; logging + right-hand cards hidden; forecast full width |
| [`week-agenda/`](week-agenda/NOTES.md) | What is happening this week and what is coming? | Seven-day agenda board + 7-week lane | Week log meters; a 2-lane timeline (visits / doses) with a Today rule | Wider journal read for per-day counts; a pure event deriver (week + lane window) | Seven columns tight; compact lane; Today card hidden |
| [`pet-grid/`](pet-grid/NOTES.md) | Which pet needs what next? | Six pet cards, worst first | Status mix bar; six time-to-due rings | Headline dose exposed from R1; per-pet next-visit deriver; wider journal read for last log | Two columns, compact cards (due date hidden) |

Each concept folder has `index.html`, `screenshots/` and `NOTES.md` with the full data-cost table.

## Shared baseline (deliberately held constant)

The three concepts vary **Home only**. The shell is today's structure with one owner-directed baseline change:

- 240 px sidebar, 64 px header, 24 px page gutter, 16 px card radius, system font stack — the current shell (`tokens.css`, `03 §1`).
- Active section: **weight 600 + 2 px accent rule, no filled pill**. Hover is a text-colour lift. This is the baseline for the comparison, not an evaluation of nav variants — the top-nav exploration owns those.
- Pets list hover: light `paper-raised`, no status fill; collapse control stays in the brand row.
- One `h1` for the page lives in the nav band; the content opener is the greeting (a paragraph). If the heading stays in content, insert `PageHeading` above the opener and add ~60 px.
- The 1024 captures use the **expanded** sidebar because that is the current rule at 1024; the 72 px rail is below 1024 and belongs to the sidebar exploration.

Two consequences worth noting for the synthesis:

1. Removing the duplicate “Home” heading returns roughly 60 px of vertical space on every concept; the Home layouts use it for the forecast / lane / grid.
2. Home cards avoid tinted fills entirely; status is carried by dot + word + number, and the only 2 px status edges are on the pet cards. This is the same “less fill, more type” direction the owner asked for in the sidebar, applied to Home.

## Data snapshot

Mock date **Wednesday 2 December 2026, 19:30 local**, anchored to the demo seed so every capture is reproducible.

- 6 pets: Bella (dog), Miso (cat), Coco (dog), Nala (cat), Pepper (rabbit), Juniper (rabbit). 2 overdue (Nala FVRCP, Bella rabies), 3 due soon (Miso FeLV, Coco rabies, Pepper RHDV2), 1 up to date (Juniper).
- 24 appointments, 6 upcoming: Fri 4 Dec Bella (annual wellness), Sun 6 Dec Miso (FeLV review), Wed 9 Dec Coco (rabies booster), Sun 13 Dec Nala (dental), Fri 18 Dec Pepper (RHDV2), Wed 23 Dec household visit.
- 40 doses; current-dose due dates 20 Nov → 3 Oct 2027. Next six months: 3 due in December, 7 in January, 2 in February, 1 in March, 0 in April, 7 in May.
- 60 journal entries in 90 days, 7 today; weekly counts (last 10 weeks) 3,2,2,4,3,4,6,6,11,13.
- 2 clinics: Paws & Claws Veterinary Clinic, Riverside Animal Hospital.

The seeded appointments land on two Sundays (6 and 13 Dec) because the seed offsets are relative. Kept for fidelity; if weekend bookings are invalid in the product, the demo seed needs adjusting.

### What is derivable today

`loadAttentionRows()` already reads **all** pets, doses and appointments in one payload, and `computeHouseholdAttention` already derives the four counters, the attention list, today's visits and the Mon–Sun week. That means the due forecast, the week/lane events, the per-pet headline dose (R1 `petDueSummary().headline` exists), and the per-pet next visit are **pure derivations over data the dashboard already has** — no new DB read.

The only extra read any concept needs is the **journal beyond the newest 6 rows** (weekly sparkline, per-day counts, per-pet last log). The store already indexes `occurredAt` and `[petId+occurredAt]`; either call the existing `listJournal()` without a limit (60 demo rows) or add a `since` range. No schema, index or migration change.

Not derivable at all with the current data: weight history, historical due-status snapshots, adherence rates, reminders. None of the concepts use those.

## View and render

Open any `index.html` directly (no server):

```
docs/design/home/kpi-trends/index.html?theme=dark
docs/design/home/week-agenda/index.html?state=empty
```

Query switches: `?theme=dark`, `?state=empty`. Light is the default.

Rebuild the HTML and screenshots (repo dev dependencies only):

```bash
cd pet-health-react
node docs/design/home/_build/build.cjs        # all three index.html
node docs/design/home/_build/render.cjs       # all 15 PNGs
node docs/design/home/_build/render.cjs pet-grid   # one concept
```

`_build/` is mockup tooling, not app source: it inlines the tokens, the real lucide icon paths and the existing `public/icon-192.png` mark as a data URI. The renderer uses the repo's Playwright Chromium with `PLAYWRIGHT_BROWSERS_PATH=0`.

## Verification

- 1440 captures are **1440×900**; 1024 captures are **1024×900** (`sips -g pixelWidth -g pixelHeight` on every file).
- Loaded from `file://` for light, dark and empty: **1 request (the HTML), 0 external requests, 0 console or page errors** per state.
- No `<link>`, no font import, no CDN URL; no chart library; no app source file changed; no git command run.
- Hover captures use a real pointer hover on a real element, not a hard-coded class.

## Boundaries

- Mockups only. Nothing here edits `pet-health-react/src/**`, and no git commands were run.
- The top-nav, sidebar/pets-list and sidebar-toggle explorations are separate; these concepts hold that shell constant so Home is the only variable.
- The scoring/shortlist synthesis is a separate deliverable; the tables above are facts, not scores.
