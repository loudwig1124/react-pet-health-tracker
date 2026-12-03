# 08 · Implementation plan — adopted shell (owner, 2026-12-02)

**Status:** for owner approval. **No code exists for this plan yet.** Owner decisions locked:
**nav 01 Title Band + sidebar D1 Quiet column + Home H1 KPI Trends.** Base: `dc73aff` + `5fcf38e`.

Evidence this plan stands on: [REVIEW](../design/REVIEW.md) §6 (per-direction cost), the active-state
measurements (`docs/design/nav/_build/measure-active.json`), and the reference sheet
([REFERENCES](../design/REFERENCES.md)) for the a11y contract.

## 1 · What "adopted" means, precisely

| Element | Decision | The two costs the owner accepted |
| --- | --- | --- |
| Nav | **01 Title Band**: the band carries the page `h1`; the current section leaves the nav | four surviving links are 1.85× smaller and 5.4:1 vs the title's 16.4:1; the row shifts up to **80.5 px** when the current section changes (measured) |
| Sidebar | **D1 Quiet column**: 280 px, 24 px gutter, 52 px single-line rows, weight + avatar ring, no fill | status moves from a second line to the right edge |
| Home | **H1 KPI Trends**: four counters → one flat strip; 6-month due forecast; 10-week logging rhythm | one new pure derivation + a wider journal read |

Four build-time mitigations, agreed with the owner:

1. **`aria-current="page"` moves to the band's `h1`** — the nav cannot carry it for a section that is not in the list.
2. **Survivor links lift one step** off `muted-foreground` (5.4:1) toward ink, so the four never read as disabled.
3. **The title block gets a pinned min-width** (measured 149.6 / 151.8 / 149.6 across states) so the nav row does not start at a different x per screen.
4. **`page-title` stays on the single `h1`** with its per-route strings ("Home", "Bella", "Journal", "Appointments", …) — 36 references across 12 specs depend on it.

**Clarified after the first review (2026-12-02): the "section leaves the nav" rule is household-only.**
On a pet-scoped route the approved mock keeps **all five sections in the nav**, with the current one at 600
weight + the 2px accent rule + `aria-current="page"`, while the `h1` is the pet name and the overline is the
**pet descriptor** (species · breed), not the section. The review found the first build removed the section
on every route, which left the section printed nowhere below 1440 and put `aria-current` on the pet name
instead of a nav item. That is a defect, not a variant: the household promotion is the case the rule was
written for. Hover stays **ink only** — the accent rule must never double as a hover affordance.

**Revised from the design round:** the sidebar stays **expanded at 1024** (the owner's earlier fix — no auto-collapse). D1's 280 px is therefore stepped: **280 px ≥1280, 248 px at 1024–1279**, so the content keeps ≥776 px and the 7-column table does not clip. `FORCED_RAIL_BELOW` and `resize.spec` are untouched.

## 1b · Pivot after the first build (owner, 2026-12-03)

The owner reviewed nav 01 in the app and chose to **switch the band to nav 02 (Weight & Air)**, with three
refinements:

1. **No icons in the nav** — text-only links, which he finds cleaner.
2. **No visible page title in the band.** The hierarchy is the links themselves: rest 13/500 muted, current
   16/700 ink plus a 6px accent dot and extra inline air; hover is ink only. The `h1` stays in the DOM as
   **sr-only** and keeps `data-testid="page-title"` with its per-route strings, so the 36 existing
   assertions still resolve.
3. **Sidebar toggle unboxed and lightly separated**: back to a bare icon (no bordered container), with a
   **short vertical rule** beside it rather than a full-height divider — the original 01 treatment, not the
   compartment built in t15.

Recorded consequences: the active item's growth pushes its neighbours (measured up to 27px in the design
round) — accepted as the cost of the levelled, title-less row; the household scope is an overline and a pet
route's scope is a chip/descriptor, since no title states it; and `plan 03/04`, `ACCEPTANCE v2`, `e2e/README`
must be re-read after the change rather than describing the previous arrangement.

## 1c · Home is hierarchical (owner, 2026-12-03)

Bug found in use: from Home, selecting a pet, then opening Appointments, then pressing **Home** landed on
the household dashboard instead of the pet's home — it felt like being thrown out of the pet.

The rule now:

| You are at | Home takes you to |
| --- | --- |
| `/` | `/` (no-op) |
| `/pets/:id/<section>` | `/pets/:id` — the pet's own home |
| `/pets/:id` | `/` — one more press leaves the pet |

So Home is "up one level", never a jump to the top. **The wordmark/logo stays an absolute escape hatch**
and always goes to `/`. The sidebar pet row remains the current marker inside a pet; Home never claims
`aria-current` while a pet is open.

