# t4 · Independent review — adopted shell (s1) against plan 08

**Verdict: needs_revision.** Blocking findings: `SHELL-01` (high), `SHELL-02` (medium), `HOVER-01`
(medium), `NAV-01` (medium). `BRAND-01` is low / non-blocking but declared.

## 0 · Snapshot and method (no git commands)

The review object is the **s1 tree** as verified by t3 (build 23:06, renders 23:21–23:22, report
23:25). File hashes captured from that snapshot before the repair task started:

| File | sha256 (s1) |
|---|---|
| `src/components/layout/AppTopNav.tsx` | `0399b16bb6bfeab4f5b3992a3dd5ad85c37bca8f91a8599a1aa6a4c12365c5fd` |
| `src/components/layout/AppShell.tsx` | `a6b4c68f63da6d749c3a3a7095651cde7f1aa69d23a9684a1ee5d9f8e380e636` |
| `src/components/layout/AppSidebar.tsx` | `5b31a7d30650c2a68a0cf4f57caa055b8601affa8a53fd3b83011339fa6d5562` |
| `src/styles/tokens.css` | `b0aadddf26852558e4c7ffa12db881b1cc9442b0f8a5d38a2a5354a71d1765a4` |
| `src/index.css` | `5b2d76fb04e6c2705ff0ad8e40e75f94b846e6c15e0e77ad3f60fe6b3d180a3c` |
| `src/lib/shell.ts` | `d977b0cef1d76264c180a6d9514e25f7d9d6a8e5414d89c5f552a383c76b9bcf` |
| `e2e/layout.spec.ts` | `2bdb3fe2d6ca6932515bb87abc7ea5458cb105f2ddddcdd9e346e522a7b0f1e5` |

**t5 is running while this review is written** (AppTopNav/index.css/shell.ts rewritten 23:29:49,
layout.spec 23:30:05, shell.spec 23:30:13, `dist/` rebuilt 23:34). Those are the **repair** bytes;
they are out of scope here and are not judged. Line numbers below are s1 line numbers; re-anchor them
after the repair. No git command was run.

Evidence used: t3's gate log / report / JSON (`verify-t3-*.json`), the 20 frames in
`docs/build/shots/t3-*`, the approved frames (`docs/design/nav/01-title-band/*`), the source reads
above, and an independent WCAG calculation from `tokens.css`.

## 1 · Criterion results

| # | Criterion | Result |
|---|---|---|
| 1 | h1 carries the section + `aria-current`; `page-title` id + strings on every route | **FAIL on pet routes** — household routes pass; pet routes keep the pet name (correct) but the section is only an overline, not a nav link and not `aria-current` (SHELL-01). `page-title` is one node with the old string on all 13 rendered routes. |
| 2 | Four survivors not visually disabled; computed contrasts reported | **PASS** — light **8.15:1**, dark **9.74:1** on paper; 500 weight; no `disabled`/`aria-disabled`/`pointer-events:none`; 13 px ≥1280, 12.5 px at 1024. |
| 3 | Band does not overflow at 1024 with the badge present | **FAIL when both attention badges show** — nav `scrollWidth 395` vs `clientWidth 386` at 1024/248, last label clipped (NAV-01). Single-badge state is exactly 386/386 (zero headroom). |
| 4 | Sidebar keeps test ids, right-aligned tabular status, ring selection at both widths | **PASS** — widths measured 280/280/248/72; ids `sidebar-pet-*`, `sidebar-all-pets`, `sidebar-add-pet`, `sidebar-pets*`, filter kept; status right-aligned with `tabular-nums`; selection = 700 + 2 px accent avatar ring, no fill, width-independent markup. |
| 5 | Header is a real banner; skip link works | **PASS** — `<header>` is a sibling of `<main>`; first Tab = `skip-link`, Enter focuses `#main-content` (`MAIN`, `tabIndex=-1`); unit + e2e evidence agree. |
| 6 | Exactly one focus style | **PASS on the shell surface** — global `:focus-visible` = `ring-ring ring-2 outline-none`; every band/sidebar/skip control uses `focus-visible:ring-2`; rendered ring is `rgb(14,107,95)` light / `rgb(87,199,182)` dark, `outline:none`, `:focus-visible` true. Vendored primitives keep their older `ring-3`/`outline-2`; the shell introduced no second style. |
| 7 | No filled active state returns | **PASS** — `index.css` has no `.app-nav-item[data-active]`/`.app-topnav-item[data-active]` fill branch (asserted by `theme-tokens.test.ts:299-306`); nav/sidebar backgrounds are transparent at rest, hover and selected per t3. |
| 8 | The two `layout.spec` supersessions are the only relaxed assertions and are argued | **PASS with the no-git limitation** — s1 `layout.spec.ts:97` (title x off `main.left+24`) and `:105` (header hosts the only toggle) carry `SUPERSESSION (owner-approved)` comments and are argued in t3 report §5 (S1/S2); grep finds no other `SUPERSESSION` marker and no `test.skip/fixme/only`; the other spec updates are the nav/tab-dependent adaptations the plan's file map allows. Without the base tree the "only" claim rests on current-file inspection + t3's audit. |

