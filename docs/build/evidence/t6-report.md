# t6 · Verification — V1 page head on all four sections + one h1 per route

| | |
| --- | --- |
| Task | t6 — Verify the V1 page head and the heading move on fresh bytes |
| Verdict | **PASS** — all seven acceptance criteria are met on fresh bytes; one **owner-decision finding** (F1: head spacing is 16 px tighter than the approved V1 mockup, though it matches plan 09's written metrics) and two observations; no product repair applied |
| Snapshot | Uncommitted shared tree. t5 files last written 19:14 (local), t8 Home files 19:29, final `pnpm build` 19:36:53, final gate 19:36–19:37; **no `src/` or `e2e/` change after the gate**. Verifier ran **no git commands** and made **no app-code edits**; writes are confined to `docs/build/shots/` and `docs/build/evidence/`. |
| Harness | [`t6-verify.mjs`](./t6-verify.mjs) (DOM measurements, route walk, band, non-goals), [`_t6-nongoal-probe.mjs`](./_t6-nongoal-probe.mjs), [`_t6-gap-probe.mjs`](./_t6-gap-probe.mjs); re-runnable against `pnpm preview --port <free>` |
| Gate logs | [`t6-final-typecheck.log`](./t6-final-typecheck.log) · [`t6-final-lint.log`](./t6-final-lint.log) · [`t6-final-format.log`](./t6-final-format.log) · [`t6-final-vitest.log`](./t6-final-vitest.log) · [`t6-final-build.log`](./t6-final-build.log) · [`t6-final-playwright.log`](./t6-final-playwright.log) |

## 1 · Gate table (final tree, fresh bytes)

| Step | Command | Result | Numbers |
| --- | --- | --- | --- |
| Typecheck | `pnpm typecheck` | **PASS** (exit 0) | `tsc -b`, 0 errors |
| Lint | `pnpm lint` | **PASS** (exit 0) | `oxlint`: **0 errors**, 8 warnings · 314 files / 117 rules. All 8 warnings are pre-existing in `docs/design/**` (`no-unused-vars` / one `no-dupe-keys`), none in `src/` or `e2e/`. |
| Format | `pnpm format:check` | **PASS** (exit 0) | `oxfmt`: all 268 matched files formatted |
| Unit/integration | `pnpm test` | **PASS** (exit 0) | **67 files / 536 tests**, 0 failed |
| Build + size gate | `pnpm build` | **PASS** (exit 0) | first load **185.1 / 200.0 kB**, initial CSS **16.7 / 35.0 kB**, largest lazy chunk **24.3 / 90.0 kB** (`write-helpers`), all JS 345.6 kB gzip across 84 files |
| Playwright (all specs) | `PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=4463 pnpm exec playwright test` | **PASS** (exit 0, 45.3 s) | **100/100 passed**, 0 failed, **0 skipped**; Playwright-managed fresh `vite preview` on port 4463 (`reuseExistingServer: false`), 5 workers. Includes the 7 new `e2e/page-head.spec.ts` tests. |

Notes: a first gate run at 19:22 (before the concurrent t8 Home change landed) was also green (typecheck/lint/test/build, Playwright 99/99); its only red step was `oxfmt` on `_probe8.mjs`, a t8 implementer probe at the repo root (created 19:19:38, outside plan 09). The implementer removed it at ~19:24 and the final format gate above is clean. The final gate re-ran every step on the rebuilt tree; only the verifier's own evidence file changed afterwards (removed an unused const in `t6-verify.mjs`; `oxlint` re-run: 8 warnings, 0 errors; `oxfmt` clean).

guided-verify extras: the React react-doctor gate was **skipped** — the guided runner provisions it with `npx -y react-doctor@<pin>` (network install), which conflicts with this task's no-new-dependency / no-network rule; the project has no react-doctor dependency. Mutation/contract/architecture gates are not applicable (UI-only change; no request/response shape, layers or dependencies touched).

## 2 · The head, measured from the render (12 fresh frames)

Fixture: `e2e` page-head fixture (Bella + Miso; 8 doses · 1 overdue, 3 visits, 4 notes, 3 entries), deviceScaleFactor 1. **Every number below is identical at 1440 light, 1440 dark and 1024 light** except the right edge pairs shown as `1440 / 1024`.

| Section | `h1` | meta (13/18, one line) | head block | head→next row | first control under it | action | action right = table right | table/feed top |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Appointments | “Appointments”, 24/30 @600, ls −0.24 | “3 visits” | 100→152 (52) | **8** | segmented “Upcoming” at 160 | 108.3×32, centred (Δ0.0) | **1416 / 1000** | **216** |
| Vaccinations | “Vaccinations” | “8 doses · 1 overdue” | 100→152 (52) | **8** | “Status” label at 160 | 149.4×32, centred (Δ0.0) | **1416 / 1000** | **234** |
| Health Records | “Health Records” | “4 notes” | 100→152 (52) | **8** | “Search records” label at 173 (card top 160) | 117.2×32, centred (Δ0.0) | **1416 / 1000** | **262** |
| Journal | “Journal” | “3 entries” | 100→152 (52) | **8** to the pet-scope quick-log row (160); filter row at 222 | quick-log row at 160 | 106.7×32, centred (Δ0.0) | **1416 / 1000** (= content edge; journal feed right is 1080 at 1440) | feed **270** |

Common to all 12 frames: band bottom 76, head top 100 (**24 px** below the band); title/meta/secondary/table left edges **304 (1440) / 272 (1024)**, i.e. on the 24 px gutter; h1 count **1**, band heading count **0**; `page-title` is the visible h1 (not sr-only); meta lines **1**; the count node exists **exactly once** in the document and **inside `page-meta`** (`vaccinations-count`, `appointments-count`, `records-count`, `journal-count`), `countsInSecondary = 0` and `inSecondary = false` in every state; document overflow **0**. Actions keep the 32 px height from the mockup.

Screenshots (12): [`t6-head-1440-light-appointments`](../shots/t6-head-1440-light-appointments.png), [`…-vaccinations`](../shots/t6-head-1440-light-vaccinations.png), [`…-records`](../shots/t6-head-1440-light-records.png), [`…-journal`](../shots/t6-head-1440-light-journal.png); the matching `t6-head-1440-dark-*` and `t6-head-1024-light-*` set is in `docs/build/shots/` (same names). Raw geometry: [`t6-head-measure.json`](./t6-head-measure.json).

## 3 · Exactly one `h1` per route (route-by-route)

All 14 canonical routes from the frozen t24 title inventory plus 4 extra entry states were walked on the seeded household; every one renders **exactly one `h1` and exactly one `data-testid="page-title"`**, with **0 headings in the band**.

| # | Route | `page-title` text | visible? | h1 count | page-title nodes | band headings |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `/` | Home | sr-only | 1 | 1 | 0 |
| 2 | `/pets` | All pets | sr-only | 1 | 1 | 0 |
| 3 | `/pets/:id` | Bella | sr-only | 1 | 1 | 0 |
| 4 | `/pets/:id/appointments` | Appointments | **visible** | 1 | 1 | 0 |
| 5 | `/pets/:id/vaccinations` | Vaccinations | **visible** | 1 | 1 | 0 |
| 6 | `/pets/:id/records` | Health Records | **visible** | 1 | 1 | 0 |
| 7 | `/pets/:id/journal` | Journal | **visible** | 1 | 1 | 0 |
| 8 | `/appointments` | Appointments | **visible** | 1 | 1 | 0 |
| 9 | `/vaccinations` | Vaccinations | **visible** | 1 | 1 | 0 |
| 10 | `/records` | Health Records | **visible** | 1 | 1 | 0 |
| 11 | `/journal` | Journal | **visible** | 1 | 1 | 0 |
| 12 | `/profile` | Profile | sr-only | 1 | 1 | 0 |
| 13 | `/settings` | Page not found | sr-only | 1 | 1 | 0 |
| 14 | `/pets/ghost-pet` | Pet not found | sr-only | 1 | 1 | 0 |
| + | `/pets/:id/health` (legacy → pet home) | Bella | sr-only | 1 | 1 | 0 |
| + | `/pets/:id/overview` (legacy → pet home) | Bella | sr-only | 1 | 1 | 0 |
| + | `/pets/deleted-pet` | Pet not found | sr-only | 1 | 1 | 0 |
| + | `/pets/deleted-pet/vaccinations` | Pet not found | sr-only | 1 | 1 | 0 |

“Old strings” are unchanged on every non-section route (Home, All pets, Bella, Profile, Page not found, Pet not found). The only intended string changes are the pet-scoped section pages, where the band’s sr-only `Bella` became the route’s visible section name (`Appointments` / `Vaccinations` / `Health Records` / `Journal`) — exactly plan 09 §Heading ownership. Raw evidence: [`t6-routes.json`](./t6-routes.json).

## 4 · Meta at 1024 + the type choice

- Chosen type: **24/30 at 600**, letter-spacing **−0.24 px** (the `text-title` token; both the mockup and the shipped app use it).
- Meta: **13/18**, **one line in all four sections at 1024** (`appointments` 3 visits, `vaccinations` 8 doses · 1 overdue, `records` 4 notes, `journal` 3 entries) — no wrap anywhere.
- Table top at 1024, chosen 24/30 → fallback 20/26 (forced on the same layout, measured after two frames): Appointments **216 → 212**, Vaccinations **234 → 230**, Records **262 → 258**, Journal feed **270 → 266**; the meta stays on one line at 20/26 too. 24/30 is the larger size that still passes the plan’s ≤250 gate on the two design-round table pages. Evidence: [`t6-head-measure.json`](./t6-head-measure.json) (`fallbackAt1024`); the implementer’s own like-for-like run is [`t5-page-head-type.json`](../shots/t5-page-head-type.json) (213/231 — 1 px apart from this independent run, inside the border-box rounding of the forced style).

## 5 · The band is unchanged apart from the removed h1

Recreated the t24 fixture exactly (demo household, `/pets/demo-pet-bella/vaccinations`, pinned to the first upcoming visit day for the 1024 two-badge state) and compared against the archived pre-change evidence [`verify-t24-light.json`](./verify-t24-light.json), [`verify-t24-dark.json`](./verify-t24-dark.json), [`verify-t24-responsive.json`](./verify-t24-responsive.json) and the pre-change frames `t24-pet-section-1440-{light,dark}.png` / `t24-band-1024-both-badges-light.png`.

| Fact | Pre-change (t24) | Now (1440 light / dark) | Δ |
| --- | --- | --- | --- |
| Header height | 76 px (band rect bottom 76) | 76 / 76 | 0 |
| Nav client / scroll width | 712 / 712 | 712 / 712 | 0 / 0 |
| Last nav link right edge | 1042.6875 | 1042.69 | 0 |
| Right-cluster left edge (`band-actions`) | 1243.875 | 1243.88 | +0.005 (rounding) |
| Breadcrumb text / household href+label / 11 px | `Household›Bella` / `/` / `Household home` / 11 px | identical | 0 |
| Five-link signature (label, href, aria-current, weight, font size) | 5 links, `topnav-vaccinations` current | identical | 0 |
| Attention badge | `nav-badge-vaccinations = 5` | 5 | 0 |
| Band headings (`h1…h6`) | 1 (sr-only `page-title`) | **0** | **−1 (the intended change)** |
| Document / header / main overflow | 0 / 0 / 0 | 0 / 0 / 0 | 0 |

1024 (− both badges): nav **475 / 475**, last link **865.72**, actions left **878**, breadcrumb 10 px household link with separator/pet name hidden — all identical to `verify-t24-responsive.json at1024`.

**Pixel proof:** the band region (x = sidebar → viewport right, y = 0…76) is **byte-for-byte identical** to the pre-change stills — mean per-channel difference **0.0**, max channel difference **0**, 0 pixels over 8/255, in all three states (1440 light, 1440 dark, 1024 light). Negative control: the same crop against `t24-home-1440-light.png` differs by up to 236/255 with 4.16 % of pixels over 8, so the comparison is sensitive. Current right-cluster boxes (unchanged, for the report): search 1243.88–1332, theme 1338–1374, avatar 1380–1416 at 1440; 878–916 / 922–958 / 964–1000 at 1024. Evidence: [`t6-band.json`](./t6-band.json), [`t6-band-pixels.json`](./t6-band-pixels.json), screenshots [`t6-band-1440-light`](../shots/t6-band-1440-light.png), [`t6-band-1440-dark`](../shots/t6-band-1440-dark.png), [`t6-band-1024-light`](../shots/t6-band-1024-light.png).

## 6 · Non-goals intact

- **`/pets` and `/profile` are not restyled.** Both render exactly one `page-toolbar`, **zero `page-head`**, and keep their shipped meta copy: `/pets` → “6 pets · 5 alerts needing attention” + “Add pet” (`page-actions` right edge 1416/1000); `/profile` → “Owner, preferences and the household data in this browser.” in the centred 768 px column (476…1244 at 1440). The route-owned sr-only h1 is visually inert: removing it at runtime leaves the toolbar/meta/actions/first-card boxes **identical** and the screenshots **pixel-identical** (max diff 0) on both pages. Evidence: [`t6-nongoals.json`](./t6-nongoals.json), [`t6-nongoal-invariance.json`](./t6-nongoal-invariance.json), [`_t6-nongoal-pets-with-h1.png`](./_t6-nongoal-pets-with-h1.png) vs [`…-without-h1.png`](./_t6-nongoal-pets-without-h1.png), and the profile pair; viewport stills [`t6-nongoal-1440-light-pets`](../shots/t6-nongoal-1440-light-pets.png), [`…-profile`](../shots/t6-nongoal-1440-light-profile.png), plus the 1024 pair.
- **The Appointments 1024 table clip is preserved, not masked.** With the shipped “Annual wellness check” text present, the table’s internal scroller is **770 / 726 px = 44 px hidden**, `overflow-x: auto`, document overflow **0**. Screenshot [`t6-overflow-1024-appointments`](../shots/t6-overflow-1024-appointments.png); the purpose text is present and the row count is 1 in the upcoming segment.

## 7 · Changed assertions and suite integrity

The implementer listed every changed assertion (t5 output); this run re-executed all of them and found no `.only`, `.skip`, `.fixme` or deleted suite in `e2e/` or `src/`:

- **Unit** — `src/app/__tests__/shell.test.tsx`: Home h1 ownership inverted (header heading count 0, exactly one h1 in content); scoped-journal `page-title` `Bella` → `Journal`; pet-home waits for the live title. `desktop-shell.test.tsx`: `band-row.firstElementChild` `page-title` → `sidebar-toggle`; band must not contain `page-title`; waits on the live title. **New** `page-head.test.tsx`: h1 ownership/meta/count placement on the section route instances, non-section routes, missing-pet states, meta content (**22 tests** = 3 `it.each` blocks × the 4 sections + 10 explicit `it`, 30 assertions).
- **E2E** — `shell.spec.ts`: scoped-section titles `Biscuit` → section name after navigation/reload and in the mouse-nav loop. `schedule.spec.ts`: legacy `?pet=` appointments `Miso` → `Appointments`; scoped vaccinations `Bella` → `Vaccinations`; scoped appointments `Bella` → `Appointments`. `journal.spec.ts`: scoped journal `Biscuit` → `Journal`. `dashboard.spec.ts`: attention-row target scoped vaccinations `Bella` → `Vaccinations`. `legacy-pet-redirect.spec.ts`: `SECTIONS` gained titles; scoped loop and `?pet=&status=` redirect expect section names. **New** `page-head.spec.ts` (7 tests: h1 ownership, head anatomy/alignment/count, 1024 type measurement, `/pets`+`/profile` non-restyle, preserved 1024 clip, frozen-band geometry vs t24, 12 frames+measurements) — all 7 passed in the final suite.
- No assertion was deleted or relaxed beyond the intentional pet-scoped title string change; no skips or `.only` in the tree; final Playwright **100/100, 0 skipped**.

## 8 · Findings

### F1 · medium (owner decision) — the head is 16 px tighter than the approved V1 mockup; it matches plan 09, not the frame

The captain’s question, measured from the render in all four sections at 1440 light/dark and 1024 light (identical values at both widths):

| Quantity | Approved V1 mockup (`docs/design/section-pages/v1-page-head/measure.json`) | Shipped | Δ |
| --- | --- | --- | --- |
| title bottom → meta top | 8 px (130 → 138) | **4 px** (130 → 134) | −4 |
| head block height | 56 (100 → 156) | **52** (100 → 152) | −4 |
| head bottom → secondary row top | **24 px** (156 → 180) | **8 px** (152 → 160) | **−16** |
| meta baseline → first filter/label/tab top | ≈28 px (baseline ≈152 → 180) | **12 px** (baseline 148 → 160) | **−16** |
| secondary row top | 180 | **160** | −20 |
| table top (Vaccinations / Appointments) | 254 / 236 | **234 / 216** | −20 / −20 |

Per-section first-control values (shipped): Vaccinations label “Status” 160, Appointments “Upcoming” tab 160, Records “Search records” label 173 (inside the 160 card), Journal quick-log row 160 (filter row 222). Journal’s head→page-secondary distance is 70 px because the pet-scope quick-log row sits between them; the first row after the head is still 8 px away, like the other three.

**Is 8 px within tolerance?** No — it is a full spacing step away from the approved frame (8 vs 24 px, 20 px cumulative), and it produces the visual the captain described: the filter labels/tabs begin 12 px below the meta baseline, reading as one dense text block (the mockup gives 28 px).

**Why it is a finding rather than a slip:** plan 09 §Type and metrics explicitly prescribes “meta 13/18 muted, **4px below the title**” and “gap to the secondary row **8px**” — the implementation follows the plan exactly. The plan and the owner-approved mockup disagree. The fix is one class each, not a re-design: `src/components/layout/PageToolbar.tsx:76` (`flex min-w-0 flex-col gap-1` → `gap-2`) and the four section wrappers `src/routes/vaccinations/VaccinationsPage.tsx:234`, `src/routes/appointments/AppointmentsPage.tsx:280`, `src/routes/records/page.tsx:116`, `src/routes/journal/JournalPage.tsx:378` (`gap-2` → `gap-6`). Measured on the rendered page by toggling only those classes ([`_t6-gap-probe.mjs`](./_t6-gap-probe.mjs), [`t6-gap-hypothetical.json`](./t6-gap-hypothetical.json)):

| Runtime change | head→secondary | table top Vacc / Appts |
| --- | --- | --- |
| shipped (group 8, title 4) | 8 | 234 / 216 |
| group 8 → 16 only | 16 | 242 / 224 |
| group 8 → 24 only | 24 | **250 / 232** |
| group 24 + title 4 → 8 (mockup exact) | 24 | **254 / 236** |

Note the conflict the owner must resolve: the mockup-exact 254 px Vaccinations table top exceeds plan 09’s **≤250** gate; the 24-only option lands exactly on 250. **No patch was applied** — the implementer owns the spacing and must re-measure the downstream table tops.

### F2 · low (observation) — Records’ table top is 262 px, above the plan’s ≤250 wording

The ≤250 gate was specified from the two design-round table pages (Vaccinations 230, Appointments 212 baselines); Records already carried a separate count line between its search card and table before this change, so its pre-change top was above 250. The measured 262 is reported here rather than silently dropped: if the gate is read globally, Records fails it; if it is read as the design-round gate, it passes. Journal has no table (feed 270).

### F3 · low (observation) — Journal’s action aligns to the content edge, not the feed edge

Journal has no table. Its primary action’s right edge is 1416 / 1000 (the content and secondary-row right edge), while the journal feed’s right edge is 1080 at 1440 (the middle grid column; at 1024 the feed spans the full 728 px column and its right edge is 1000). The head/action anatomy is correct against the page frame; only the “right edge on the table edge” wording is undefined for Journal.

### F4 · note — transient format failure from a teammate probe (resolved)

The 19:22 gate run failed `oxfmt` on `pet-health-react/_probe8.mjs`, a temporary t8 geometry probe at the repo root (created 19:19:38; outside this task’s files). The implementer removed it at ~19:24 and the final format gate is clean. Not a defect in the t5 delivery.

### F5 · note — fresh frames vs the implementer’s t5 stills

12/12 frames are the same viewport. Vaccinations frames are pixel-identical; the other sections differ only in a handful of anti-aliased pixels (mean per-channel ≤0.027, max 231 on isolated glyph pixels) caused by the fixture’s relative timestamps (appointments/journal times are generated from `Date.now()`, so a 20-minute run gap changes a few digits). No stale, missing or wrong-size frame. Evidence: [`t6-vs-t5-stills.json`](./t6-vs-t5-stills.json).

## 9 · Scope, limits and non-goals of this verification

- No git commands were run (task rule), so “pre-change” is archived evidence, not a `git diff`: t24 measurements/stills captured from the pre-change build, the design-round `reference-app.json` (captured 2026-12-03T10:38Z from the pre-change build: band 280→1440 bottom 76 at 1440, 248→1024 at 1024), and the implementer’s changed-path list. The final tree is shared with the concurrent t8 Home chart-row work; the final gate therefore includes it, but the t6 target files (`PageToolbar.tsx`, the four section routes, `AppTopNav.tsx`, the heading owners) are the ones measured, and no `src/` or `e2e/` file changed after the final gate.
- No app code was changed by this task; no new dependency, CDN or webfont. The only new files are the harness/probes/logs/JSON in `docs/build/evidence/` and the 20 fresh PNGs in `docs/build/shots/` (`t6-*`). The full-suite run regenerates the project’s own `local-*`/`edge-*` stills, as every suite run does.
- Mutation, contract, architecture and flake gates are not applicable to this UI-only change; react-doctor was skipped for the reason in §1.
- Manual review: the fresh stills were opened and inspected (light, dark, 1024; all four sections). The perceptual issue in F1 is visible in the 1440 still.

## 10 · Done?

- [x] Gate green on fresh bytes (typecheck, lint, format, 536 Vitest tests, build+size, 100/100 Playwright on a Playwright-managed preview)
- [x] All four section heads verified from the render at 1440 light/dark and 1024 light: title+meta left, action right/centred on the table edge, secondary row on the 24 px gutter, count only in the meta
- [x] Exactly one `h1` + one `page-title` per route on all 14 routes (plus 4 legacy/missing-pet paths), with the expected strings and 0 band headings
- [x] Meta on one line at 1024 for every section; type 24/30@600 reported with table tops (216/234/262/270)
- [x] Band unchanged apart from the removed h1: DOM deltas 0 and band pixels byte-identical in all three states
- [x] `/pets` and `/profile` visually unchanged (sr-only heading is layout- and pixel-inert); Appointments 1024 clip still 44 px, not masked
- [x] Changed assertions listed; no skips or `.only`; no product repair applied