Indicator: the label stays `Home`, and whenever the path is inside a pet the item carries a small
**up-caret** plus an accessible name and tooltip that state the destination ("Back to Bella", "Back to
household"). Nothing is said when Home would be a no-op.

## 1d · First slot is scope-relative; the breadcrumb leaves the pet (owner, 2026-12-03)

Following the option-C illustration, the owner chose **C + breadcrumb**. This supersedes §1c's hierarchical
Home:

| Route | First slot | Current in nav | Overline |
| --- | --- | --- | --- |
| `/` | **Home** → `/` | Home | `Household · 6 pets` |
| `/pets/:id` | **Overview** → `/pets/:id` | Overview | `Household › Bella` (Household links to `/`) |
| `/pets/:id/<section>` | **Overview** → `/pets/:id` | the section | `Household › Bella` |

Consequences, recorded deliberately:

- **The up-caret is removed.** The first slot no longer changes meaning, so it needs no "you will go up"
  warning; `aria-current` on Overview is truthful because clicking it keeps you on the pet home.
- **Leaving the pet is the breadcrumb's job**, not a second press of Home. The logo remains the absolute
  escape hatch from anywhere.
- The pet descriptor (`Dog · Golden Retriever mix`) leaves the overline. **Correction (verify round 3):** the
  About card did *not* render species or breed, so removing the overline deleted the information entirely.
  The repair adds Species and Breed rows to the pet About card — the descriptor lives in the page content,
  not the band.
- Width: Overview is ~20px wider than Home at rest and ~27px when current; measured slack at 1024 was
  39.6px before, so the row fits — but the breadcrumb must be measured at 1024 too, and if it cannot
  survive there it degrades to a plain `Household` link rather than disappearing.

## 2 · Phases and gates

| Phase | What | Gate |
| --- | --- | --- |
| **P0 · measure** | Baseline `pnpm build` size, the 6 contrast pairs, and the current `layout.spec` assertions that will move | numbers recorded before any edit |
| **P1 · band** | Three-zone band in `AppTopNav`: scope-free h1 (section), overline, five-link nav, right cluster with the **only** sidebar toggle; `AppShell` stops rendering `PageHeading`; header moves outside `<main>` so it is a real `banner`; skip link added | `typecheck` · `lint` · `format` · `vitest` · build+size · `shell/layout/resize` e2e |
| **P2 · sidebar** | D1 metrics (280/248, 24 px gutter, 52 px rows, 700-only selection, avatar ring, tabular status), brand row returns (mark + wordmark, **no** toggle), `sidebar-pet-*`/`all-pets`/`add-pet` ids kept | same + `dashboard` e2e (sidebar badges) |
| **P3 · home** | `lib/derivations/home-signals.ts` (month buckets, week buckets) + wider journal read + flat strip + two SVG charts + tests | same + `dashboard`/`perf` e2e |
| **P4 · verify** | Full Playwright, both themes, focus states rendered (never captured before), scope driven by hand, 1440/1280/1024/900 screenshots | gate table + screenshots + before/after pair |
| **P5 · review** | Independent review of P1–P3 against this plan | verdict pass / needs_revision |

**Docs (plan 00–06, ACCEPTANCE v2, e2e/README) are a separate, later pass** — approved in principle, not in
this plan.

## 3 · File map

- `src/components/layout/AppTopNav.tsx` — rebuilt as the three-zone band; owns the `h1` + `page-title`, the only sidebar toggle, and `aria-current`.
- `src/components/layout/AppShell.tsx` — header outside `<main>`; `PageHeading` removed from the content; skip link; content top spacing.
- `src/components/layout/AppSidebar.tsx` — D1 metrics, brand row, toggle removed, ring/weight selection.
- `src/components/app/PageHeading.tsx` — **deleted** (its `petId`/`meta` slots move into the band or the content toolbar).
- `src/styles/tokens.css` — `--header-height` (76 px band), `--sidebar-width` step, one survivor-link colour step; no new palette hues.
- `src/index.css` — delete the `.app-nav-item[data-active]` fill branch; one focus style (the app's `ring-2`).
- `src/lib/derivations/home-signals.ts` (new) + `src/lib/hooks/useDashboardData.ts` (wider journal read).
- `src/routes/home/**` (or `src/routes/dashboard/**`) — flat strip, forecast, rhythm.
- `e2e/layout.spec.ts` — **two supersessions**: title x moves off `main.left + 24`, and "the header hosts no toggle" reverses. Both stated in the PR body; no other assertion silently relaxed.
- `e2e/shell.spec.ts`, `resize.spec.ts`, `dashboard.spec.ts` — nav/tab-dependent updates.

## 4 · Risks

| # | Risk | Mitigation |
| --- | --- | --- |
| 1 | **Nav overflow at 1024** (the last build measured 21 px) | measure in P1 at 1024 expanded with the badge present; the band drops the overline below 1440 as the mock does |
| 2 | **`page-title` contract** (36 refs / 12 specs) | the h1 keeps the id and every string; a grep gate in P4 |
| 3 | **Second-class survivors** | contrast + weight measured against the title, not eyeballed; the colour step is a token |
| 4 | **`banner` landmark** | header moves out of `<main>`; APG requires it not be nested |
| 5 | **Focus states were never rendered** | P4 captures selected+focused in both themes; one focus style only |
| 6 | **Budget** | band + sidebar + charts: expect +3–5 kB first load (185 → ≤190); the size gate decides |
| 7 | **Two addressing schemes** | none reintroduced: `?pet=` stays gone, redirects stay |

## 5 · Definition of done

Mis-clicked nothing; every acceptance above green; `layout.spec` supersessions documented; screenshots at
1440/1280/1024/900 in light and dark plus one selected+focused frame; **the owner reviews the diff and
authorises the commit** — nothing is committed before that.
