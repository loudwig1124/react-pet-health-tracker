# t8 · Re-verify the repaired shell (round 2) — report

Tree: `pet-health-react/` after t5/t6/t7 (no git commands were run; the tree is uncommitted). Build under
test: `dist/` written 2026-12-02 23:56, **no `src/` or `e2e/` file newer than it** at the time of the gate
(the temporary harness below was created afterwards and removed again). Every render was served by a
Playwright-managed **fresh** `vite preview` on an isolated free port — never a stale preview.

**Labelled repair applied by the verifier:** `pnpm format:check` failed on the delivered tree on
`src/lib/__tests__/shell.test.ts` (a five-line array that oxfmt wants on one line). The verifier ran
`oxfmt` on that one file (whitespace only, no test semantics), captured the diff at
`docs/build/evidence/t8-format-repair.diff`, then re-ran the gate. Everything below is the post-repair tree.

## 1 · Gate table (repaired tree, fresh bytes)

| # | Command (from `pet-health-react/`) | Result | Evidence |
|---|---|---|---|
| 1 | `pnpm typecheck` (`tsc -b`) | **PASS** exit 0 | — |
| 2 | `pnpm lint` (`oxlint`) | **PASS** 0 errors, 5 pre-existing `docs/design/**` warnings | — |
| 3 | `pnpm format:check` (`oxfmt`) | **PASS** 263 files after the labelled repair | `t8-format-repair.diff` |
| 4 | `pnpm test` (`vitest run`) | **PASS** 65 files / **511 tests** | — |
| 5 | `pnpm build` + size gate | **PASS** | §2 |
| 6 | `PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=53971 pnpm exec playwright test --workers=1` (full suite, Playwright-managed fresh preview) | **PASS 84/84** in 2.4 m | `docs/build/evidence/t8-playwright.log` |
| 7 | `PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=<free> pnpm exec playwright test e2e/t8-verify.spec.ts --workers=1` (browser harness) | **PASS 5/5** in 39.7 s | `docs/build/evidence/t8-visual-final.log` |
| 8 | `node scripts/check-size.mjs` | **PASS** | `t8` size numbers below |

No console or page error occurred in any run: every spec and the harness import the shared
`e2e/support/fixtures.ts` console guard, which fails the test on any `console.error`/`pageerror`.

### Size (gzip, `dist/`)

| Metric | Measured | Limit | Verdict |
|---|---|---|---|
| **First load (shell + `/`)** | **185.2 kB** | 200.0 kB | PASS |
| Initial CSS | 16.8 kB | 35.0 kB | PASS |
| Largest lazy chunk | 24.3 kB (`write-helpers`) | 90.0 kB | PASS |
| `DashboardOverview` island | 7.0 kB | 90.0 kB | PASS |
| All JS chunks | 344.4 kB / 83 files | — | — |
| Eager-shell content (no table/calendar/palette/chart/motion markers) | leaked: none | — | PASS |

## 2 · The four repaired findings, verified in a browser

### SHELL-01 · PASS

Measured with the demo household, 1440×900 (`docs/build/evidence/verify-t8-shell.json`):

| State | Nav | Current-section marker | H1 | Section markers |
|---|---|---|---|---|
| `/pets/demo-pet-bella/vaccinations` | **5 links**: Home / Appointments / Vaccinations (badge 5) / Health Records / Journal | `topnav-vaccinations`: `aria-current="page"`, `data-active="true"`, weight **600**, colour **ink** `rgb(27,26,24)`, `::after` **2 px** `rgb(14,107,95)`; sibling links stay 500 / `rgb(79,75,71)` | “Bella”, **no** `aria-current`, **no** rule | **1** (nav) |
| `/pets/demo-pet-bella` (overview) | 5 links | `topnav-home` marked the same way | “Bella”, no `aria-current` | 1 (nav) |
| `/appointments` (household) | **4 links**: Home / Vaccinations / Health Records / Journal — the section left the row | **no** nav marker | “Appointments”, `aria-current="page"`, `data-current-section`, 2 px accent rule | **1** (h1) |
| `/` (household) | 4 links, no Home | no nav marker | “Home”, `aria-current="page"` + rule | 1 (h1) |

