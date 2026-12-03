# 03 · Desktop information architecture — shell, wireframes, motion
**Status:** shipped 2026-12-03 (planning draft retained) · **Owner:** ux-planner (t3); shipped-state update by the delivery docs pass.
**Sources:** `Pet Health Tracker/README.md`, `AGENTS.md`, `lib/features/**`, `lib/app/shell/app_shell.dart`, `lib/features/pets/pet_routes.dart`; parity in [02](./02-parity-and-data.md). **Consumed by:** [04](./04-components-and-tokens.md), [05](./05-new-desktop-features.md), [06](./06-build-plan.md).

> **Shipped-state update (2026-12-03, nav 02).** The delivered build is **PetLog** with the **nav 02 · Weight & Air** band ([02 design notes](../design/nav/02-weight-air/NOTES.md), [plan 08](./08-shell-implementation.md)): one **76 px** row with **no visible page title and no icons** in the section nav. Leading: the bare **sidebar toggle** (34 px, `aria-expanded` + `aria-controls="pets-sidebar"`, absent below 1024) and a 1×24 hairline rule, then the **scope line** — `Household · N pets` on household routes; on a pet path a **breadcrumb** `Household › Bella` (the `Household` half is a link home; full at ≥1280, degraded to the plain `Household` link at 1024, hidden below 1024). The nav is **five text links on every route**; the **first slot is scope-relative** — `Home` at household level, `Overview` inside a pet — and the current item is **16/700 ink + a 6 px accent dot** (15/700 at 1024), siblings 13/500 muted (12/500 at 1024); hover is ink only, and **no state paints a fill, underline, 2 px rule or caret**. The right cluster is **Search / theme / avatar only**; Search is a 36 px icon (label ≥1440). The page's one `h1` is **visually hidden** (`page-title`, first in DOM, old strings). Pet pages put the descriptor in the **About card** (Species/Breed). Also shipped: pets-only sidebar (280/248/72; brand row; 52 px rows; status right-aligned tabular; Add pet under the last row; selection 700 + 2 px accent avatar ring, no fill); **path-scoped sections** (no `?pet=`; legacy links redirect); full-width content (one 24/16 px gutter); **tri-state theme** + pre-paint script; **owner address on Dexie v2**; **R5 amended** (clinical notes correctable); four Magic UI effects (Progressive Blur, Number Ticker, Animated List, Dot Pattern); Home KPI strip with overline labels + a **7-bucket solid forecast** (every positive bar solid; the zero month keeps the approved dashed placeholder; heavy-month annotation) + 10-week logging rhythm; vaccinations table with **one Manage action per row** (Edit this dose / Add a dose). Final gate: **513 Vitest · 89/89 Playwright (Chromium) · 184.6 kB first load (200) · 16.6 kB CSS (35)** — [`ACCEPTANCE` v2](../build/ACCEPTANCE.md), [`GATE-t5`](../build/GATE-t5.md), [`GATE-t10`](../build/GATE-t10.md), [`GATE-t12`](../build/GATE-t12.md), [`verify-t3`](../build/evidence/verify-t3-report.md), [`verify-t21`](../build/evidence/verify-t21-report.md).

Desktop-first rebuild: persistent **left sidebar**, content right, mouse-first (global shortcuts removed by the owner), 1024 px floor. The
phone's bottom bar, swipeable deck and full-screen pet page become the compositions below; tokens live in
04 and §7 records supersessions. No photos in v1 — every avatar is the paw placeholder.

## 1. Shell layout
Grid `sidebar | content`. Fixed **pets-only sidebar** (280 px ≥1280, 248 px 1024–1279, 72 px rail); the
content column is a single scroll container below a **76 px nav 02 band** (the band is outside `<main>`, so
it is a real `banner`). Nothing else scrolls except dialog bodies.

