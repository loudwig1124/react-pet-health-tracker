# 01 · Title Band — top navigation that absorbs the page heading

**Status:** mockup, not implemented. **Scope:** the top band only. The sidebar (pets list) and the Home / Bella-content are the shipped PetLog shell rebuilt as static HTML so the band can be judged in context — not a redesign of those regions. No `src/**` file was touched, no git command was run, and the page makes no network request.

**Files**

| File | What it is |
|---|---|
| [`index.html`](./index.html) | Self-contained mockup: tokens copied from `src/styles/tokens.css`, Lucide geometry inlined, the PetLog mark embedded as a base64 PNG, all CSS/JS inline |
| [`home-light-1440.png`](./home-light-1440.png) | Household Home, light, 1440×900 |
| [`home-dark-1440.png`](./home-dark-1440.png) | Household Home, dark, 1440×900 |
| [`pet-light-1440.png`](./pet-light-1440.png) | Bella → Vaccinations, light, 1440×900 |
| [`pet-dark-1440.png`](./pet-dark-1440.png) | Bella → Vaccinations, dark, 1440×900 |
| [`home-light-1024-rail.png`](./home-light-1024-rail.png) | Household Home, 1024×768, user-collapsed 72 px rail |
| [`home-light-1440-hover.png`](./home-light-1440-hover.png) | Household Home, light, hover painted on Appointments |

State URLs (composable): `?screen=pet`, `?theme=dark`, `?sidebar=rail`, `?hover=appointments`.
Rendering: `_build/render.mjs` (Playwright/Chromium, `file://`, deviceScaleFactor 1, reduced motion). Build: `_build/build.py`.

## Intent

One 76 px band carries everything the old stacked heading carried: the collapse control, the page's single `h1`, then the five sections, then the utilities. The current section is **promoted into the `h1` on household routes**, so the navbar itself is the header and the word “Home” is never printed twice in the same band.

## What changed in the shell

- **Height:** header `64 → 76 px`, and it lines up exactly with the sidebar brand row (both border-box, hairline at the same y). The content loses a whole `PageHeading` block, so the page is roughly 60 px shorter.
- **Where the heading lives:** the old content `h1` (`text-title`, 24/600) moved into the band. An `overline` (11/700, 0.14em) sits above it. On household routes the overline is the scope (`HOUSEHOLD · 6 PETS`); on a pet route it is the pet descriptor (`DOG · GOLDEN RETRIEVER MIX`) and the `h1` is `Bella`.
- **Sidebar toggle:** moved from the sidebar brand row into the band's leading edge (34×34 ghost button, 8 px radius). The brand row is now only mark + wordmark, which is what freed the room.
- **Type / weight:** nav labels stay 13/500 in `--secondary-text` with 16 px icons at ≥1280. The active section is 600 in `--ink` with a 2 px accent rule; household promotion means the active label can be the 24/600 `h1` instead of a nav item.
- **Spacing:** the band uses the shared 24 px page gutter; nav links are 36 px tall with 10 px inline padding; icons disappear below 1280 so five labels still fit at 1024.
- **Colour:** no selected/hover fill anywhere in the band. Hover is ink text plus full-opacity icon; selection is weight + accent rule. The only fills are the existing Search field (surface + hairline) and the owner avatar.

## How the current section is identified

**Household Home** — the `h1` reads `Home` and carries the 2 px accent rule under it; the nav prints the other four sections (`Appointments · Vaccinations · Health Records · Journal`). The current section therefore appears once and is the largest thing in the band. On `/journal` etc. the same rule applies: that section becomes the `h1` and leaves the nav.

**Bella → Vaccinations** — the `h1` reads `Bella` with the pet overline, and `Vaccinations` stays in the nav, where it gets 600 weight and the same 2 px rule. The section is printed once; the pet is printed once.

**The active mechanism is the rule, not a fill:** the rule shares the label's width (`left/right: 10px` on nav items, full width of the `h1` on household routes), is `--brand-accent` (6.0:1 light / 8.8:1 dark on paper), and is paired with the 600 weight step. Hover is ink text only, so it cannot be confused with the rule. No focus ring is drawn in the stills; the real `:focus-visible` style remains the 2 px accent ring.

**Trade-off named up front:** because the current household section leaves the nav, the remaining items shift one slot when you change section. That is the cost of printing the section once. If the shift feels worse than the duplication, fall back to keeping the Home link and accept the repeat.

## Controls

