# t7 · Review — V1 page head against plan 09

| | |
| --- | --- |
| Task | t7 — independent review of the V1 page head (t5) against [`plan 09`](../../plan/09-section-page-head.md) and the design evidence [`REVIEW`](../../design/section-pages/REVIEW.md) |
| Verdict | **PASS** — all of plan 09's V1 criteria hold, the F1 spacing repair (t10) matches the approved mockup exactly (`0 px` deltas on every compared coordinate), the heading contract is single-node on all 14 route states, and the frozen band is unchanged apart from the ordered `h1` removal. Two LOW findings are documentation/transient-string notes, not blocking defects. |
| Reviewed task | t5 (implementer). The review also binds the later approved changes that touch the same file set and were verified separately: t10/t11 (F1 spacing), t12/t14 (theme toggle), t13/t14 (badges + Appointments heading), t15, t17/t20/t21 (Home), t22 (frozen-band badge wait), and the plan-13 mobile work in flight (see §1.3). |
| Bytes bound | Verifier builds by timestamp + frozen-dist manifest sha256, and the reviewed source files by sha256: [`review-t7-bytes.json`](./review-t7-bytes.json) (25 files). See §1. |
| Rule | **Review only.** No source or test file was changed; no git command was run. Writes are confined to `docs/build/evidence/` (this report and the byte manifest). |

## 1 · Binding — which bytes this review judges

### 1.1 The verifier builds

The verifier reports record a build timestamp and (from t11 on) a frozen copy of the gate `dist`.
The frozen copies still exist; their `dist/.vite/manifest.json` sha256 is recorded here so the
rendered bytes are content-addressed, not just described:

| Stage | Build timestamp (local) | Frozen `dist` | `manifest.json` sha256 | Gate recorded |
| --- | --- | --- | --- | --- |
| t6 · initial V1 | 2026-12-03 19:36:53 | not recorded | — | 100/100 Playwright; 536 Vitest; 185.1/200 kB; [`t6-report.md`](./t6-report.md) |
| t11 · F1 spacing | 2026-12-03 20:16:51 | `/tmp/t11-dist-qjZIMj` | `4309a43aed031f7b0fcb24ffb16b2efe6c68d5ac237cfb49430b16d5233026d7` | 109/109 Playwright (7 page-head tests); 546 Vitest; 185.1/200 kB; [`t11-report.md`](./t11-report.md) |
| t14 · heading + band | 2026-12-03 20:50:56 | `/tmp/t14-final-dist-4Q7S8t` | `f35baf59bf0fddf233218091d09302fa7b5e0d8c591c6f508c598cfafe0c4586` | 111/111 Playwright; 546 Vitest; 185.1/200 kB; [`t14-report.md`](./t14-report.md) |
| t21 · latest full gate | 2026-12-03 23:32:18 | `/tmp/t21b-dist-18G8CN` | `6f7072291edd87f378d2b464bbea5a39ff180dc102f1635de81cd78cd11a89e3` | **125/125 Playwright serial including all 7 page-head tests**; 552 Vitest; 187.4/200 kB, 17.1/35 CSS, largest lazy 24.3/90; [`t21-report.md`](./t21-report.md), [`t21-playwright.log`](./t21-playwright.log):68–74 |

The V1 head was verified on t6's build, repaired (F1) and re-verified on t11's
build, re-checked with the Appointments heading removal and band collateral on t14's build, and the
exact e2e spec in this tree (`e2e/page-head.spec.ts`, hash below) passed 7/7 inside t21's 125/125.
The t6 verdict alone no longer binds the tree (t10 changed the spacing after it); the t11→t21 chain
does.

### 1.2 The reviewed source

25 files are hashed in [`review-t7-bytes.json`](./review-t7-bytes.json): the heading component, the
band, the four section pages, the heading owners (including the three route error boundaries), the
20/26-vs-24/30 spec, the unit tests and the e2e specs whose assertions t5 changed. The key rows:

| File | sha256 (12-char prefix) | State |
| --- | --- | --- |
| `src/components/layout/PageToolbar.tsx` | `29eda232f19d` | post-gate mobile-only arm (§1.3) |
| `src/components/layout/AppTopNav.tsx` | `52275233279e` | within t21 gate |
| `src/components/layout/AppShell.tsx` | `a8a80a9054d1` | within t21 gate (pt-6 content pad) |
| `src/routes/vaccinations/VaccinationsPage.tsx` | `7085e1e2bf36` | post-gate mobile-only branch |
| `src/routes/appointments/AppointmentsPage.tsx` | `738b2e87704d` | post-gate mobile-only branch |
| `src/routes/records/page.tsx` | `414ca83c7160` | post-gate mobile-only branch |
| `src/routes/journal/JournalPage.tsx` | `b30444b04a43` | within t21 gate |
| `src/routes/dashboard/DashboardPage.tsx` | `a0c0e5148ab7` | within t21 gate |
| `src/routes/pets/page.tsx` | `47eb15223748` | within t21 gate |
| `src/routes/pets.$petId/page.tsx` | `8622e1846489` | within t21 gate |
| `src/routes/pets.$petId/ScopedPetGuard.tsx` | `a1c7779e7330` | within t21 gate |
| `src/routes/profile/ProfilePage.tsx` | `ffbc556d146b` | within t21 gate |
| `src/routes/not-found.tsx` | `dfbb5f3b3528` | within t21 gate |
| `e2e/page-head.spec.ts` | `b866f1a6e440` | **the exact spec t21 ran 7/7** (unchanged since t22, 21:28) |
| `src/app/__tests__/page-head.test.tsx` | `da93738e15c5` | within t21 gate |

Full table incl. mtimes and the post-gate flag: [`review-t7-bytes.json`](./review-t7-bytes.json).

### 1.3 In-flight tree drift after the last gate

At review time four V1 files had been touched **after** the 23:32:18 gate by the in-flight plan-13
mobile work, not by the V1 change:

| File | mtime | What changed | Effect on the V1 desktop criteria |
| --- | --- | --- | --- |
| `PageToolbar.tsx` | 23:48 | plan-13 P1 compact arm: `max-[767px]:items-start`, `max-[767px]:text-heading`, `max-[767px]:*:min-h-11` (lines 81, 95, 107) | none — every rule is behind `max-[767px]`; the desktop declarations (lines 80, 85, 95, 98–111) are the t11 state |
| `VaccinationsPage.tsx` | 23:56 | plan-13 P2 `isMobile ? <VaccinationCards> : <table>` branch | none — the V1 block (meta 216–224, head 239–253, secondary 265) is untouched |
| `AppointmentsPage.tsx` | 23:57 | plan-13 P2 `isMobile ? …` branch | none — the V1 block (meta 217–227, head 285–299, secondary 311) is untouched |
| `records/page.tsx` | 23:57 | plan-13 P2 `isMobile ? …` branch | none — the V1 block (meta 94–102, head 122–136, secondary 142) is untouched |

The working `dist/` was also rebuilt after the gate (00:07) by that work; its manifest hash is
`645bfbce…`, **not** a verifier-proofed build and not used as evidence here. The last gate's frozen
copy (§1.1) is the rendered evidence. Consequence: **the V1 verdict binds the desktop declaration set
that t11/t14/t21 proved; the mobile additions are outside the V1 change and outside this review.** A
fresh full gate once the mobile phases land remains a delivery prerequisite (it is not a V1 defect
and t7 neither runs nor claims it).

## 2 · Plan 09 criteria — judged from the bytes above

### 2.1 Head anatomy on all four sections — **PASS**

| Requirement (plan 09:18) | Evidence |
| --- | --- |
| Visible `h1`, section name | `PageHead` `h1[data-testid="page-title"]` — `PageToolbar.tsx:95`; used at `VaccinationsPage.tsx:239`, `AppointmentsPage.tsx:285`, `records/page.tsx:122`, `JournalPage.tsx:380` (loading state 352). Rendered 24/30 @600, `text-title`; t6 §2 and t11 §2 measured the same. |
| One meta line | `PageHead` meta `p.text-small` — `PageToolbar.tsx:98–102`; meta text per page (2.2). t11 §2: 13/18, one line at 1440 **and** 1024 on all four; e2e `page-head.spec.ts:384–385` asserts 13 px and `meta.lines === 1`. |
| Action right, vertically centred | `PageHead` `flex flex-wrap items-center justify-between` (`PageToolbar.tsx:80`) with the action group `items-center` (`:104–111`). t11 §4: action 32 px high, centre Δ **0.0** on all four; e2e `page-head.spec.ts:398–400` asserts |centreΔ| ≤ 1 px. |
| Action right edge = table right edge | t11 §4: **1416 / 1000** = table right on Vaccinations, Appointments, Records; e2e `page-head.spec.ts:426–430` asserts action.right = table.right (±1). Journal has no table, so it uses the full-width secondary row's right edge (`:426–429`) — the plan's table-edge wording is undefined for Journal (t6 F3 below). |
| Head top 24 px below the band | `AppShell.tsx:174–175` `pt-6` (24 px) under the 76 px band; t6 §2 (`t6-report.md:37`) and t11 §2: head top **100** = 76 + 24; e2e `page-head.spec.ts:394–399` asserts 24 (±0.5). |