| Region | Spec |
| --- | --- |
| Sidebar | **280 px ≥1280 / 248 px 1024–1279 / 72 px rail**; fixed, full height, paper with a 1 px hairline edge. Brand row at the top (mark + wordmark; mark only in the rail; one link home). `PETS` overline, All pets + count, **52 px single-line pet rows** with 32 px avatars and the worst-status line right-aligned in tabular figures, Add pet under the last row (scrolls with the list). Selection = 700 ink + 2 px accent avatar ring; hover = ink + 1.5 px muted ring; **no row fill**. No Dashboard/Profile rows and no pinned Profile footer. Collapse state persisted; the toggle lives in the band. |
| Band (header) | **76 px**, one row. Leading: the **sidebar toggle** (34 px, `aria-expanded` + `aria-controls="pets-sidebar"`; absent below 1024) and a 1×24 hairline rule, then the **scope line**: `Household · N pets` on household routes, or the **breadcrumb** `Household › Bella` on pet paths (the Household half is a link home; full ≥1280, degraded to the plain `Household` link at 1024, hidden below 1024). Then five text links: the **first slot is `Home` at household level / `Overview` inside a pet**; current = **16/700 ink + 6 px accent dot** (15/700 at 1024), siblings 13/500 muted (12/500 at 1024); hover is ink only. Then **Search / theme / avatar only** (Search icon 36 px, label ≥1440). No visible title, no icons, no caret; the one `h1` is visually hidden (`page-title`). |
| Content | **Full width** — one 24 px gutter (16 px <1024), no centred max-width, no dead margins. Section gap 24, card padding 16; 65–75ch for prose forms. Route change scrolls to top; `scrollbar-gutter: stable`. |

| Viewport | Sidebar | Composition |
| --- | --- | --- |
| 1920 | 280 expanded | Full-width content; detail keeps all three columns |
| 1440–1919 | 280 expanded | Standard: Home KPI strip 4×1, detail 3-col, journal 3-col; overline visible |
| 1280–1439 | 280 expanded | Household overline hidden below 1280; full breadcrumb remains on pet paths; first-slot/nav carry the identity |
| 1024–1279 | **248 px** expanded (collapses only on request) | One content column; journal editor becomes a Sheet; appointments toggles table/calendar; detail rail stacks; Home strip 2×2; breadcrumb degrades to the 10 px `Household` link, active label 15/700, rest 12/500 (five links + both badges fit) |
| <1024 | 72 rail, forced | 16 px gutters; the leading toggle disappears; tables scroll horizontally with the name column sticky; no phone redesign in v1 |

**Active state.** Band: **size + weight + a 6 px accent dot** — current 16/700 ink + dot (15/700 at 1024), siblings 13/500 muted (12/500 at 1024); hover is ink only; **no fill, underline, rule or caret**. Sidebar: **700 ink + 2 px accent avatar ring**, no fill; hover = ink + 1.5 px muted ring; focus = 2 px accent ring. Badges show counts as colour + number; no sliding indicator.

**Sidebar states.** Expanded: brand row (mark + wordmark), `PETS` overline, **All pets**, one row per pet
(worst-status line right-aligned), **Add pet** under the last row. The 72 px rail keeps the mark, an
All-pets tile and pet tiles (status dot in the corner) with tooltips; Add pet is a plus tile. There are
no Dashboard / Pets / Appointments / Vaccinations / Health records / Journal / Settings destinations and
no owner/Profile footer — the five sections live in the band, Profile is the header avatar, and the
sidebar is the household's pet list. The toggle is in the band (leading edge); below 1024 the rail is
forced and the toggle is absent.

## 2. Navigation map
**Band (five sections):** Home/Overview · Appointments · Vaccinations · Health Records · Journal — all five
on every route. The first slot is **scope-relative** (`Home` at household level, `Overview` inside a pet);
the current item is 16/700 + dot + `aria-current="page"` (a section route marks its section; `/` marks Home;
a pet home marks Overview; `/pets`, `/profile` and the 404 mark none). The scope line is the Household
overline on household routes and the `Household › Bella` breadcrumb on pet paths (full ≥1280; plain
`Household` link at 1024). **Sidebar (pets only):** All pets + one row per pet + Add
pet; brand row one link home. **Profile** is the header avatar; Settings lives inside Profile (owner,
preferences, reset) and is not a route. The theme toggle sits beside the avatar. Routes are deep-linkable
and survive reload; the path is the only pet scope.