`aria-current` never sits on the pet h1, the current section is never printed twice (header text on the
pet route contains “Vaccinations” once and the descriptor once), and the household h1/rule pair is exactly
the mock's promoted-section case. Screenshots:
`t8-pet-vaccinations-1440-light.png`, `t8-household-appointments-1440-light.png`,
`t8-pet-vaccinations-1024-{light,dark}.png`; the marker rule survives 1024 (section stays in the nav).

**Note on the acceptance wording “exactly one `aria-current` exists on the page”.** The page has **2**
`aria-current="page"` nodes on a pet route: `topnav-<section>` (the section marker, 1) and
`sidebar-pet-<id>` (the D1 selected-pet row, pre-existing shipped behaviour that t7 explicitly called out
and the shell contract keeps). Household routes and `/pets`, `/profile`, the 404 have exactly **1**
(`page-title`). The *section* marker is exactly one on every route; if the owner wants the literal total to
be 1 on pet routes as well, the sidebar row marker has to be dropped — a D1 contract decision, not a silent
verifier repair (§4, N1).

### SHELL-02 · PASS

On `/pets/demo-pet-bella/vaccinations` at 1440 the overline reads **“Dog · Golden Retriever mix”** (rendered
uppercase), never “Vaccinations”; the section prints once, in the nav. At 1024 the approved <1440 expanded
rule hides the descriptor (`display:none`) while the section stays visible in the nav — no text printed
twice, none missing. Evidence: `verify-t8-shell.json`, `t8-pet-vaccinations-1440-light.png`,
`t8-pet-vaccinations-1024-{light,dark}.png`.

### HOVER-01 · PASS

With Vaccinations current on the pet route, hovering the non-current Journal at 1440
(`verify-t8-hover.json`):
- hovered Journal: weight **500**, colour **ink** `rgb(27,26,24)`, `::after` content **none**;
- current Vaccinations keeps `::after` **2 px** `rgb(14,107,95)`;
- household `/appointments`: hovered link `::after` **none**, h1 keeps its 2 px rule.

Frames: `t8-hover-1440-{light,dark}.png` (mouse on Journal, rule only on the current Vaccinations).

### NAV-01 · PASS

1024×768, sidebar **248 px**, five-link pet route with **both** badges (Vaccinations 5 + Appointments 1),
same numbers in dark (`verify-t8-nav-1024.json`):

| Metric | Light | Dark |
|---|---|---|
| nav clientWidth / scrollWidth | **440 / 440** | **440 / 440** |
| nav item right edges | 433.2 / 549.2 / 659.5 / 761.1 / **815.8** | same |
| nav right edge | 830 (14.2 px slack after Journal) | 830 |
| clipped items | **[]** | **[]** |
| document / header / main overflow | **0 / 0 / 0** | **0 / 0 / 0** |
| badges | `nav-badge-appointments=1`, `nav-badge-vaccinations=5` | same |

Screenshots: `t8-nav-1024-five-links-both-badges-{light,dark}.png`. This is the state t1's “387 vs 386”
claim missed (one badge only) and t7's 440/440 fix restores with headroom.

### Both themes, selected+focused, one mark

- `t8-home-1440-{light,dark}.png`, `t8-home-1024-{light,dark}.png` — 76 px band, h1 Home + overline,
  4 household siblings, 280/248 sidebar, KPI strip, 7-bar forecast, 10-dot rhythm, quick log on the
  greeting row; dark complete.
- Selected + focused frames (never rendered before this round): `t8-focus-current-section-1440-{light,dark}.png`
  (current Vaccinations focused: 2 px accent ring + its 2 px rule + 600; `:focus-visible` true,
  `outline:none`; light ring `rgb(14,107,95)`, dark ring `rgb(87,199,182)`) and
  `t8-focus-selected-sidebar-1440-{light,dark}.png` (selected Bella row focused: 700 name, transparent
  background, same accent ring). Evidence: `verify-t8-focus.json`.
