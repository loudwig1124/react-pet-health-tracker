# REVIEW — nine directions, scored, one shortlist

**Stage:** synthesis (t4), the last step before an owner decision. **What this is:** a judgement of the nine rendered directions and a recommendation. Nothing here is implemented. **No app source was edited, no mockup was added, and no git command was run.**

**Owner brief being judged:** the sidebar feels cramped; the filled pill that marks the active section and the pets-list hover fill read as heavy; the page heading under the navbar duplicates the nav (“Home” then “Home”), so the navbar should carry more authority; consider moving the sidebar toggle into the navbar; bold weight, spacing, font sizes and hover/selected treatments are open. The owner has supplied **no reference images** — the complaints above are the only first-class owner input (`OWNER-REFERENCES.md`).

**Evidence base:** the nine `NOTES.md`, the 45 deliverable PNGs, the 15 nav diagnostics, `nav/_build/render-report.json`, and a read of the shell the mockups build against (`AppTopNav.tsx`, `AppSidebar.tsx`, `PageHeading.tsx`, `AppShell.tsx`, `src/index.css`, `src/styles/tokens.css`, `e2e/layout.spec.ts`). All mock data is the demo household: 6 pets, 40 doses, 24 appointments, 60 journal entries, mock date Wednesday 2 December 2026.

## 0 · The short version

All nine directions converge on the change the owner asked for: **no filled background marks the current item**. Selection is weight/ink plus one non-colour cue — an underline, a leading bar, a lower rule, an avatar ring or a dot — and the cue with contrast headroom is the brand accent at **6.03:1 light / 8.78:1 dark**. The divergence is where that cue lives, how much shell space it costs, and how much structure the answer demands.

The shortlist is **nav 01 Title Band + sidebar 01 Quiet column + Home KPI Trends**. None of the nine is a bad direction; three are genuine runner-ups (nav 03, sidebar D3, Home H3), and the Home runner-up outscores the Home pick on the six criteria but loses on a seventh thing the criteria do not measure: whether Home tells the owner anything the rest of the app does not already say.

## 1 · Evidence check (before any score)

### 1.1 Inventories and sizes — measured

Every claimed screenshot exists. Widths and heights were read from the PNG headers with `sips -g pixelWidth -g pixelHeight`; no deliverable file is empty or duplicated by content hash.

| Set | Directions | Claimed captures per direction | Found | Measured sizes | Missing / mis-sized |
|---|---|---|---|---|---|
| Top nav | 3 | 6: home light + dark, pet light + dark, hover, 1024 rail | **18 / 18** | five 1440×900 + one 1024×768 per direction | none |
| Sidebar | 3 | 4: 1440 light, 1440 dark, 1440 hover, 1024 rail | **12 / 12** | three 1440×900 + one 1024×900 per direction | none |
| Home | 3 | 5: 1440 light, 1440 dark, 1024, empty 1440, hover 1440 | **15 / 15** | four 1440×900 + one 1024×900 per direction | none |
| **Total** | **9** | | **45 / 45** | **36 × 1440×900, 9 × 1024-wide** | **none** |

Per direction, to be explicit: `01-title-band` 6/6, `02-weight-air` 6/6, `03-masthead` 6/6; `01-weight-and-ink` 4/4, `02-lower-rule` 4/4, `03-leading-bar` 4/4; `kpi-trends` 5/5, `week-agenda` 5/5, `pet-grid` 5/5.

**Two footnotes, neither a failure:**