| Item | Route | What it shows | Primary action | Mouse path |
| --- | --- | --- | --- | --- |
| Home | `/` | KPI strip (overline labels), quick log, 7-bar solid due forecast + 10-week logging rhythm, needs-attention, next visit, recent journal | content actions | band |
| All pets | `/pets` | Household pets as a sortable/filterable table; row opens pet detail | Add pet | sidebar |
| Appointments | `/appointments` | Upcoming/Past table + month calendar; `?view&status&date` | Book visit | band |
| Vaccinations | `/vaccinations` | Household doses with per-dose due status; status/pet/vaccine filters (pet scope by path) | Add vaccination | band |
| Health Records | `/records` | Clinical notes (correctable: Edit + confirm Delete), newest first | Add record | band |
| Journal | `/journal` | Day-grouped feed, filters, inline editor ≥1280 | Log entry | band |
| **Profile** (avatar) | `/profile` | Owner (name/email/phone/address), preferences, density, data, about | Save (dirty form) | header avatar |
| Pet detail | `/pets/:petId` | Overview + About (Owner, Born, **Species, Breed**, Age, Sex, Microchip) / due-at-a-glance / next visit | Edit pet · Add record | band / sidebar pet |
| Pet section | `/pets/:petId/{appointments,vaccinations,records,journal}` | That pet's section; the section stays in the band marked | section's action | band |

**No icons in the nav.** nav 02 is text-only: the section labels are the hierarchy, and the only glyphs in
the band are the sidebar-toggle panel, the Search magnifier and the theme icon. The avatar is the owner's
initial. There is no icon motion and no accent icon; **there is no accent fill** in the band or the
sidebar, and the current state is size + weight + the 6 px dot, never colour alone.

- `/pets/:petId` and its four sections are path-addressable; unknown pets show "Pet not found" + back to
  Pets. Appointments query state is shareable; Home's "View in Appointments" uses the path scope, not a
  `?pet=` filter.
- **No global keyboard shortcuts** (owner request): navigation, create, the palette (header Search), the
  rail toggle and Profile are mouse paths. The palette keeps its internal arrows/Enter/Escape; typing,
  dialog Tab/Enter and table row keys still work. (The pre-planning ⌘K/⌘1–6/⌘N/⌘B/⌘,/`?` bindings were
  deleted; see `no-shortcuts.spec.ts`.)

## 3. Wireframes
> **Historical planning sketches.** The ASCII frames below predate the PetLog shell. They are kept as the
> planning record; the shipped composition is §1 (pets-only sidebar + nav 02 band, no stacked content
> heading, no pet tab strip, no per-destination sidebar). Use [08](./08-shell-implementation.md)
> and the shipped-state box above for exact current geometry.

### Dashboard — two columns + a quick-log bar
```text
+------------------+----------------------------------------------------------------------------+
| [paw] Pet Health | Dashboard                                    [Search Cmd+K]  [+ New v]    |
| [Search Cmd+K]   | Wednesday 26 Nov 2026          [3 pets] [1 overdue] [2 due soon]           |
|                  | QUICK LOG  [Bella v]  [Walk] [Fed] [Meds] [Note]  [More...]                |
| > Dashboard      | +---------------------------------------+  +----------------------------+ |
|   Pets        3  | |PETS                                   |  |NEEDS ATTENTION             | |
|   Appointments 2 | |+-------------+ +-------------+        |  |! Bella - Rabies            | |
|   Vaccinations!1 | || [paw] Bella | | [paw] Miso  |        |  |  35 days overdue [Book]    | |
|   Health records | || dog - 3 yrs | | cat - 2 yrs |        |  |~ Miso - FeLV               | |
|   Journal        | || ! Overdue   | | ~ Due soon  |        |  |  due in 10 days  [Book]    | |
|   Settings       | |+-------------+ +-------------+        |  +----------------------------+ |
|                  | |[+ Add pet]                            |  |RECENT JOURNAL    [View all]| |
| [D] Daniel       | +---------------------------------------+  |Today 07:10  Bella  Walk  30m| |
|   3 pets         | +---------------------+                |  |Yesterday    Miso   Note     | |
|                  | |NEXT VISIT           |                |  |21 Nov       Bella  Walk  20m| |
|                  | |Wed 26 Nov 09:30     |                |  +----------------------------+ |
|                  | |Bella - Annual       |                |                                |
|                  | |wellness       [Open]|                |                                |
|                  | +---------------------+                |                                |
+------------------+----------------------------------------------------------------------------+
```
**Recent journal cap (t2).** Grow past the phone's 3: **3 rows <1024, 4 at 1024–1279, 5 at 1280–1439, 6 at
≥1440**, newest first, always `View all → /journal`. The phone's cap was card height, not an information
rule; six rows fill the 1440 pane without scrolling. Fetch six once, hide overflow with CSS; empty state
"Nothing logged yet — use Quick log or Log entry." Next visit lists every visit on the earliest upcoming day.