- **Single mark:** `petlog-mark` = 1, `band-brand` = 0, `sidebar-brand` = 1 at 1440/1024; the rail keeps the
  mark and drops the wordmark (`wordmark` 1 → 0 at 900) — `verify-t8-visual.json`.
- `page-title` contract re-checked on all 13 routes: one `page-title` and one `h1` each, old strings intact
  (Home / All pets / pet name / Appointments / Vaccinations / Health Records / Journal / Profile /
  Page not found), household h1 marker vs pet nav marker exactly as above — `verify-t8-titles.json`.

## 3 · Every changed e2e assertion (delta from the s1 tree t3 verified)

Only these five spec files changed. No skips, no `.only`, no `test.fixme` anywhere in `e2e/` or `src/`;
`grep` count = 0.

| File:line | s1 assertion | Repaired assertion | Why |
|---|---|---|---|
| `layout.spec.ts:94-104` | band mark holds the gutter (`brand.left = main.left+24`), h1 follows it | **DELIBERATE SUPERSESSION (t5/O2)**: title block in the gutter (`title.left = main.left+24`), `band-brand` count 0, exactly one `petlog-mark` | O2 single mark; stronger alignment pin |
| `layout.spec.ts:157-227` | (no such test) | **new** “five-link pet band fits at 1024 with both badges (NAV-01)”: 5 links, current marked, both badges >0, `navScrollWidth <= navClientWidth`, no clipped item, 0 page/band/content overflow | NAV-01 regression guard |
| `layout.spec.ts:106-119` | header hosts the only toggle (owner-approved supersession) | unchanged | — |
| `shell.spec.ts:62-63` | (no mark assertions) | `band-brand` 0 + one `petlog-mark` in the shell at 1440 | O2 |
| `shell.spec.ts:274` | (no mark assertion) | one `petlog-mark` in the 900 rail | O2 |
| `shell.spec.ts:124-133` | pet section: h1 `aria-current`, `page-section` = section label, `topnav-<section>` count 0 | h1 **not** `aria-current`, `page-section` **“Dog”**, `topnav-<section>` `aria-current="page"` + `data-active` (reload included) | SHELL-01/02 |
| `shell.spec.ts:140-142` | pet overview: h1 `aria-current`, `topnav-home` count 0 | h1 **not** current, `topnav-home` `aria-current="page"`, `page-section` “Dog” | SHELL-01/02 |
| `shell.spec.ts:164-166` | mouse-nav loop: h1 `aria-current`, `page-section` section label, `topnav-<key>` count 0 | h1 **not** current, `page-section` “Dog”, `topnav-<key>` `aria-current` | SHELL-01/02 |
| `shell.spec.ts:~178-190` | Home clears via band-brand | Home clears via `topnav-home` (present again) **and** sidebar-brand; pet-overview URL assertion added; unused `SECTIONS_BY_KEY` removed | Home is in the nav again |
| `dashboard.spec.ts:93-95` | h1 `aria-current`, `page-section` “Vaccinations” | h1 **not** current, `topnav-vaccinations` `aria-current`, `page-section` “Dog” | SHELL-01/02 |
| `journal.spec.ts:128-130`, `:217-219` | h1 `aria-current`, `page-section` “Journal” | h1 **not** current, `topnav-journal` `aria-current`, `page-section` “Dog” | SHELL-01/02 |
| `schedule.spec.ts:391-393`, `:444-446` | h1 `aria-current`, `page-section` section label | h1 **not** current, `topnav-<section>` `aria-current`, `page-section` “Dog” | SHELL-01/02 |

Unit-test changes that ship with the same rule (not e2e, listed for completeness):
`src/lib/__tests__/shell.test.ts` (pet overline → descriptor, nav 5 on pet paths),
`src/app/__tests__/shell.test.tsx` (pet h1 not current, nav item current + `data-active`, page-section
“Dog”), `src/lib/__tests__/theme-tokens.test.ts` (the no-fill guard now forbids a `background` on
`[data-active='true']` instead of forbidding the selector, allowing the 2 px `::after` rule), and
`src/routes/dashboard/__tests__/dashboard-page.test.tsx` (t6: quick log rides the greeting row).

