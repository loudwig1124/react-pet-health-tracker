# t9 · Re-review of the repaired shell (round 2) — PASS

**Verdict: pass.** All five findings from t4 are closed on the bytes bound by t8. The review covers the
post-t5/t6/t7 tree; the reviewer implemented nothing and ran no git command.

## 0 · Snapshot (what was judged)

Tree: `pet-health-react/` after t5/t6/t7 and the t8 gate. The t8 build is `dist/index.html` written
**2026-12-02 23:56:18**; `find src e2e -newermt '2026-12-02 23:56:30'` returns **nothing**, so the
current source is the tree t8 verified (t8 report 00:13:30). Key hashes at review time:

| File | sha256 |
|---|---|
| `src/components/layout/AppTopNav.tsx` | `14c74ae42b7a7f2c6bccdda51f33c5b85ae6bf414b4db8865f6cea48176f35ce` |
| `src/components/layout/AppShell.tsx` | `a6b4c68f63da6d749c3a3a7095651cde7f1aa69d23a9684a1ee5d9f8e380e636` (unchanged since t3) |
| `src/components/layout/AppSidebar.tsx` | `5b31a7d30650c2a68a0cf4f57caa055b8601affa8a53fd3b83011339fa6d5562` (unchanged since t3) |
| `src/index.css` | `55046d8117030d8ad614c96dc398d76e24bc5696ac69b300cd1a8c79c7d53cdb` |
| `src/lib/shell.ts` | `a910607816a2414d9c98d32577b30ef0c219e6c0673588cabe4f0a9d0057bfb1` |
| `src/styles/tokens.css` | `b0aadddf26852558e4c7ffa12db881b1cc9442b0f8a5d38a2a5354a71d1765a4` (contrast pairs unchanged) |
| `e2e/layout.spec.ts` | `960cad37b9d4665eafef12f16ecb01c11e776db2f8e124e68f2075598e41571a` |
| `e2e/shell.spec.ts` | `c967fa25020b0be4054e439a8b832fc6540b2aa7b1f57c589e7f36270dacceea` |

Evidence: `verify-t8-report.md`, `verify-t8-{shell,nav-1024,hover,focus,titles,visual}.json`,
`t8-playwright.log` (84/84), `t8-visual-final.log` (5/5), `t8-format-repair.diff`, and the t8 frames
under `docs/build/shots/t8-*`. The t8 gate: typecheck PASS, lint 0 errors, format PASS after the
labelled repair, vitest 65 files/511 tests, build PASS first load **185.2 kB/200**, Playwright 84/84,
harness 5/5, no console/page errors.

## 1 · The five t4 findings — all CLOSED

### SHELL-01 · CLOSED — pet routes keep all five sections; household promotes
- `src/lib/shell.ts:252-257`: `navSections` filters the active section **only** on household paths;
  `onPetPath` keeps all five.
- `src/components/layout/AppTopNav.tsx:74-78`: one current-section marker per route — `navCurrent`
  on a pet path, `h1Current` on a household path; never both. `:105-111` gives `aria-current` to the
  h1 only when it is the section; `:137-138` puts `aria-current="page"` + `data-active` on the
  current nav link.
- Measured (`verify-t8-shell.json`, `verify-t8-titles.json`): `/pets/demo-pet-bella/vaccinations` at
  1440 → nav Home / Appointments / **Vaccinations** (badge 5) / Health Records / Journal; current
  `topnav-vaccinations` weight 600, ink `rgb(27,26,24)`, `::after` 2 px `rgb(14,107,95)`,
  `aria-current="page"`; h1 “Bella” with no `aria-current` and no rule; section markers **1**.
  Household `/appointments` → nav **4** (section absent), no nav marker; h1 “Appointments”
  `aria-current="page"` + 2 px rule; section markers 1. `/` → Home in the h1, nav 4.
  `/pets/demo-pet-bella` overview → nav 5, Home marked, h1 not current.