- The nav **1024 rail is 1024×768**, while the sidebar and Home 1024 captures are **1024×900**. The nav notes say 768 deliberately (the app's minimum-height check); the other two use 900 to show more content. If the owner wants one spec, re-shoot the nav rail at 1024×900 — the 76/90 px band leaves enough room.
- The **15 nav diagnostics** under `nav/_build/diagnostics/` (1024/1280 expanded, 1024 rail) are supporting evidence, not deliverables; they are how the nav directions prove their 1024 overflow claims.

### 1.2 What else was checked

- **Machine report (nav):** `nav/_build/render-report.json` has 18 shipped frames, all `ok: true`, **0 external requests, 0 page errors, 0 topbar overflow, 0 nav overflow**, and `documentScrollWidth == viewport` for every frame. This is the strongest verification record of the three sets.
- **Self-containment (all nine):** scanning each `index.html` found **0 `<link>` elements, 0 external images, 0 `@import`, 0 `<script src>` and no non-data, non-SVG-namespace URL**. The brand mark is a base64 PNG; nav and Home carry one inline script (state switching), sidebar carries none (dark via media query); fonts are the system stack. There is no CDN and no webfont anywhere.
- **Hover frames are real, not relabelled stills:** each hover PNG differs from its light base in the expected region — nav 01 `(508,30)-(616,46)` on the Appointments label, nav 02 `(471,24)-(862,40)` on the nav row, nav 03 `(264,59)-(369,85)` on the shelf; sidebar D1 `(21,349)-(100,387)` on Miso's ring/name, D2 `(12,309)-(251,352)` on Miso's row, D3 `(12,331)-(88,348)` on Miso's lane/name; Home KPI `(275,635)-(990,677)` on the attention row, week-agenda `(937,262)-(1074,322)` on Friday's visit chip, pet-grid `(255,174)-(1416,444)` on Nala's card. The light, dark and empty frames are also distinct; no direction reused one image under two names.
- **Contrast:** every note computes its ratios from token hexes, not from the PNGs. I sampled the most important new cue — nav 03's masthead bar — and measured **`(14,107,95)` light = 6.03:1 and `(87,199,182)` dark = 8.78:1** against paper, matching the note. The other ratios remain computed claims, not pixel measurements.
- **Focus is not captured anywhere.** All nine document a 2px accent ring (and the app has a global `:focus-visible` outline), but no still shows it. Hover was required and is present; focus is a shared, unrendered risk, not a defect unique to a direction.
- **No owner references:** `docs/design/references/` is empty, so nothing here is matched against a look the owner has already approved.

### 1.3 Verdict on the evidence

All nine directions are **eligible for scoring**: each has the renders it claims, at the stated sizes, with nothing missing or mis-sized. The self-containment and hover claims hold at the file level; the sidebar and Home sets do not have a machine report like the nav's, so their in-browser "0 console errors" claim is taken from their notes rather than re-run for this review.

**One integration inconsistency is visible before scoring, not after:** the nav frames show a **user-collapsed 72 px rail at 1024**, the sidebar frames **propose a rail at 1024**, and the Home frames show the **expanded sidebar at 1024** (the app's current rule is forced rail *below* 1024, expanded at 1024 — `FORCED_RAIL_BELOW = 1024` in `../../src/lib/shell.ts`). Each is internally documented; they cannot all ship. This is a decision for the shortlist, not a missing render. The sidebar 1024 rail is a **proposal** (`max-width: 1024px`) and is flagged as a breakpoint supersession in all three sidebar notes.

## 2 · How the nine were scored

Scores are 1–5, higher is better; **for cost, 5 is cheapest**. Totals are unweighted /30; ties are broken by fit to the owner brief, not by the score.

| Criterion | What it means for the nav rows | For the sidebar rows | For the Home rows |
|---|---|---|---|
| **a** · heading absorbed, orientation kept | the actual single-title solution | **compatibility only**: 3 = neutral, it does not decide the shell | content heading removed and the page still reads without it |
| **b** · active-state clarity | current section | selected pet row | **status/attention clarity** (Home has no nav selection in its content) |
| **c** · density 1440 / survivable 1024 | band fits both, no overflow, content not stolen | column width, row rhythm, rail behaviour | content fits both, nothing important disappears |
| **d** · contrast / AA + focus visibility | label pairs, state cue, focus ring | name/status/cue, focus ring | printed values, chart alternatives, focus ring |
| **e** · implementation cost | 5 token-only · 4 component-only · 3 component + small derivation · 2 structural shell · 1 structural + broad migration | same | 5 token only · 4 CSS/SVG only · 3 + pure derivation + wider read · 2 + more logic/read · 1 + schema/route |
| **f** · mobile-friendliness later | band at narrow widths | column → drawer/sheet | layout at narrow widths |

## 3 · The comparison

| Direction | a | b | c | d | e | f | **Total** | Cost class |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| **nav 01 · Title Band** | 5 | 4.5 | 4.5 | 4.5 | 2 | 3.5 | **24.0** | structural |
| **nav 02 · Weight & Air** | 4 | 5 | 5 | 4.5 | 2.5 | 3 | **24.0** | structural |
| **nav 03 · Masthead** | 5 | 4.5 | 4 | 4.5 | 1 | 2.5 | **21.5** | structural + |
| **sidebar D1 · Quiet column** | 3 | 4.5 | 5 | 4.5 | 4 | 4 | **25.0** | component |
| **sidebar D2 · Ledger** | 3 | 4.5 | 4 | 4.5 | 4.5 | 4 | **24.5** | component |
| **sidebar D3 · Gutter** | 3 | 5 | 3.5 | 4.5 | 4.5 | 4.5 | **25.0** | component |
| **Home H1 · Signal board** | 5 | 4.5 | 4 | 4.5 | 3 | 3.5 | **24.5** | component + data |
| **Home H2 · Week, then month** | 5 | 5 | 3.5 | 4.5 | 2 | 2.5 | **22.5** | component + data + |
| **Home H3 · Roster** | 5 | 5 | 4.5 | 4.5 | 3 | 5 | **27.0** | component + data |

Two pairs tie on the raw total — nav 01 / 02 at 24.0 and sidebar D1 / D3 at 25.0 — and §9 breaks both on the brief, not on a hidden weight. No direction scores 5 on (d) because **no direction renders a focus state**; the documented focus ring is the same 2 px accent ring everywhere, and the text/state contrasts pass AA (the weakest is the 11.5 px due-soon status at 4.73:1 light, 0.23 above the threshold).

The scoreboard is deliberately *not* the recommendation in one place: **H3 scores highest** on the six shell criteria, but it is the Home concept that repeats the sidebar's roster most and adds the least new information. That call is argued in §6 and named again in §8. The two nav leaders tie; the tie-break is the owner's actual words.

## 4 · The nine, in two sentences each

**nav 01 · Title Band.** The band becomes the header: one 24/600 h1 with its overline, four sibling section links, and the collapse control at the leading edge; “Home” prints once and the active paint is a 2px accent rule plus 600 weight, with hover as ink only. It is the only direction that delivers both owner asks, but the toggle indents the h1 to `main.left + 86` (off the 24 px content gutter) and the overline is dropped below 1440 when the sidebar is expanded.

**nav 02 · Weight & Air.** There is no visible title: the five labels are the hierarchy, 13/500 muted → 16/700 ink with a 6 px accent dot and 12 px inline air, and the scope is an overline or a pet chip. It removes the repetition most completely and is the calmest at 1024, but it answers “navbar authority” with type alone and leaves the greeting as the largest thing on the page.

**nav 03 · Masthead.** A 30/700 h1, overline and meta sit in a 54 px masthead with a 35 px shelf underneath for the four sibling sections and the page's primary action; the section prints once and the shelf owns “Quick log” / “Add vaccination”. It is the most header-like and the most expensive: 90 px tall, page actions relocated, and the date moved into the masthead where the Home concepts still print it.

**sidebar D1 · Quiet column.** A 280 px column with 24 px gutters, 52 px single-line rows and 14.5→15 px type makes the active row 700 ink with a 2 px avatar ring; hover is ink plus a 1.5 px ring and no row is ever filled. It is the most direct answer to “cramped” and the closest to the owner's weight hypothesis, at the cost of demoting the status line to a right-aligned single line and one structural row change.

**sidebar D2 · Ledger.** Two-line rows at 58 px are joined by 1 px hairlines, and the selected row turns its hairline into a 2 px accent rule while the name goes 700; hover only deepens the line and lifts the name. It is the lowest-churn and the most ledger-like, but 264 px / 20 px gutters are only a small answer to “cramped” and the hover line is 1.99:1 in light.

**sidebar D3 · Gutter.** A shared 3 px lane carries an 8 px muted tick on hover and the 20 px accent bar on the selected row; the rest is 48 px two-line rows at 256 px with 13/11.5 px type. It has the clearest selection and the closest rail parity, but it is the densest type of the three, which cuts against “cramped” if the owner means the labels.

**Home H1 · Signal board.** The four counters become one flat strip, and two hand-rolled SVG charts add a six-month due forecast (January is the cluster: 7 doses) and a ten-week logging rhythm, with attention, next visit and journal below. It adds information the rest of the app does not show and keeps the two decision-critical cards at 1024 while dropping the secondary ones; the cost is one new derivation plus a wider journal read.

**Home H2 · Week, then month.** A seven-column week board, a two-lane visits/doses timeline with a Today rule, grouped attention and a Today log make the week the page. It answers the temporal question best and has the strongest state cue in the set (Today is rule + label + `aria-current`), but the 1024 chips truncate, the lane falls back to initials and the Today card disappears.

**Home H3 · Roster.** Six worst-first pet cards pair the next due item and its time-to-due ring with the next visit and the last log, under a status mix bar. It is the clearest per-pet answer, the most mobile-ready and the cheapest data, but it largely restates the sidebar roster and adds the least new information of the three.

## 5 · Screenshot index

All links are relative to this file; open any of them directly, no server needed.

- **nav / 01-title-band** — [home light](nav/01-title-band/home-light-1440.png) · [home dark](nav/01-title-band/home-dark-1440.png) · [pet light](nav/01-title-band/pet-light-1440.png) · [pet dark](nav/01-title-band/pet-dark-1440.png) · [hover](nav/01-title-band/home-light-1440-hover.png) · [1024 rail](nav/01-title-band/home-light-1024-rail.png) · [notes](nav/01-title-band/NOTES.md)
- **nav / 02-weight-air** — [home light](nav/02-weight-air/home-light-1440.png) · [home dark](nav/02-weight-air/home-dark-1440.png) · [pet light](nav/02-weight-air/pet-light-1440.png) · [pet dark](nav/02-weight-air/pet-dark-1440.png) · [hover](nav/02-weight-air/home-light-1440-hover.png) · [1024 rail](nav/02-weight-air/home-light-1024-rail.png) · [notes](nav/02-weight-air/NOTES.md)
- **nav / 03-masthead** — [home light](nav/03-masthead/home-light-1440.png) · [home dark](nav/03-masthead/home-dark-1440.png) · [pet light](nav/03-masthead/pet-light-1440.png) · [pet dark](nav/03-masthead/pet-dark-1440.png) · [hover](nav/03-masthead/home-light-1440-hover.png) · [1024 rail](nav/03-masthead/home-light-1024-rail.png) · [notes](nav/03-masthead/NOTES.md)
- **sidebar / 01-weight-and-ink** — [light](sidebar/01-weight-and-ink/01-1440-light.png) · [dark](sidebar/01-weight-and-ink/02-1440-dark.png) · [hover](sidebar/01-weight-and-ink/03-hover-1440-light.png) · [1024 rail](sidebar/01-weight-and-ink/04-rail-1024-light.png) · [notes](sidebar/01-weight-and-ink/NOTES.md)
- **sidebar / 02-lower-rule** — [light](sidebar/02-lower-rule/01-1440-light.png) · [dark](sidebar/02-lower-rule/02-1440-dark.png) · [hover](sidebar/02-lower-rule/03-hover-1440-light.png) · [1024 rail](sidebar/02-lower-rule/04-rail-1024-light.png) · [notes](sidebar/02-lower-rule/NOTES.md)
- **sidebar / 03-leading-bar** — [light](sidebar/03-leading-bar/01-1440-light.png) · [dark](sidebar/03-leading-bar/02-1440-dark.png) · [hover](sidebar/03-leading-bar/03-hover-1440-light.png) · [1024 rail](sidebar/03-leading-bar/04-rail-1024-light.png) · [notes](sidebar/03-leading-bar/NOTES.md)
- **Home / kpi-trends** — [1440 light](home/kpi-trends/screenshots/home-kpi-trends-1440-light.png) · [1440 dark](home/kpi-trends/screenshots/home-kpi-trends-1440-dark.png) · [1024](home/kpi-trends/screenshots/home-kpi-trends-1024-light.png) · [empty](home/kpi-trends/screenshots/home-kpi-trends-empty-1440-light.png) · [hover](home/kpi-trends/screenshots/home-kpi-trends-hover-1440-light.png) · [notes](home/kpi-trends/NOTES.md)
- **Home / week-agenda** — [1440 light](home/week-agenda/screenshots/home-week-agenda-1440-light.png) · [1440 dark](home/week-agenda/screenshots/home-week-agenda-1440-dark.png) · [1024](home/week-agenda/screenshots/home-week-agenda-1024-light.png) · [empty](home/week-agenda/screenshots/home-week-agenda-empty-1440-light.png) · [hover](home/week-agenda/screenshots/home-week-agenda-hover-1440-light.png) · [notes](home/week-agenda/NOTES.md)
- **Home / pet-grid** — [1440 light](home/pet-grid/screenshots/home-pet-grid-1440-light.png) · [1440 dark](home/pet-grid/screenshots/home-pet-grid-1440-dark.png) · [1024](home/pet-grid/screenshots/home-pet-grid-1024-light.png) · [empty](home/pet-grid/screenshots/home-pet-grid-empty-1440-light.png) · [hover](home/pet-grid/screenshots/home-pet-grid-hover-1440-light.png) · [notes](home/pet-grid/NOTES.md)

Supporting, not deliverables: the nav [render report](nav/_build/render-report.json) and [1024/1280 diagnostics](nav/_build/diagnostics/) (15 frames).

## 6 · The shortlist

### nav → 01 · Title Band

**Why it wins.** It is the only direction that **removes the duplicate and puts the page's one `h1` in the navbar** while also doing the toggle move the owner asked to consider. The current section is printed once: on household routes it is the 24/600 `Home` in the band, and the nav shows the four siblings; on `Bella → Vaccinations` the `h1` is the pet and `Vaccinations` keeps a 2 px rule + 600. Nothing is filled; hover is ink only; the rule is 6.03/8.78:1. It fits both 1440 states and the 1024 rail with **0 overflow** in its six machine-measured frames (the whole nav set is 18/18 clean), and loses a whole `PageHeading` block (~60 px) in exchange for a 12 px taller band.

**Implementation cost (structural).**
- `../../src/components/layout/AppTopNav.tsx`: gains the title block (overline + `h1` + `page-title`), the 34 px collapse button, and the band's layout; loses the “no title” assumption.
- `../../src/components/layout/AppSidebar.tsx`: removes the expanded brand-row toggle (the rail toggle still needs a home — decide one control); the brand row becomes mark + wordmark.
- `../../src/components/layout/AppShell.tsx`: the header now owns the only heading; content top padding changes because `PageHeading` is gone.
- `../../src/components/app/PageHeading.tsx` and every route that renders it: drop the title/overline/meta surface; the page action slot still has to live in the content toolbar.
- `../../src/styles/tokens.css`: one new header height (76 px, or a `--header-height-title-band` alias). No new palette entries; the active paint is existing tokens + CSS.
- `../../e2e/layout.spec.ts`: **two deliberate supersessions the owner must approve** — the title moves from `main.left + 24` to about `main.left + 86`, and the existing “header hosts no toggle” assertion is reversed. `page-title` is referenced on **65 lines across `src/` and `e2e/` (12 spec files)**; the test id and the strings (`Home`, `Bella`, `Journal`) stay, but the geometry changes.

**Risks to settle before a build.**
- The h1 no longer shares the 24 px content gutter. Either accept the toolbar step (toggle, hairline, then title) or move the title to the gutter and place the toggle after it; the mock chose the former.
- On household routes the current section leaves the nav, so the remaining four links shift a slot when the section changes, and no nav item carries `aria-current` (the `h1` is the marker). Decide whether that is acceptable or keep `Home` in the nav and accept one repeat.
- The overline only survives at 1440 with the sidebar expanded; below that it is hidden to keep the band from overflowing (the 1024 diagnostic proves the fix). The 1024 rail keeps it.
- The 1024 rail is a user-collapsed state, not the app's default at exactly 1024; see the cross-direction note in §7.

**Runner-up:** nav 03 if the owner wants the navbar to dominate the greeting and will accept 90 px plus the action/date moves. **Rejected as first build:** nav 02 (no visible title; see §8).

### sidebar → 01 · Quiet column (D1)

**Why it wins.** It answers “cramped” with the most evidence: **280 px wide, 24 px gutters, 52 px rows with a 6 px gap, 14.5→15 px type**, and it removes the fill entirely. Selection is a genuine type step (500→700 + ink) plus a 2 px accent ring on the avatar; hover is ink plus a 1.5 px muted ring. The ring is the non-colour, 6.03/8.78:1 cue, and it survives the 72 px rail as the same avatar ring. The single-line row has measured room (longest name 50.6 px, widest status 92.6 px, 231 px usable), so nothing truncates at 1440.

**Implementation cost (component; no data).**
- `../../src/components/layout/AppSidebar.tsx`: width 240 → 280, gutters 16 → 24, rows 52 px with 6 px gap, 32 px avatars, single-line name + right-aligned status, “All pets” as a 44 px row with the existing `sidebar-all-pets` id, selected/hover as classes + avatar ring instead of `bg-sidebar-accent`. Keep `sidebar-pet-*`, `sidebar-add-pet`, `aria-current`.
- `../../src/styles/tokens.css`: `--sidebar-width` 240 → 280 (the component still uses literal px for the 180 ms interpolation).
- `../../src/index.css` or the row classes: ring + 2 px focus outline; delete the `.app-nav-item[data-active]` fill branch.
- `../../e2e/layout.spec.ts` is unaffected **if the toggle stays in the brand row**; the 1024 rail-at-1024 proposal touches `FORCED_RAIL_BELOW` and `resize.spec` and is a separate owner decision.

**Risks.**
- The status moves from a second line to the right edge; if the owner scans statuses more than names, D2/D3's two-line shape is better.
- The selected name is 1 px larger, so the row shifts slightly on selection; dropping the size step (700 only) removes it at the cost of one cue.
- At exactly 1024 the app is expanded (240 today); a 280 px column there leaves 744 px of content, which worsens the 7-column table clip. The mock's 1024 rail avoids this only if the breakpoint changes. Do not ship 280 + expanded at 1024 without measuring the table.

**Runner-up:** D3 if the 72 px rail is the priority — its 20×3 px bar is the best cue at that size. **Rejected as first build:** D2 (partial width answer; §8). D3 is not rejected on quality.

### Home → KPI Trends

**Why it wins.** It is the Home concept that adds the most information available nowhere else in the app: **a six-month due forecast** (January 7 doses is invisible on today's 30-day Home) and **a ten-week logging rhythm** (13 vs 11 entries this week). It strips the four tinted counters into one flat strip with hairline dividers, which is the same “less fill, more type” direction as the owner's sidebar complaint, and at 1024 it keeps the two decision-critical pieces (forecast + attention) while dropping the secondary logging/right-hand cards. The empty state is designed (named owner, no pets): zero counters, empty chart panels with a next action, no fake axes.

**Implementation cost (component + data; no schema).**
- One pure derivation module (forecast by month from the **already-loaded** `loadAttentionRows()` doses; weekly buckets from journal), ~90 lines including types.
- One **wider journal read** beyond the newest 6 rows. `../../src/lib/hooks/useDashboardData.ts` already calls `loadAttentionRows()` + `listJournal({ limit: DASHBOARD_RECENT_LIMIT })`; the store already indexes `occurredAt` and `[petId+occurredAt]`, so call `listJournal()` without the limit (60 demo rows) or add a `since` range. **No schema, index, migration or route change.**
- Expose the series on `DashboardData`; render as inline SVG (7 rounded bars + 4 gridlines; one area + line + 10 dots); CSS 2×2 strip and hide rules at 1024; empty-state panels.
- No dependency, no chart library, no new chunk; budget ~**1–2 kB gzip** of added JS + SVG markup; tests for month bucketing across the year boundary, a DST week, and “overdue is not a month”.
- The mock date is fixed (2 Dec 2026) and the real app computes against today; the 60 demo journal rows are the only scale assumption.

**Integration:** this concept assumes the nav band carries the visible “Home” (as all three Home concepts do). With nav 01, that is exactly the shortlist's shell. If the nav band does not carry the title, add ~60 px of `PageHeading` back and the 1024 layout gets tighter. If nav 03 is chosen, remove the content date from Home — the masthead already prints it.

**Why not the higher score.** H3 (pet-grid) scores 27.0 vs KPI's 24.5 on the six criteria, and I am not hiding that. Those six criteria measure shell quality (heading, state, density, contrast, cost, mobile); none measures whether Home adds information. KPI adds the forecast and rhythm; the pet grid mostly restates the sidebar roster with more detail. If the owner's priority is per-pet action and the easiest mobile path, choose pet-grid — it is the safer build, and I would not argue against it.

## 7 · The three together — integration notes

The three picks are coherent: one `h1` in the band, **no filled active state** anywhere, weight/ink plus one shape cue, a 24 px content gutter, status as dot + text, and Home as a flat, typographic board. But four things cross the boundaries and must be decided once, not three times:

1. **Who owns the sidebar toggle.** Nav 01 moves it into the band; the sidebar mockups still draw it in the brand row because their scope deferred it. If 01 ships, remove the expanded brand-row control (keep one rail affordance if needed) and use `aria-expanded` + `aria-controls` with a stable name (“Toggle sidebar”), not the current `aria-pressed`. That frees the space the toggle occupied and lets D1's “mark + wordmark” brand row keep its 24 px gutter.
2. **The 1024 sidebar mode.** The nav frames show a user-collapsed rail at 1024 and the sidebar frames propose one; Home shows the expanded 240 px column because that is today's rule (`<1024` forced rail). Pick one. If rail-at-1024 is adopted, re-shoot the Home 1024 frames with 952 px of content (they will look better); if expanded stays, D1's 280 px at 1024 is a measured risk and the nav 01 overline is dropped as designed. This is one owner decision, and it changes `FORCED_RAIL_BELOW` / `resize.spec`.
3. **Exactly one `h1`, exactly one date.** 01 and 03 put the `h1` in the band; the Home concepts already hide theirs, so keep one (do not combine a hidden `h1` in the header with the hidden `h1` in Home). 03 also moves the date into the masthead; every Home concept still prints “Wednesday 2 December 2026” above the greeting, so remove that line if 03 wins.
4. **Two underline languages.** Nav 01's active rule is a 2 px underline; sidebar D2's selected state is also a 2 px rule. If D2 is chosen, the app has two “current” underlines in the same viewport. D1's weight + ring avoids the collision — a small but real reason the 01 + D1 pairing is cleaner than 01 + D2.

The combined e2e exposure is honest: **one superseded geometry pin** (`layout.spec.ts` title at 24 px, and the header-toggle assertion) and **one breakpoint decision** (rail at 1024). No page-title string changes; no data changes from the nav or sidebar; Home's only extra read is journal.

## 8 · What I would reject, and why

| Direction | Decision | Why |
|---|---|---|
| **nav 02 · Weight & Air** | **reject as the first build** | It removes the duplicate best and is the calmest at 1024, but it removes the page title too: the content greeting remains the largest type, so the navbar does not gain the authority the owner asked for. Keep it as the control case for “do we need a title at all?” — not as the implementation. |
| **nav 03 · Masthead** | **not rejected — runner-up** | The most header-like and the only one where the title clearly dominates the greeting; but 90 px, relocated page actions, a moved date and the largest e2e/screenshot churn make it the expensive answer. Choose it only if the owner wants the bolder look and accepts the height. |
| **sidebar D2 · Ledger** | **reject as the first build** | 264 px / 20 px gutters are only a 24 px answer to “cramped”; the hairlines add a second structural language the owner did not ask for; the hover line is 1.99:1 light. It is the lowest churn, so it is the fallback if cost dominates — not the design answer. |
| **sidebar D3 · Gutter** | **not rejected — runner-up** | The 20×3 px bar is the clearest selection and the only cue that is identical in the expanded column and the 72 px rail; but 13/11.5 px type is the densest of the three and reads against “cramped” if the complaint is about label size. Keep it as the rail-language fallback. |
| **Home H2 · Week, then month** | **reject as the first build** | The richest temporal answer, but at 1024 the chips truncate (“Annual wellness…”), the lane drops names to initials and the Today card disappears; it duplicates the Appointments calendar's job, carries the most logic and is the least mobile-ready. |
| **Home H3 · Roster** | **not rejected — runner-up** | It scores highest on the six criteria and is the cheapest/most mobile-ready, but the six cards largely restate the sidebar roster and add no household-level information. Choose it if per-pet action is the priority; otherwise it is the second screen, not the new Home. |

## 9 · Taste versus evidence — what I would pick, and where I am unsure

**I would pick nav 01 + sidebar D1 + Home KPI.** The evidence for each is on the table: all three fit 1440 and 1024 without overflow in the delivered frames, all three remove the fill, and the contrast and cost claims are checkable against the tokens and the code. The choices that are not decided by evidence:

- **Nav 01 vs 02 is a genuine tie (24.0 each).** I break it on the owner's words: “the navbar itself should carry more authority” is a request for a header, and 02 deliberately has no visible title. I am **least sure about this** — if the owner's real preference is the quietest possible shell, 02 is the better taste, and it is also the cheapest to fit at 1024. 03 is the better *authority* render but costs more than it adds for a first build.
- **Sidebar D1 vs D3 is a tie (25.0 each).** I break it on “cramped”: D1 adds 40 px of width, 8 px of gutter and 1.5 px of type; D3 is tighter than today's labels. If the rail's selection language is the priority (the app forces a rail below 1024, and the rail is how the sidebar looks on a phone later), D3's bar is the more durable cue. I am unsure how much the owner values the two-line status; if status is the sidebar's main job, D2 deserves a second look despite its lower score.
- **Home KPI contradicts the score table.** H3 is 2.5 points higher on the six criteria; I still recommend KPI because Home's value is the household question the app does not answer elsewhere. This is the clearest taste call in the review. If the owner wants a roster, H3 is the safer build and the scores support it.
- **No owner references exist**, so no recommendation is matched to a look the owner has already approved. “Authority”, “heavy”, “cramped” and “quiet” are taste readings from the images; the sizes, contrasts, overflow numbers and data costs are evidence.

## 10 · Limits of this review

- **Mockups only.** No `src/**` file was edited, no new mockup was made, no git command was run, and no implementation was started.
- **No focus captures** in any direction; the 2px ring is documented, not shown. This is the largest unrendered state and should be checked in the build, especially the selected-and-focused row.
- **No <1024 mobile renders**; the 1024 rail is the narrowest evidence. The Home concepts' mobile claims are structural (CSS stacking), not captured.
- **Contrast is mostly computed from tokens**, not sampled from the PNGs; I sampled only nav 03's masthead bar (it matches). Anti-aliasing and alpha layers (`/85`) are not modelled.
- **No re-render** of the sidebar or Home sets; their existence, sizes, self-containment and hover diffs were verified from the files, but their browser console/network claim is their notes' claim, not a fresh run. The nav set has a machine report.
- **One mock date** (2 Dec 2026) and one demo household; no edge cases beyond the supplied empty state (no pets, named owner). The first-run takeover is out of scope.
- **The 1024 inconsistency is not resolved here**: nav/sidebar show a rail at 1024; Home shows expanded. It is flagged as a decision, not averaged away.
- **No owner references**: the taste calls above are mine, not the owner's.

If the owner wants one next move, it is: **approve nav 01 + D1 + KPI, decide the 1024 sidebar mode and the two e2e supersessions, then build the shell before any page.** If the owner wants the bolder header instead, swap nav 01 for 03 and remove Home's date line; the rest of the shortlist stands.