### Pets — the household as a sortable table
```text
+------------------+------------------------------------------------------------------------------+
| [paw] Pet Health | Pets                                        [Search Cmd+K]   [+ Add pet]     |
| [Search Cmd+K]   | [All species v]  [Due: any v]  [Sort: Name v]      3 pets - 1 alert          |
|                  | +-----+-----------+--------+------+------+----------------+---------+-------+ |
| > Dashboard      | |     | NAME      | SPECIES | AGE | KG   | DUE            | NEXT    |       | |
|   Pets        3  | +-----+-----------+--------+------+------+----------------+---------+-------+ |
|   Appointments 2 | | [p] | Bella     | Dog    | 3 y | 12.4 | ! Overdue 35 d | 26 Nov  | Open  | |
|   Vaccinations!1 | | [p] | Miso      | Cat    | 2 y | 4.2  | ~ Due in 10 d  | 04 Dec  | Open  | |
|   Health records | | [p] | Coco      | Dog    | 1 y | 8.1  | OK up to date  | -       | Open  | |
|   Journal        | +-----+-----------+--------+------+------+----------------+---------+-------+ |
|   Settings       | Row opens the pet page; [p] is the paw placeholder.                          |
+------------------+------------------------------------------------------------------------------+
```

### Pet detail — summary · tabs · context rail
```text
+------------------+-----------------------------------------------------------------------------------+
| [paw] Pet Health | Pets / Bella                                     [Edit pet]  [+ Add record]       |
| [Search Cmd+K]   | [paw] Bella - Dog, Golden Retriever mix - 3 yrs - 12.4 kg  ! Rabies overdue         |
|                  | +------------------+  +------------------------------------+  +-------------------+ |
| > Dashboard      | |ABOUT             |  |[Overview] [Vaccinations] [Records] |  |NEXT VISIT         | |
|   Pets        3  | |Owner: Daniel     |  |[Appointments] [Journal]            |  |Wed 26 Nov 09:30   | |
|   Appointments 2 | |Born: 12 Mar 2023 |  |+-------------------------------+   |  |Bella - Annual     | |
|   Vaccinations!1 | |                  |  || VACCINATIONS                  |   |  |wellness check     | |
|   Health records | |DUE AT A GLANCE   |  || Vaccine Last   Next   Status  |   |  |[Open]             | |
|   Journal        | |! Rabies 26 Oct   |  || Rabies  12 Nov 26 Oct ! Over  |   |  |                   | |
|   Settings       | |~ FeLV 04 Dec     |  || DHPP    03 Mar 01 Mar OK      |   |  |RECENT             | |
|                  | |OK DHPP 01 Mar    |  || FeLV    30 Aug 04 Dec ~ 10 d  |   |  |Today Walk 30m     | |
| [D] Daniel       | +------------------+  || [+ Add vaccination]           |   |  |21 Nov Note        | |
|   3 pets         |                       |+-------------------------------+   |  |18 Nov Walk 20m    | |
|                  |                       +------------------------------------+  +-------------------+ |
+------------------+-----------------------------------------------------------------------------------+
```
The four sections are path-scoped routes; health records are correctable (R5 amended: Edit + confirm Delete, no bulk wipe, no audit trail). Below 1024 ABOUT is a strip under the header and the rail stacks below the section content.

### Appointments — table beside the month calendar
```text
+------------------+--------------------------------------------------------------------------------+
| [paw] Pet Health | Appointments                               [Search Cmd+K]   [+ Book visit]     |
| [Search Cmd+K]   | [Upcoming | Past]   [All pets v]   [Table | Calendar]        2 this week       |
|                  | +------------------------+  +------------------------------------------------+ |
| > Dashboard      | |NOVEMBER 2026           |  |WHEN         PET   VISIT            STATUS      | |
|   Pets        3  | |Mo Tu We Th Fr Sa Su    |  |Wed 26 09:30 Bella Annual wellness  Scheduled   | |
|   Appointments 2 | |                   1 2  |  |Wed 26 14:00 Miso  Dental cleaning  Scheduled   | |
|   Vaccinations!1 | | 3  4  5  6  7  8  9    |  |Sat 29 10:15 Bella Boosters         Scheduled   | |
|   Health records | |10 11 12 13 14 15 16    |  |Thu 04 09:00 Miso  Six-month check  Scheduled   | |
|   Journal        | |17 18 19 20 21 22 23    |  |                                                | |
|   Settings       | |24 25 [26] 27 28 29 30  |  |Click a day to filter. Row opens actions Sheet. | |
| [D] Daniel       | +------------------------+  +------------------------------------------------+ |
|   3 pets         |                                                                                |
+------------------+--------------------------------------------------------------------------------+
```