## 2 · The divergence the captain asked to judge — SHELL-01

**Decision: the approved mock is right; the implementation over-generalised the plan's household rule.**

- Approved frame `docs/design/nav/01-title-band/pet-light-1440.png` (Bella → Vaccinations) keeps
  **all five sections in the nav**; `Vaccinations` is the current item at 600 weight with the 2 px
  accent rule and `aria-current="page"`. The h1 is `Bella`; the overline is
  `DOG · GOLDEN RETRIEVER MIX` (NOTES §"Household vs pet scope", §"How the current section is
  identified", §"Accessibility").
- The implementation removes the current section from the nav on **every** route
  (`src/lib/shell.ts:244-246`) and prints the section only in the overline
  (`src/lib/shell.ts:224`), while the h1 (pet name) carries `aria-current="page"`
  (`src/components/layout/AppTopNav.tsx:108`).
- Plan 08 §1's "the current section leaves the nav" is the **promotion** case (household routes),
  and its own rationale — mitigation 1, "the nav cannot carry it for a section that is not in the
  list" — is false on scoped pet routes, where the section *is* in the list. The plan also relies on
  the mock for the <1440 overline drop (risk #1), so the mock is normative for the pet-route frame.

**Accessibility consequence of the two options**

- *Implementation (section only as overline):* the section is a `<p>`, not a link, so it is absent
  from the `Sections` navigation landmark and carries **no current marker**. At 1024–1439 with the
  sidebar expanded the overline is `display:none` (`src/index.css:128-132`), so the current section
  is **absent from the header and the accessibility tree entirely**; `header.innerText` on
  `/pets/bella/vaccinations` at 1024/1280 is `Bella Home Appointments Health Records Journal D`
  (`verify-t3-observations.json`). A screen reader hears the h1 "Bella, current page" and no
  `Vaccinations` current item; the section link cannot be reached from the nav.
- *Mock (section stays in the nav):* the current section is a real link with weight + rule +
  `aria-current="page"` at **every** width, independent of the overline's responsive hiding; the
  current location is announced in the nav, and the pet descriptor survives in the overline. This is
  strictly better and is the approved frame.

## 3 · Findings

### SHELL-01 · HIGH · blocking
- **File:** `src/lib/shell.ts:244-246` (s1). **Also:** `src/components/layout/AppTopNav.tsx:108`,
  `src/index.css:128-132`.
- **Problem:** `navSections` filters the active section on all routes; on scoped pet routes
  (`/pets/:id/<section>`) the section leaves the nav and becomes the overline, and the pet-name h1
  carries `aria-current="page"`. This contradicts the approved `pet-light-1440.png`/NOTES (which
  keep the section in the nav, marked) and, because the overline is hidden below 1440 with the
  expanded sidebar, erases the current section from the header at 1024/1280 (verified:
  `verify-t3-observations.json`).
- **RequiredFix:** on pet routes keep the section in `navSections`; render the active item with the
  600 weight, the 2 px accent rule and `aria-current="page"`; keep the h1 = pet name and the
  `page-title` string; update the e2e assertions that encode the removal and list that change in the
  report. Re-measure 1024 with 5 links + badges so the fix does not reintroduce NAV-01; if five links
  cannot fit at 1024 expanded, escalate that conflict rather than dropping the current section.

### SHELL-02 · MEDIUM · blocking
- **File:** `src/lib/shell.ts:222-233` (s1); rendered at `AppTopNav.tsx:100-105`.
- **Problem:** on pet section routes the overline is the section label (`Vaccinations`), but the
  approved pet frame shows the pet descriptor (`DOG · GOLDEN RETRIEVER MIX`) above `Bella`; the
  section belongs in the nav. At 1440 the implementation shows `VACCINATIONS` where the approved
  frame shows the descriptor, so the pet identity line is lost on every pet section route.
- **RequiredFix:** with SHELL-01, restore `petDescriptor(pet)` as the overline on pet routes and keep
  the `page-section` id; update the pet-scope e2e expectations. If the team deliberately keeps the
  section label in the overline instead, record it as a second supersession of the approved frame —
  not a silent change.

### HOVER-01 · MEDIUM · blocking
- **File:** `src/index.css:95-104` (s1).
- **Problem:** `.app-topnav-item:hover::after` paints the same 2 px accent rule used for the current
  identity. The approved mock's hover is **ink text + full-opacity icon only** and the NOTES say the
  rule is the active mechanism and must not be confusable ("Hover is ink text only, so it cannot be
  confused with the rule"); the hover frame `home-light-1440-hover.png` and the mock CSS
  (`index.html:1393-1399`) contain no hover rule. As shipped, a hovered survivor shows the current
  marker (next to the current h1, and — after SHELL-01 — next to the current nav item).
- **RequiredFix:** delete the hover `::after` rule; hover = ink + icon opacity; reserve the 2 px rule
  for the current h1 / current nav item.

### NAV-01 · MEDIUM · blocking
- **File:** `src/components/layout/AppTopNav.tsx:139` (s1 `px-1.5` item padding); container
  `AppTopNav.tsx:117-124`.
- **Problem:** at 1024 expanded (248 sidebar) the nav fits exactly with the single Vaccinations badge
  (386/386) and overflows by 9 px when both attention badges show: `scrollWidth 395` vs
  `clientWidth 386`, `topnav-journal` right edge 838.6 vs nav right 830, clipped at rest
  (`scrollLeft 0`); visible in `docs/build/shots/t3-nav-1024-both-badges-light.png`. The appointments
  badge is a shipped feature and plan risk #1 asks for a measured 1024 fit with the badge present.
- **RequiredFix:** reclaim ≥9 px at 1024 (e.g. `px-1` below 1280 saves 16 px across four items, or a
  ~110 px title pin), add an e2e assertion `nav.scrollWidth <= nav.clientWidth` at 1024 with both
  badges, and re-capture the 1024 both-badges frame.

### BRAND-01 · LOW · non-blocking
- **File:** `src/components/layout/AppTopNav.tsx:88-97` (s1 `band-brand`) +
  `AppSidebar.tsx:147-158`.
- **Problem:** the PetLog mark renders twice at 1440/1280 (band + sidebar brand). The approved frames
  show one mark (sidebar) and plan §2 P1's band zones do not include a second brand; `layout.spec`
  pins the band mark as the gutter holder.
- **RequiredFix:** remove the band mark and keep the sidebar brand as the Home affordance, or declare
  the extra brand as a deliberate supersession. (t5 already lists this as O2.)

## 4 · Computed contrasts (WCAG 2.x, from token values)

| Pair | Light | Dark |
|---|---|---|
| `--nav-link` on `--paper` (the four survivors) | **8.15:1** | **9.74:1** |
| `--secondary-text` on `--paper` (old muted, for comparison) | 5.36:1 | 7.20:1 |
| `--ink` on `--paper` (title) | 16.41:1 | 15.97:1 |
| `--brand-accent` on `--paper` (rule/ring) | 6.03:1 | 8.78:1 |

The survivor step passes AA+ (≥7:1), is lifted off muted, stays below ink, and is rendered at 500
weight with no disabled state — criterion 2 holds. The nav badge does not reduce text contrast; its
cost is the 1024 clip in NAV-01.

## 5 · Minor fidelity notes (not counted as findings)

- Search label shows only at ≥1440 (`AppTopNav.tsx:169`); the mock's stated behaviour hides it under
  1200. Cosmetic, not in the plan's contract.
- Nav labels are 12.5 px at 1024 (`AppTopNav.tsx:139`) where the mock says 13/500; the 0.5 px step is
  a deliberate 1024 fit choice and is within tolerance.
- The plan deliberately supersedes the mock's leading-edge toggle with the right-cluster toggle
  (plan §2 P1); the implementation follows the plan. The extra band brand is BRAND-01.

## 6 · What would make it pass

1. SHELL-01/SHELL-02: pet routes keep the section in the nav (600 + rule + `aria-current`), the h1
   stays the pet name, the overline returns to the pet descriptor; update the e2e assertions and the
   supersession list.
2. HOVER-01: remove the hover rule.
3. NAV-01: 1024 fit with both badges (assert `scrollWidth <= clientWidth`), fresh screenshot.
4. BRAND-01 (recommended): one mark.
5. Re-run the full gate on the repaired tree and re-review the changed bytes (this verdict applies to
   the s1 snapshot, not to t5's in-flight repairs).
