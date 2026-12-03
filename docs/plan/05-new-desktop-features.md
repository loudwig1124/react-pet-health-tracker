# 05 · Desktop-only features — prioritised proposals

| | |
| --- | --- |
| Status | Shipped 2026-12-03 (planning draft retained); delivered-state corrections in the box below · **Owner:** ux-planner (t5) |
| Inputs | [01 stack](./01-stack.md) · [02 parity/rules](./02-parity-and-data.md) · [03 IA](./03-ia-layout-motion.md) · [04 components](./04-components-and-tokens.md) |
| Rule | 02 is the floor: **nothing from the Flutter app is removed.** These ideas are additive and must earn their place from the desktop layout, not from parity. Effort: **S** ≤ ½ day, **M** 1–2 days, **L** > 2 days. |
| Budget | 01 §D8 held: eager shell + first route ≤ 200 kB gzip, each lazy route ≤ 90 kB, no chart/palette/table code in the first chunk, route swap ≤ 100 ms. **Shipped: 184.6 / 200 kB, CSS 16.6 / 35, 89/89 Playwright, 513 Vitest.** |

> **Shipped-state update (2026-12-03, nav 02).** The delivered build is **PetLog** with the **nav 02 · Weight & Air** band ([02 design notes](../design/nav/02-weight-air/NOTES.md), [plan 08](./08-shell-implementation.md)): one **76 px** row with **no visible page title and no icons** in the section nav. Leading: the bare **sidebar toggle** (34 px, `aria-expanded` + `aria-controls="pets-sidebar"`, absent below 1024) and a 1×24 hairline rule, then the **scope line** — `Household · N pets` on household routes; on a pet path a **breadcrumb** `Household › Bella` (the `Household` half is a link home; full at ≥1280, degraded to the plain `Household` link at 1024, hidden below 1024). The nav is **five text links on every route**; the **first slot is scope-relative** — `Home` at household level, `Overview` inside a pet — and the current item is **16/700 ink + a 6 px accent dot** (15/700 at 1024), siblings 13/500 muted (12/500 at 1024); hover is ink only, and **no state paints a fill, underline, 2 px rule or caret**. The right cluster is **Search / theme / avatar only**; Search is a 36 px icon (label ≥1440). The page's one `h1` is **visually hidden** (`page-title`, first in DOM, old strings). Pet pages put the descriptor in the **About card** (Species/Breed). Also shipped: pets-only sidebar (280/248/72; brand row; 52 px rows; status right-aligned tabular; Add pet under the last row; selection 700 + 2 px accent avatar ring, no fill); **path-scoped sections** (no `?pet=`; legacy links redirect); full-width content (one 24/16 px gutter); **tri-state theme** + pre-paint script; **owner address on Dexie v2**; **R5 amended** (clinical notes correctable); four Magic UI effects (Progressive Blur, Number Ticker, Animated List, Dot Pattern); Home KPI strip with overline labels + a **7-bucket solid forecast** (every positive bar solid; the zero month keeps the approved dashed placeholder; heavy-month annotation) + 10-week logging rhythm; vaccinations table with **one Manage action per row** (Edit this dose / Add a dose). Final gate: **513 Vitest · 89/89 Playwright (Chromium) · 184.6 kB first load (200) · 16.6 kB CSS (35)** — [`ACCEPTANCE` v2](../build/ACCEPTANCE.md), [`GATE-t5`](../build/GATE-t5.md), [`GATE-t10`](../build/GATE-t10.md), [`GATE-t12`](../build/GATE-t12.md), [`verify-t3`](../build/evidence/verify-t3-report.md), [`verify-t21`](../build/evidence/verify-t21-report.md).

## 1. Feature register
Priority is the heading; each row carries value, IA location, effort and risk. Nothing here changes the data model.