| Control | Placement | Treatment |
|---|---|---|
| Sidebar collapse | **Inside the navbar**, leading edge before the title | 34 px ghost button; `aria-pressed` in the mockup, `aria-expanded` + `aria-controls` recommended for the real control |
| Search | trailing group | 36 px bordered field, magnifier + label; label hides under 1200, icon-only at 1024 |
| Theme | trailing group | 34 px ghost icon, moon in light / sun in dark |
| Owner avatar | trailing group | 34 px “D” on `--accent-soft`; the link is the profile route |

## Household vs pet scope

- **Household:** title + overline are the household/section identity; nav lists the sibling sections; no pet row is active in the sidebar.
- **Pet:** title is the pet name, overline is the species/breed, nav keeps all five sections and marks Vaccinations; the sidebar pet row is active (shipped styling, unchanged).

## 1024

- **Rail (shipped 1024×768 shot):** fits with 0 px topbar overflow. The overline stays, the `h1` steps to 20 px, icons in nav disappear, search collapses to its icon, and the title keeps its rule.
- **Expanded sidebar at 1024 (the app's default at that width, 784 px content):** the original band did not fit — the pet-scoped title (long overline) pushed “Health Records” into the search/theme group. The mockup now drops the overline whenever the sidebar is expanded below 1440 (`@media (max-width: 1439px) { .app:not(.is-rail) .band-title .overline { display:none } }`); after that the band fits at 1024 and 1280 in the diagnostics. That is a real cost of the direction: the overline only survives at 1440 with the sidebar expanded, and always in the rail. The `h1` still carries the identity (e.g. `Home`, `Bella`) when the overline is dropped.
- **Content at 1024 expanded:** the 7-column vaccinations table needs its own horizontal scroll (the mockup clips it the way the current `.app-scroll` does); it fits in the 72 px rail state that this task asks for. That is content width, not the band.

## Implementation cost

**Structural, not token-only.**

- `AppTopNav.tsx`: gains the title block, the collapse button and the `page-title` `h1`; loses the “no title” rule.
- `AppShell.tsx`: the header now owns the only heading; the `.app-content` top padding/`PageHeading` usage changes.
- `AppSidebar.tsx`: the expanded brand-row toggle is removed (the rail toggle probably stays for the collapsed state; decide whether the header button controls both).
- Every route page: removes `PageHeading` (title/overline/meta move into the band); the page action slot still has to live somewhere below.
- E2E/spec: `page-title` moves from the content to the band — text still reads `Home` / `Bella` / `Journal`, but `layout.spec.ts` pins the title to `main.left + 24` at 1440 and this band places the `h1` at main.left + 86 (24 px gutter + 34 px toggle + 2 × 14 px gaps + 1 px rule). `e2e/layout.spec.ts` also asserts “the header no longer hosts the toggle”, which this direction deliberately supersedes. Both are owner decisions, not silent changes.
- Tokens: one new header-height value (76 px, or a `--header-height-title-band` alias). Everything about the active paint is CSS on existing tokens.

## Accessibility

- One `h1` per page (the band's); `data-testid="page-title"` rides on it and keeps the existing strings.
- On household routes the active section is the `h1`, so no nav item carries `aria-current`; the heading itself announces the location. On pet routes the active `Vaccinations` link carries `aria-current="page"`. If the team wants a nav-current cue on household routes too, put `aria-current="page"` on the `h1` or render the active item as a non-link label in the nav — don't print it twice.
- The rule + 600 weight are non-colour cues; the rule uses the one accent with 6.0:1 (light) / 8.8:1 (dark) against paper. Token contrast for the label pair is 16.4:1 / 16.0:1 for ink and 5.4:1 / 7.2:1 for muted.
- The `<header>` is inside `<main>` (matching today's `AppShell`), so it is not a `banner` landmark. A skip link is still absent in the app; a nav-as-header shell makes it more valuable, not less.
- Real control should use `aria-expanded` + `aria-controls` for the sidebar rather than `aria-pressed`; the mockup keeps the current `aria-pressed` to match the shipped component.

## Verification

- All six PNGs render from `file://` with **zero external requests** and no page errors (see `_build/render-report.json`).
- Width check: the four 1440 frames are **1440×900**; the rail frame is **1024×768**; the hover frame is **1440×900**. `documentElement.scrollWidth` equals the viewport in every shipped frame; topbar overflow is 0.
- The 1024 and 1280 expanded cases were rendered separately as diagnostics (`_build/diagnostics/01-title-band-*`) and are not deliverable frames.

## Not claimed

No owner reference image was supplied, so “the owner will like the rule direction” is not claimed. The mockups do not implement the real route/promo logic for every section (only Home and the pet Vaccinations scope); `/journal` etc. are described by the same rule, not rendered. The contrast ratios are computed from tokens (REFERENCES §0), not measured from the PNGs.