### Journal — filters · day-grouped feed · inline editor
```text
+------------------+---------------------------------------------------------------------------------+
| [paw] Pet Health | Journal                                   [Search Cmd+K]   [+ Log entry]        |
| [Search Cmd+K]   | [All pets v] [All kinds v] [Last 30 days v] [Search...]     128 entries         |
|                  | +-------------+  +-------------------------------+  +-------------------------+ |
| > Dashboard      | |PETS         |  |TODAY                          |  |EDIT ENTRY               | |
|   Pets        3  | |* All pets   |  |+-----------------------------+|  |Tue 25 Nov - 07:10       | |
|   Appointments 2 | |  [p] Bella  |  || [W] Walk - Bella - 07:10 30m||  |Pet   [Bella v]          | |
|   Vaccinations!1 | |  [p] Miso   |  |+-----------------------------+|  |Kind  [Walk v]           | |
|   Health records | |KINDS        |  |YESTERDAY                      |  |Time  [07:10] [30 min]   | |
|   Journal        | |[x] Walk     |  |+-----------------------------+|  |Note  [...............]  | |
|   Settings       | |[x] Fed      |  || [N] Note - Miso - 20:15     ||  |                         | |
|                  | |[x] Meds     |  |+-----------------------------+|  |[Save]      [Delete]     | |
| [D] Daniel       | +-------------+  |... 126 more entries           |  +-------------------------+ |
|   3 pets         |                  +-------------------------------+                              |
+------------------+---------------------------------------------------------------------------------+
```

### Settings — sub-nav plus one scrollable form
```text
+------------------+--------------------------------------------------------------------------+
| [paw] Pet Health | Settings                                                                 |
| [Search Cmd+K]   | +------------------+  Owner name  [Daniel              ]                 |
|                  | |HOUSEHOLD         |  Email       [                    ]                 |
| > Dashboard      | |> Owner           |  Phone       [                    ]                 |
|   Pets        3  | |PREFERENCES       |                                                    |
|   Appointments 2 | |  General         |  Due-soon window  [30 days v]                      |
|   Vaccinations!1 | |  Appearance      |  Weight unit      [Kilograms v]                   |
|   Health records | |DATA              |  Density          [Comfortable | Compact]         |
|   Journal        | |  Sample data     |                                                    |
|   Settings       | |  Reset           |  Sample data      [ OFF ]                          |
| [D] Daniel       | |ABOUT             |  Reset household  [Reset...]                       |
|   3 pets         | |  Version         |  Version 1.0.0                                     |
|                  | +------------------+                                                    |
+------------------+--------------------------------------------------------------------------+
```

## 4. Motion and feel
Timing derives from the Flutter shell (80 ms out, 200 ms in), pet route (320 ms in, 340 ms back) and pet
sheet (260 ms); tokens are 04's.

| Element | Duration / easing | Notes |
| --- | --- | --- |
| Section route change | 80 ms out → 200 ms in | Fade-through, ease-in then ease-out. Sibling tabs use the shortest transition. |
| Detail push (`/pets/:id`) | 320 ms in · 340 ms back | 24 px slide + fade, `cubic-bezier(.33,1,.68,1)`; back reversed. Flutter slides 100% — desktop uses short travel. Tab switches inside the page crossfade 120 ms with no slide. |
| Sidebar expand/collapse | 180 ms width, 80 ms labels | Animate the grid track; tooltip after 400 ms. |
| Hover / press | 120 ms / 90 ms | Background tint; `scale(.98)` on buttons only, never rows. |
| List entry | 180 ms fade + 6 px rise | New rows only; 24 ms stagger, ≤6 rows, 300 ms total. Never on scroll/filter. |
| Dialog, Sheet, toast | 160 ms · 240 ms · 150/120 ms | Dialog scale .98→1; Sheet from right; toast dwell 3 s with 3 s Undo (Flutter parity). |

- **300 ms ceiling:** nothing animates longer than 300 ms except the two page transitions (320/340 ms).
  Durations are tokens, never per-component magic numbers. Skeletons pulse on a 1.6 s loop, not a
  transition, and are static under reduced motion.