### Must — release one
| ID / feature | One-sentence value | Where in IA | Effort · risk |
| --- | --- | --- | --- |
| F1 KPI Home | One flat KPI strip with **overline labels** (pets, overdue, due soon, visits this week) + a **7-bucket solid 6-month due forecast** (every positive bar solid, zero month dashed; heavy-month annotation; legend overdue/due soon/months ahead) + **10-week logging rhythm**, then the needs-attention rail: "is anything wrong?" before scrolling. | `/` above the attention rail; each counter drills into its filtered list | S · counts call R1/R4; live counts via Dexie; hand-rolled SVG (no chart library); strip 4×1 ≥1200 / 2×2 at 1024 |
| F2 Band + sidebar attention | Overdue/due-soon doses and today's visits stay visible from every route: band badges (Vaccinations = overdue + due soon, tooltip splits; Appointments = today; zeros hidden) plus the worst-status line on each pet row. | Band nav + sidebar pet rows | S · badge noise; colour plus number; same derived status as Home |
| F3 Command palette and search | One input (opened from the header **Search** button; focus shown by the caret + accent search glyph) navigates, finds a pet, clinical record, journal note or appointment, and runs every create command. | Global overlay; header search trigger; grouped results | M · simple case/diacritic-folded substring, 8 per group, no fuzzy ranking; lazy palette; prune stale ids |
| F4 Keyboard-first flow | **Superseded by the owner's shortcut removal** (t14): no global shortcuts ship. Visible focus, dialog Tab/Enter, palette arrows/Enter/Escape and table row keys remain; the equivalent actions are mouse paths. | — | — |
| F5 Sortable/filterable tables | Desktop room turns pets, appointments, vaccinations and records into scan-and-sort tables instead of phone cards. | `/pets`, `/appointments`, `/vaccinations` (Data Table), `/records` (plain sorted Table) | M · TanStack 31.6 kB only in the three table routes; records stays dependency-free; filters use the same status fields as parity; virtualise past 50 rows |
| F6 Deep-linkable view state | Sort, filters and the selected calendar day live in the URL, so Back, reload and a bookmark restore the same view. | Table routes and `/appointments` | S · the path is the only pet scope (`/pets/:id/<section>`); no `?pet=` filter — legacy links redirect; replace-state while typing, push only on committed view changes |

### Should — only after the Must list is green, before freeze
| ID / feature | One-sentence value | Where in IA | Effort · risk |
| --- | --- | --- | --- |
| F7 Row quick actions | A hover/⋯ menu opens the same visit actions without leaving the list. | `/appointments`, `/vaccinations`, `/pets` tables | S · duplicates the Sheet; reuse its handlers and R3 checks; keyboard reachable |
| F8 Shortcut cheat sheet | `?` shows every shortcut in one dialog, making keyboard-first discoverable. | Global overlay | **Removed with the shortcut layer (owner request, t14)**: no shortcut sheet ships; the palette opens from header Search. |
| F9 Palette recents | The empty palette offers the last five destinations or pets, cutting repeat navigation. | Palette empty state (header Search) | S · local-only; prune deleted pet ids |

### Could — deferred to v1.1 or later
| ID / feature | One-sentence value | Where in IA | Effort · risk |
| --- | --- | --- | --- |
| F10 Split view for Pets | A persistent pet list beside the detail lets you compare and switch pets without going Back. | `/pets` only, ≥1280 px | M · needs a 03/04 revision and 1024 px cases; duplicates navigation |
| F11 Insights charts | Due-status and visits-per-month charts look analytical but change no decision at household scale. | `/insights`, after Journal | M · recharts 177 kB and a route; weak value; **drop Chart from the release-one ledger** |
| F12 Print-friendly vet summary | Print a pet's vaccinations, clinical history and next visit for the vet, using the browser print dialog. | Pet detail action | M · print CSS and paper accuracy; no file export; optional |
| F17 JSON household backup/restore | One versioned JSON file for the whole household — the right later answer where CSV was dropped. | Settings › Data | M · schema versioning and import validation; not release one |

### Reject — not for this product
| ID / feature | One-sentence value | Where in IA | Effort · risk |
| --- | --- | --- | --- |
| F13 Column visibility | Show/hide table columns — but six to eight columns are all useful at this data size. | Table toolbars | S · persisted UI state for little gain |
| F14 Bulk actions | Multi-select visits to complete in a batch — only completion is rule-uniform, and households book few visits. | Tables | M · each row re-checks R3, cancellation needs a reason, complex undo; accidental-change risk |
| F15 Multi-window | Separate app windows for a pet or list — the browser already opens another tab. | Not in the shell | L · no shared selection/context; cross-tab sync is best-effort; doubles the test surface |
| F16 Browser notifications | OS reminders for due vaccines — a static offline app cannot reliably schedule them. | Not applicable | M · permissions; no background worker; a closed tab never reminds |

## 2. Candidate verdicts (accept / reshape / reject)