### 2.2 Meta content rule — **PASS**

The meta states scope + amount and never the pet, section or a duplicate count:

| Page | Shipped construction | Code | Rule check |
| --- | --- | --- | --- |
| Vaccinations | `${doses} doses[ · ${overdue} overdue]`, filtered `${shown} of ${doses} doses…` | `VaccinationsPage.tsx:216–224` | no pet name, no "Vaccinations", no secondary count |
| Appointments | `${visitCount}` + household ` · ${upcoming} upcoming` (only when > 0), filtered `X of Y` | `AppointmentsPage.tsx:217–227` | no pet name, no "Appointments", no secondary count |
| Health Records | `${notes}` + household ` · ${pets}` | `records/page.tsx:94–102` | no pet name, no "Health Records", no secondary count |
| Journal | `${n} entries`, filtered `X of Y entries` | `JournalPage.tsx:336–343` | no pet name, no "Journal", no secondary count |

Evidence: e2e `page-head.spec.ts:383–397` asserts the exact fixture strings, `not.toContainText('Bella')`,
`not.toContainText(section.title)`, and `countInMeta === true`; the count node is the meta's own
(`page-head.spec.ts:388–393`). Unit `page-head.test.tsx:58–95` (section + count once in the meta),
`:157–161` (no pet name on pet scope), `:174–181` (amount + overdue from scoped data), `:204–246`
(non-section routes keep their old strings). t11 §4 confirms `inSecondary = false` and one count
node per page. Plan 09:22's duplicate count fragments are gone from all four secondary rows
(`page-secondary` blocks at `VaccinationsPage.tsx:265`, `AppointmentsPage.tsx:311`,
`records/page.tsx:142`, `JournalPage.tsx:405`).

### 2.3 Secondary row — **PASS**

The row keeps the same controls (selects / segmented toggles / search) and is re-anchored to the
24 px gutter: the row is a child of the same content wrapper as the head (`gap-6` at
`VaccinationsPage.tsx:238`, `AppointmentsPage.tsx:284`, `records/page.tsx:121`,
`JournalPage.tsx:379`), with `page-secondary` at the four lines above. t11 §4 measured left **304** at
1440 / **272** at 1024 on all four — the content gutter — and the e2e `page-head.spec.ts:418–420`
asserts the same ±1. The row never sits under the action (it is below the head block). The controls
themselves are unchanged from the pre-change page (t6 §6 and the t5 assertion list: only the count
fragment moved).

### 2.4 Heading ownership — **PASS**

| Requirement (plan 09:53–62) | Evidence |
| --- | --- |
| Exactly one `h1` per route | `PageHead` h1 vs `HiddenPageTitle` h1 (`PageToolbar.tsx:95`, `:121–126`); owners: Home `DashboardPage.tsx:44,60`; `/pets` `pets/page.tsx:104`; pet home `pets.$petId/page.tsx:86`; missing scoped pet `ScopedPetGuard.tsx:22`; `/profile` `ProfilePage.tsx:80,123`; not-found `not-found.tsx:11`; route error boundaries own one too (`dashboard/route.tsx:23`, `journal/route.tsx:25`, `profile/route.tsx:24`). e2e `page-head.spec.ts:313–360` walks 15 paths + the deleted-pet pair and asserts `h1 count === 1`, one `page-title`, and the expected string. t6 §3 walked the same 14 canonical routes + 4 extras. |
| One `page-title` node, old strings | Same spec (`:343–359`) asserts `getByTestId('page-title')` has count 1 and the old text on every non-section route (`Home`, `All pets`, `Bella`, `Profile`, `Page not found`, `Pet not found`); unit `page-head.test.tsx:225–263` repeats them. The only intended string changes are the four pet-scoped section titles (`Bella` → section name), exactly as plan 09 requires. |
| Band renders none | `AppTopNav.tsx` has no `<h1>`/heading at all (it renders `band-row`/`band-rule`/`page-section`/`topnav`/`band-actions`; `document.title` effect kept at `:81`). e2e `page-head.spec.ts:718` asserts `headerHeadingCount === 0`; unit `page-head.test.tsx:35–39` asserts exactly one `h1` and that it is not inside `app-header`. |
| Document title unchanged | `bandModel(...).documentTitle` still drives `document.title` (`AppTopNav.tsx:79–82`); the shell unit tests assert the strings (`shell.test.tsx:124–129`, etc.). |

### 2.5 Type and metrics — **PASS**