**Supersession audit:** `layout.spec.ts` still contains exactly **two** `SUPERSESSION` markers (lines 94
and 106). The second is the owner-approved header-toggle reversal; the first is the t5/O2 re-documentation
of the s1 title-pin supersession (the band mark is gone, so the h1 is back in the gutter; the replacement
adds single-mark assertions rather than dropping any). No other assertion was relaxed silently: the
remaining changes above all *add* the nav-marker/descriptor assertions the mock requires.

## 4 · Findings

### N1 · note (acceptance wording) — literal `aria-current` total on pet routes is 2, section markers 1

`topnav-<section>` (the section) and `sidebar-pet-<id>` (the D1 selected pet row) both carry
`aria-current="page"` on pet routes; household routes have exactly one (`page-title`).
`src/components/layout/AppSidebar.tsx:323` is the pre-existing shipped marker; t7 named it as the only
second node. The repaired SHELL-01 contract is satisfied (exactly one *section* marker, nav XOR h1). If the
owner wants the literal page total to be 1, remove the sidebar marker (unit test
`src/app/__tests__/shell.test.tsx:185` and the shell contract would follow) — not done here: that is a
design-contract decision.

### O1 · LOW — stale doc comments describe the s1 rule, not the repaired one

- `src/components/layout/AppTopNav.tsx:54-68`: “the current one left the nav”, “`aria-current="page"`
  lives on the `h1`: a nav item can never be `page`…”.
- `src/index.css:68-72`: “The current page is the h1, so no nav item is ever 'active'”.
- `src/index.css:112-118`: “Pet routes keep the section in the overline instead…”.
- `src/lib/shell.ts:134-141`: “the current section is promoted into it (household routes) or above the
  pet's name (scoped routes)… no nav item is ever the current page”.

All four now contradict the implemented household-only rule. Comments only — no behavioural effect. Left
to the code owner (shell implementer) for a one-line doc pass; the re-reviewer may want it before/or after
the verdict.

### O2 · LOW — demo-date rollover changes the Home forecast digits, not the chart contract

The demo seed is relative to “today”; these renders happened after midnight (Thursday 3 December 2026), so
the demo forecast reads 2 / 3 / 4 / 5 / 1 / 0 / 7 where the 2-December design mock reads 2 / 3 / 7 / 2 / 1 /
0 / 7. The **7-bar contract (overdue + six forward months) holds** and the labels are correct; the design's
digits are tied to its fixed mock date (the design NOTES say so). Not a defect.

### F1 · LOW (reporting) — t7's “format:check PASS” was stale on the delivered tree

`format:check` failed on `src/lib/__tests__/shell.test.ts` at the start of this round; the verifier's
one-line whitespace repair (captured in `t8-format-repair.diff`) makes the gate green. No functional change;
`vitest`/`build`/Playwright were re-run after it.

No other defect was found: the four repaired findings verify in the browser, no skips/`.only`, no console
errors, the single mark is single, and the two documented `layout.spec` supersessions are the only relaxed
assertions.

## 5 · Artifacts

- Harness (kept for reproduction, removed from `e2e/` after the run):
  `docs/build/evidence/t8-verify.spec.ts`.
- JSON: `verify-t8-shell.json`, `verify-t8-hover.json`, `verify-t8-nav-1024.json`,
  `verify-t8-visual.json`, `verify-t8-focus.json`, `verify-t8-titles.json`;
  diff `t8-format-repair.diff`.
- Logs: `t8-playwright.log`, `t8-visual-final.log` (re-run from the lint-cleaned harness copy; plus the
  intermediate `t8-visual-run*.log`).
- 16 PNGs in `docs/build/shots/t8-*`: Home 1440/1024 in both themes; pet Vaccinations 1440 light and
  1024 light+dark; household Appointments 1440 light; current-section-focused and selected-sidebar-focused
  in both themes; hover light+dark; NAV-01 1024 both badges light+dark.