| Candidate | Verdict | Reason |
| --- | --- | --- |
| Clinical notes can be corrected | **Accept as C** (owner, 2026-11-27) | Full edit + delete on `health_record`, matching the vaccinations table. R5 was amended from a no-corrections rule to "correctable, never bulk-wiped"; corrections replace the row and there is no audit trail (stated in ACCEPTANCE §5d/v2). |
| Doses can be corrected | **Accept as A + C** (owner, 2026-11-27) | Edit in place + delete with a confirm, and a 3 s Undo on record. Corrections rewrite history (no audit trail) — option B (void + replace) was declined for a single-household notebook. |
| Home as a real dashboard | **Accept** as F1/F2 | Shipped as the flat KPI strip (4×1 ≥1200 / 2×2 at 1024) + a 6-month due forecast + 10-week logging rhythm, with the needs-attention rail kept; quick log and recent journal stay parity. Hero tiles were rejected. |
| Tables: sorting, filtering, column visibility | **Accept sort/filter** (F5/F6), **reject visibility** (F13) | Sorting and status/pet filters are the desktop payoff; hiding columns at six–eight columns adds state for no gain. |
| Global search / command palette | **Accept** (F3), scoped | Simple substring matching and 8 results per group; no fuzzy ranking or date parsing in v1; navigation and create share one surface. |
| Keyboard-first flow | **Superseded** (F4/F8) | t14 removed every global shortcut at the owner's request; the palette opens from header Search and the equivalent actions are mouse paths. Visible focus and in-widget keyboard remain. |
| Split view: list + detail | **Defer** (F10) | Valuable but not required for the first desktop release; it changes 03's detail model and needs responsive work. Keep full-page pet detail in v1; revisit as v1.1. |
| Bulk actions | **Reject** (F14) | R3 gives each visit its own valid moves and cancellation needs a reason; households have few visits, so value is low and accidental-change risk is high. |
| Reminders panel | **Accept**, merged into F2 + F1 | No separate page: the band badges and the pets sidebar's worst-status line are the persistent reminder; Home's attention rail lists the actual doses. |
| Clinic/vet location (maps, distance, directions) | **Defer — potential feature** (owner, 2026-12-02) | Asked and consciously parked. The cost is not the map: `clinicName` and `vetName` are free-text strings today, so the real work is normalising two entities, migrating, and fuzzy-matching existing text into rows. Three tiers were put to the owner — L1 offline directory (address + optional coordinates, haversine distance, Directions hands off to the OS maps app; no network), L2 embedded map (Leaflet/OSM tiles; online), L3 live geocoding/search (online, API keys, privacy story). Owner chose to stay an offline tracker. **If it is ever revisited:** L1 first, clinics only, distance from a home address entered in Profile, vets left as text; keep `no-network.spec.ts` unchanged and add a map only after the directory exists. |
| Multi-window | **Reject** (F15) | Browser windows already exist; the missing piece is shared context and sync, and that cost buys nothing for one household on one laptop. |
| Insights charts | **Defer for release one** (F11) | 177 kB of charting to restate what the attention rail says; remove the conditional Chart row and recharts from 01/04's release-one ledger. |
| Implicit "light, smooth, friendly" | **Accept as constraints**, not a feature | Enforced by 01's budgets, 03's motion/state rules and Dexie live updates — no extra dependency; palette, tables and motion stay out of the first chunk. |

## 3. Recommended first-release scope

**Must — the smallest set that still feels like a desktop product.** F1 KPI Home · F2 band + sidebar attention
counts · F3 command palette · F5 tables with filter/sort · F6 URL-restored view state. (F4 was superseded by the
owner's shortcut removal.) Every must uses the data and routes already planned in 02/03; none adds a dependency
beyond 04's ledger.

**Should — if the Must list is green before the freeze.** F7 row quick actions · F9 palette
recents. (F8 is removed with the shortcut layer.) Cut these first if time runs short; they polish, they do not carry the release.

**Defer.** F10 split view (revise 03/04 first), F11 Insights, F12 print summary; **photos** and **CSV export** (user
decisions); **JSON backup/restore** (F17) is the later export path, not a release-one promise. Also not in release
one: column visibility, bulk actions, multi-window, notifications and a service worker (01 §D9 defers it). **Dark
mode shipped in v2** (04 carries the second palette); no new entity or schema change is required by any item above.

## 4. Hand-off and verification

- **03:** no route changes beyond the shipped path-scoped sections; F1 is the KPI strip + forecast/rhythm on `/`, F2 is the
  band badges + sidebar status line, F5/F6 use the tables and query parameters already designed. F10 is the only deferred item that would
  revise 03 (and 04) if it is ever accepted.
- **04:** no new primitive or dependency for Musts; Number Ticker is in the KPI strip, Animated List stays in feeds, Progressive Blur
  at the band edge, Dot Pattern on Welcome. The hand-rolled SVG charts ship without recharts.
- **01:** budgets unchanged and green — palette mounts on open, table code only in table routes, no chart library; route swap ≤ 100 ms with hover-prefetch as the fallback.
- **06 tests:** Vitest — F1/F2 counts against R1/R4 fixtures; F6 URL parse/serialise (path scope, no `?pet=`); F3 search matching
  and limits; F5 sort comparators. Playwright — header Search opens the palette, click navigation, table sort survives reload, overdue
  counter lands on the filtered vaccination view, no console errors, reduced-motion pass, no global shortcuts (negative spec). Perf gate from 01 §D8 at
  the shell/Home and freeze milestones (final 185.2/200, CSS 16.8/35).
- **Nothing removed:** every Flutter surface in 02 keeps its route, action and empty state.