The plan asks to measure 20/26 against 24/30 and choose the larger that keeps the 1024 meta on one
line. The implementation chose **24/30 @600** (`PageToolbar.tsx:95`, `text-title`); the e2e
`page-head.spec.ts:450–548` forces 20/26 on the same layout, asserts both keep one line and that
24/30 passes the mockup table-top tolerance, and records the evidence in
`docs/build/shots/t5-page-head-type.json`. t11 §3 compares the shipped render to the approved V1
mockup (`docs/design/section-pages/v1-page-head/measure.json`) at 1440 and 1024: title→meta **8.0**
(0 px delta), head→secondary **24.0** (0 px delta), secondary top **180**, table tops **254 / 236**
(0 px delta), action centre Δ0.0 — the approved frame exactly. t6's F1 (medium) was the pre-t10
4/8 px spacing; **F1 is closed by t10 and verified by t11**, not open.

### 2.6 Non-goals and false consequences — **PASS**

| Check (task contract) | Result | Evidence |
| --- | --- | --- |
| `/pets` and `/profile` not restyled | PASS | `pets/page.tsx:104–112` = `HiddenPageTitle` + `PageToolbar`; `ProfilePage.tsx:123–124` same, copy unchanged. e2e `page-head.spec.ts:552–569` asserts page-head absent, toolbar present, strings; t6 §6 measured the sr-only h1 removal layout/pixel-inert. |
| Band otherwise untouched | PASS | The V1 change's band delta is **only** the removed sr-only h1: t6 §5 measured the band region **byte-identical** to the t24 stills (mean 0.0, max 0, 0 px > 8/255 in 1440 light/dark and 1024; negative control differs up to 236/255), header 76, nav 712/712, five-link signature and breadcrumb identical. t14 §5 re-confirmed the band with the later owner-approved t12 theme toggle and t13 badges (last link 1058.6875, actions 1243.875 unchanged); e2e `page-head.spec.ts:598–730` pins that geometry. |
| Appointments 1024 clip still present and documented | PASS | Plan 09:78 keeps it on the backlog; e2e `page-head.spec.ts:571–596` asserts the inner scroller still overflows by > 40 px (`overflow-x` not hidden) and the document does not scroll sideways; t6 §6 measured **770 / 726 = 44 px**, content intact. |
| No new dependency | PASS | `package.json` mtime **2026-12-02 15:04:39** and `pnpm-lock.yaml` **2026-11-25 12:35:09** both predate the t5 implementation files (19:14 on 2026-12-03); 17 runtime deps, no `recharts`/chart package; the touched files import only existing modules. |
| No `test.skip`/`.only`/`fixme` | PASS | Grep over `e2e/*.spec.ts` and `src/**/*.{test,spec}.*` returns **0**; t6 §7 lists every intentionally changed assertion and no deletion/relaxation beyond the pet-scoped title strings. Spot-checked the listed changes are present: `shell.spec.ts:14–19,76–81`, `schedule.spec.ts:469,510,564`, `journal.spec.ts:127`, `dashboard.spec.ts:134`, `legacy-pet-redirect.spec.ts:56,73,92,101,113`, unit `shell.test.tsx`/`desktop-shell.test.tsx`, new `page-head.test.tsx`. |
| Budget within limits | PASS | t11 gate (the V1 gate): first load **185.1 / 200 kB**, CSS **16.7 / 35**, largest lazy **24.3 / 90**, all JS 345.7 kB/84. Latest full gate t21 (extra Home/mobile work on top): **187.4 / 200 kB**, CSS **17.1 / 35**, all JS 344.9 kB/85, largest lazy 24.3/90 — still inside every gate. |

## 3 · Gate

The latest full gate (t21, build 23:32:18) ran the unchanged `e2e/page-head.spec.ts` (hash
`b866f1a6e440`) and passed **all 7 tests** inside **125/125** serial Playwright
([`t21-playwright.log`](./t21-playwright.log):68–74): h1 ownership, head anatomy/alignment/count,
1024 type measurement, `/pets`+`/profile` non-restyle, preserved 1024 clip, frozen-band geometry,
12 frames. Gate steps: typecheck 0, lint 0 errors/8 pre-existing `docs/design` warnings, format 282
files, Vitest 552/552 (71 files, `--maxWorkers=2` under host load; the canonical parallel run's
unrelated lazy-chunk flake is recorded in t21 §9), build 187.4/200 kB. The V1-specific gates were
also green: t11 109/109 + 546 Vitest at build 20:16:51, t14 111/111 at build 20:50:56, t6 100/100 at
build 19:36:53.