- Enter with transform and opacity only; never animate `filter`, `box-shadow`, `height` or text layout
  (the sidebar grid track is the one width exception). One choreography at a time; input never waits, and
  a second input supersedes the first (the Flutter A4 fade race).
- **`prefers-reduced-motion: reduce`:** instant or ≤80 ms opacity swap, no slides/scales/stagger, static
  skeletons, smooth scrolling off; route changes keep a brief crossfade. No information is motion-only.

## 5. States
| State | Rule | Example |
| --- | --- | --- |
| First load | Skeleton matching the final layout; no full-page spinner. | 6 table rows; dashboard cards; pet header |
| Refetch after write | Keep data, update optimistically where safe, reconcile from the store; a 2 px progress line only if a read exceeds 200 ms. Every write updates every mounted surface through the store subscription (02 R10). | Quick log, appointment status |
| Empty | Welcome takeover on `/` (below) for an empty household; otherwise `EmptyState` with one sentence + create action. Filtered views say "Nothing for this pet" + Clear filters, never the no-data message. | No pets; no vaccines; filtered journal |
| Error / retry | Inline panel naming the failure with Retry; keep stale data with a banner. Boot or storage failure gets a full-window blocking screen with what failed, retry and browser advice. | "Could not load the journal."; IndexedDB unavailable |
| Pending write | Inline button spinner + disabled; dialog stays open on failure. | Booking, saving a pet |

**First run.** `/` renders a full-window takeover (sidebar/header hidden): household name → first pet
(name, species, weight, date of birth) → start empty or sample household. A shell mode, not a route;
completion or Reset household returns here, and it only appears while the owner is unnamed and no pets exist.

```text
[paw] Pet Health Tracker                                          Step 1 of 3
+----------------------------+   +------------------------------------------+
|[paw]                       |   |Let's set up your household                |
|A calmer way to keep track  |   |Your name                                  |
|of every pet's health.      |   |[ Daniel                                ]  |
|- vaccine due dates         |   |                                            |
|Everything stays on this    |   |[Back]                      [Continue]      |
|computer. No account.       |   |[Use the sample household instead]          |
+----------------------------+   +------------------------------------------+
```
## 6. Density
| Element | Comfortable (default) | Compact |
| --- | --- | --- |
| Sidebar pet row | **52 px (fixed D1 metric)** | 52 px |
| Table row (pets, appointments, vaccinations, records) | 44 px | 36 px |
| Journal feed row | 64 px (two-line) | 52 px |
| Form control / button | 36 px | 32 px |
| Section header / card padding | 28 px / 16 px | 24 px / 12 px |

**Does it earn its place?** Yes, scoped to the data views (four tables + journal feed): a persisted two-state
control in Settings › Preferences, not a window-width heuristic. Spacing only, never type size; at 1280 it buys roughly three table rows.
## 7. Hand-off and supersessions
| Provisional in 02/04 | Decision here | Why |
| --- | --- | --- |
| `/settings` | `/profile` | Profile is the **header avatar** (no sidebar footer): owner details, preferences and data. The Flutter app's Profile screen keeps its name; its pet list moves to `/pets`. |
| `/dashboard` or `/welcome` | `/` only | Home is root; first run is a shell mode on `/` (no Welcome route). |
| — | `/vaccinations`, `/records` added | Required band sections; read views over existing doses/notes, no schema change. |
| 248/64 sidebar, 1180 content (04) | **280/248/72 sidebar, 76 px band, full-width content with one 24/16 px gutter** | Shipped shell metrics; [08](./08-shell-implementation.md) and the tokens in 04 are authoritative. |
| Appointments cards, no Data Table (04) | Table + calendar | Required by this IA; 04 already maps Tabs + Data Table + Calendar. |

- **04:** sidebar 280/248/72, 76 px band, full-width content with one 24/16 px gutter, 52 px pet rows; current = 16/700 + 6 px dot (band) / 700 + avatar ring (sidebar); no fills.
- **05:** KPI Home (flat strip + due forecast + logging rhythm) recomposes the counters and attention rail; F4 keyboard-first was superseded by the owner's shortcut removal; F8 removed with it.
- **06 acceptance:** verify 1024/1280/1440/1920, path-scoped sections + legacy redirects, skip link/first-Tab, focus states in both themes, first run + reset, every empty/error state, and a `prefers-reduced-motion` pass.