- **Per-set `aria-current` (captain's clarification, 2026-12-03):** on a pet route the Sections set has
  exactly one current item (`topnav-<section>`) and the Pets set has exactly one
  (`sidebar-pet-<id>`, `src/components/layout/AppSidebar.tsx:321-323`); they are two different
  navigations, so 2 `aria-current="page"` nodes are deliberate and correct. Household routes have
  one marker (`page-title`) because the section is promoted out of the nav; the pets set has none
  (no selected pet). No sidebar marker was dropped and none should be.
- Frames: `t8-pet-vaccinations-1440-light.png`, `t8-household-appointments-1440-light.png`,
  `t8-pet-vaccinations-1024-{light,dark}.png`.

### SHELL-02 · CLOSED — the pet overline is the descriptor
- `src/lib/shell.ts:230-234`: `overline = petDescriptor(pet)` on every pet path — never the section.
- `verify-t8-titles.json`: every pet route overline “Dog · Golden Retriever mix” (rendered uppercase);
  `verify-t8-shell.json` headerText starts “DOG · GOLDEN RETRIEVER MIX Bella Home … Vaccinations …” —
  descriptor once, section once (in the nav). At 1024 the approved <1440 expanded rule hides the
  descriptor (`src/index.css:135-139`) while the section stays visible in the nav — nothing missing.
- The unit test locks it (`src/lib/__tests__/shell.test.ts:200-203`: descriptor + five nav sections).

### HOVER-01 · CLOSED — hover is ink only
- `src/index.css:88-110`: the 2 px accent rule belongs to `.app-topnav-item[data-active='true']::after`
  only; the icon accent is also `[data-active]` only. Hover is `hover:text-foreground` + icon motion
  (`AppTopNav.tsx:140-148`), no `::after`.
- `verify-t8-hover.json`: hovered Journal → weight 500, `::after content: none`; current Vaccinations
  keeps `::after` 2 px `rgb(14,107,95)`; household hovered link `::after none`, h1 keeps its rule.
  Frames `t8-hover-1440-{light,dark}.png`.

### NAV-01 · CLOSED — five links fit at 1024 with both badges
- `e2e/layout.spec.ts:157-226` is a permanent regression test: 5 nav links, current marked, both
  badges present (`data-count` 2 and 1), `navScrollWidth <= navClientWidth`, no clipped item, 0
  document/header/content overflow.
- `verify-t8-nav-1024.json` (light and dark, 1024×768, 248 px sidebar): nav **clientWidth 440 /
  scrollWidth 440**; item right edges 433.2 / 549.2 / 659.5 / 761.1 / **815.8** against nav right
  **830** (14.2 px slack); `clipped: []`; badges `nav-badge-appointments=1`,
  `nav-badge-vaccinations=5`. Frames `t8-nav-1024-five-links-both-badges-{light,dark}.png`.

### BRAND-01 · CLOSED — one PetLog mark
- The band no longer draws a mark (`AppTopNav.tsx:92-98`); `band-brand` is 0 and `petlog-mark` is 1 in
  `verify-t8-titles.json` on all 13 routes and in `verify-t8-visual.json` (1440/1024; rail keeps the
  mark and drops the wordmark). Permanent assertions: `e2e/layout.spec.ts:100-104` (1440/1280/1024),
  `e2e/shell.spec.ts:61-63` (1440), `:274` (900 rail). Frame `t8-shell-1440-single-mark` replaced by
  `t8-home-1440-*`.

## 2 · Re-checks that must still hold

| Check | Result | Evidence |
|---|---|---|
| `page-title` one node with old strings on every route | **PASS** | `verify-t8-titles.json` 13 routes: Home / All pets / pet name / Appointments / Vaccinations / Health Records / Journal / Profile / Page not found; one h1/node per route (band owns it; `PageHeading` deleted; t8 harness test #5 passed) |
| Survivors not visually disabled, computed contrasts | **PASS** | tokens unchanged: `--nav-link` on paper **8.15:1** light / **9.74:1** dark (muted 5.36/7.20, ink 16.41/15.97); survivors 500 weight in `rgb(79,75,71)` / `rgb(195,190,183)`, no disabled attrs; current item 600 ink |
| Two `layout.spec` supersessions remain the only marked relaxations | **PASS** | `grep SUPERSESSION` → only `e2e/layout.spec.ts:94` (re-documented t5/O2 one-mark: title back in the gutter, `band-brand` 0, one mark) and `:106` (owner-approved header-toggle reversal); t8 report §3 lists every changed assertion and no other relaxation; no `test.skip`/`fixme`/`.only` anywhere |
| No filled active state | **PASS** | `src/index.css:95-110` paints the rule/icon only, no background; `theme-tokens.test.ts:303-310` forbids a background on `[data-active='true']`; sidebar unchanged (no fill; selected = 700 + avatar ring); `verify-t8-focus.json` selected sidebar backgroundColor `rgba(0,0,0,0)` |
| One focus style | **PASS** | `src/index.css:46-48` global `:focus-visible` = `ring-ring ring-2 outline-none`; all band/sidebar controls use `focus-visible:ring-2`; `verify-t8-focus.json` shows the 2 px accent ring (`rgb(14,107,95)` light / `rgb(87,199,182)` dark), `outline:none`, `:focus-visible` true on the current section and the selected sidebar row |
| Real banner + working skip link | **PASS** | `AppShell.tsx` is byte-identical to the t3-verified shell (hash above): header is a sibling of `<main>`, skip link first, `#main-content` with `tabIndex={-1}`; `src/app/__tests__/shell.test.tsx:86-110` asserts header outside main and the skip target; t3 browser evidence (first Tab → skip link, Enter → main) still applies; full t8 suite includes the shell tests |
| No skips / `.only` | **PASS** | `grep -rn "test\.skip\|test\.fixme\|\.only(" e2e src` → 0 (only the e2e README policy line) |

## 3 · Delivery-record notes (who touched what)

- **Verifier's labelled repair (t8):** `src/lib/__tests__/shell.test.ts` failed `format:check` on the
  t7-delivered bytes (t7's "format PASS" was stale). The verifier ran `oxfmt` on that one file; the diff
  (`t8-format-repair.diff`) is whitespace-only — a five-line `toEqual([...])` array collapsed to one
  line, no test semantics changed. The gate was re-run after it (vitest/build/Playwright). Recorded
  here so the delivery record is honest: **the verifier touched one test file; the shell
  implementers did not touch it; the reviewer touched no source file and ran no git command.**
- The reviewer wrote only this report and the t9 evidence summary under `docs/build/evidence/`.

## 4 · Non-blocking observations (not acceptance failures)

1. **Stale doc comments (t8 O1, still open, doc-only):** `AppTopNav.tsx:54-68` still says “the current
   one left the nav”, “accent rule on hover only”, “`aria-current` lives on the `h1`: a nav item can
   never be `page`”; `index.css:68-72` says “no nav item is ever 'active'”; `index.css:112-116` says
   “Pet routes keep the section in the overline instead”; `shell.ts:134-141` says the section is
   printed “above the pet's name” and “no nav item is ever the current page”. All four contradict the
   repaired household-only rule. Comments only — recommend a one-line doc pass on the code owner's
   next touch; no behavioural effect.
2. **Per-set cardinality in the default suite:** the permanent specs assert the expected current item
   (`e2e/shell.spec.ts:118-133`, `:150-168`; `src/app/__tests__/shell.test.tsx:173-190`) but do not
   assert “exactly one `[aria-current=page]` inside `#topnav` / inside `#pets-sidebar`”; the exact
   per-set counts are asserted by the t8 harness (`verify-t8-shell.json`, `verify-t8-titles.json`) and
   the harness is kept for reproduction. Recommend adding one count assertion per set to the permanent
   suite as a small guard (captain's per-set rule), non-blocking.
3. **Demo-date rollover (t8 O2):** the post-midnight renders show 2/3/4/5/1/0/7 because the demo seed
   is relative to “today”; the fixed-date design mock reads 2/3/7/2/1/0/7. The 7-bar contract
   (overdue + six forward months) holds; not a defect.

## 5 · Confirmation

The reviewer implemented nothing, edited no source/e2e file, and ran no git command. The only file
written is this report. The review judged the bytes the t8 gate bound (no source newer than the t8
build); the four t4 findings are closed and the two `layout.spec` supersessions remain the only marked
relaxations.