Changed-assertion record: t6 §7 and the t5 output list the unit/e2e changes (heading ownership,
pet-scoped title strings, new `page-head.test.tsx` 22 tests, new `page-head.spec.ts` 7 tests); this
review found no unlisted skip or relaxation (§2.6).

## 4 · Findings

| ID | Severity | File:line | Problem | Required fix |
| --- | --- | --- | --- | --- |
| V1-01 | **low** | `docs/plan/09-section-page-head.md:52` | The metrics list ends with “head top = 24px below the band; gap to the secondary row 8px”, contradicting the revised line 48 (“head to secondary row **24px**”), the approved mockup (head 100→156, secondary 180) and the verified implementation (24 px, t11). The implementation follows the revised target; the stale 8 px line is a doc defect. | Docs owner updates line 52 to the 24 px value (or deletes the duplicate smart-quoted line). No code change. Non-blocking. |
| V1-02 | **low** | `src/routes/pets.$petId/page.tsx:94,99` | The pet-home loading/error shell titles the route's one `h1` “Pet overview”. Before plan 09 the band's transient title on a pet path was “PetLog” (`src/lib/shell.ts:227–228`), so plan 09's “the strings stay exactly as they are” is broken in a **transient** state. The settled route string (“Bella”) is unchanged and asserted; no test depends on the transient. | None required for delivery; if strict string parity is wanted, reuse the pre-change “PetLog” (or the pet summary's name) in the loading/error shell and note the transient in plan 09. Non-blocking. |

## 5 · Carried observations (from t6, still true; not defects)

- **F2 — Records table top** is 282 px post-t10 (262 pre-t10), above the retired “≤ 250” wording.
  The gate was defined on the two design-round table pages (Vaccinations 254, Appointments 236,
  tolerance ≤ 256); Records keeps its own search-card geometry (t11 §2/§4). No action.
- **F3 — Journal's action** right edge is the content/secondary edge (1416 / 1000), not the journal
  feed's middle column (1080 at 1440). Journal has no table, so the plan's “right edge on the table's
  right edge” is undefined for it; the e2e spec documents the content-edge reference
  (`page-head.spec.ts:423–427`). No action.
- **F5 — fixture-relative timestamps** shift a few anti-aliased glyph pixels between still sets; the
  12 re-captured frames are the same viewports and the measured geometry is identical. No action.

## 6 · Limits of this review

- **No browser re-run by the reviewer.** The rendered evidence is the verifier's frozen-build record
  (t6/t11/t14/t21, §1.1); this review is a static, line-by-line judgement plus that measured evidence.
  Re-running the suite is unnecessary for a departed-feature review and would write to shared
  evidence; the delivery gate re-runs it anyway.
- **Shared tree in flight.** Four V1 files carry plan-13 mobile-only edits made after the last gate
  (§1.3). Their desktop V1 declarations are unchanged; the mobile additions are not part of this
  verdict and will be covered by the mobile gate. A fresh full gate after the mobile work is a
  delivery prerequisite, not a V1 defect.
- **No git.** Without git the “pre-change” band references are the archived t24 measurements/stills
  and the t6 pixel proof, not a diff; that is the same basis the verifier used.
- **Reviewer implemented nothing.** No `src/**`, `e2e/**`, config or dependency file was edited by
  this task; writes are the two files in `docs/build/evidence/` named in the header and the rule row.

## 7 · Done?

- [x] Bytes bound: verifier builds by timestamp + frozen-dist manifest sha256; 25 reviewed source
      files by sha256 ([`review-t7-bytes.json`](./review-t7-bytes.json)); post-gate drift identified
      and scoped out (§1.3)
- [x] Head anatomy (visible h1, one meta line, action right/centred on the table edge, head top
      24 px below the band) judged PASS with file:line and measured evidence
- [x] Meta rule (scope + amount; no pet name, no section name, no duplicated count) judged PASS with
      code, e2e and unit evidence
- [x] Secondary row (controls unchanged, re-anchored to the 24 px gutter) judged PASS
- [x] Heading ownership (one h1 and one page-title per route on all 14 states, old strings, band
      none) judged PASS
- [x] False-consequence list checked: `/pets` + `/profile` unchanged, band otherwise untouched,
      Appointments 1024 clip present and documented, no new dependency, no skip/only, budget green
- [x] Gate: latest full gate t21 125/125 incl. page-head 7/7; V1 gates t11/t14/t6 green
- [x] Findings reported with id, severity, file, line, problem and required fix (2 × LOW,
      non-blocking); no blocking item → verdict **PASS**
- [x] Reviewer implemented nothing and ran no git command
