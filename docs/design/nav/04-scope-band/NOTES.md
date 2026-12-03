# 04 · Scope Band (N1 v2) — a scope title and five levelled links

**Status:** mockup, not implemented. **Scope:** the top band only. The sidebar and the Home / Bella content are the shipped PetLog shell rebuilt as static HTML so the band can be judged in context. No `src/**` file was touched, no git command was run, and nothing loads from the network.

**Files**

| File | What it is |
|---|---|
| [`index.html`](./index.html) | Self-contained mockup: tokens copied from `src/styles/tokens.css`, Lucide geometry inlined, the PetLog mark embedded as a base64 PNG, all CSS/JS inline |
| [`home-light-1440.png`](./home-light-1440.png) | Household `/`, light, 1440×900 — date + Quick log |
| [`home-dark-1440.png`](./home-dark-1440.png) | Household `/`, dark, 1440×900 |
| [`pet-light-1440.png`](./pet-light-1440.png) | Bella → Vaccinations, light, 1440×900 — Add vaccination |
| [`pet-dark-1440.png`](./pet-dark-1440.png) | Bella → Vaccinations, dark, 1440×900 |
| [`home-light-1440-hover.png`](./home-light-1440-hover.png) | Hover painted on Appointments (Home is current) |
| [`home-light-1024-rail.png`](./home-light-1024-rail.png) | 1024×768, **sidebar collapsed** (72 px rail) — the required 1024 render |
| [`home-light-1024-expanded.png`](./home-light-1024-expanded.png) | 1024×768, **sidebar expanded** (240 px) — the second mode the acceptance asks for |
| [`compare.png`](./compare.png) | 01 / 02 / 04 at one identical crop (1440×430) |

State URLs: `?screen=pet`, `?theme=dark`, `?sidebar=rail`, `?hover=appointments`. Build: `_build/build.py`. Render: `_build/render.mjs`. Measurements: `_build/measure-04.mjs` → `_build/measure-04.json`. Compare sheet: `_build/compare.py`.

## Intent

A 72 px band with three clear zones: the PetLog mark and a **scope** `h1` (`Household`, or the pet name) on the left, all five section links **levelled and centred** in the middle, and search / theme / avatar / the only sidebar toggle on the right. The current section never leaves the nav and never becomes the title — it is marked inside the row by 600 weight plus a 2 px accent underline, so the navbar is both the header and a stable five-item directory.

## What changed versus nav 01

| | 01 · Title Band | 04 · Scope Band |
|---|---|---|
| `h1` | the current section (`Home`) | the scope (`Household`; `Bella` scoped) |
| Nav items on `/` | **4** — the current section is promoted out | **5** — always all five, fixed order |
| Link positions | shift one slot between routes | identical on every route |
| Active cue | 2 px underline under the `h1` (household) or the nav item (pet) | 2 px underline under the nav item, always |
| `aria-current` | absent from the household nav | always on the current link (exactly one) |
| Toggle | band leading edge | band trailing edge; sidebar has none |
| Brand | sidebar brand row (mark + wordmark + toggle) | mark in the band; sidebar brand row removed |
| Band | 76 px | 72 px |
| Search/theme/avatar | search field + 2 icons | search + theme + avatar + toggle |
| Page title on `/` | `Home` | `Household` (see the e2e cost below) |

The owner's diagnosis is fixed structurally: the four non-current links are no longer children of a 24 px title's shadow — they sit in a single five-item row at one weight, and the title above them is a *scope* that never names a section.

## The three zones

**Left (scope).** The PetLog mark (30 px, a link home) + `h1` 24/600 with a 10.5–11 px overline:
- `/` → overline `6 pets · 2 overdue`, `h1` `Household`.
- `/pets/bella/vaccinations` → overline `Dog · 5 y`, `h1` `Bella`.
The `h1` never repeats a nav label; the measured check is `h1RepeatsNavLabel: false` in `measure-04.json`. The wordmark is deliberately not in this zone; the mark carries the brand (see trade-offs).

**Centre (five links, levelled).** One row, identical at rest:

| Property | All five links at rest |
|---|---|
| font-size / line-height | 13 px / 18 px |
| font-weight | 500 |
| colour | `--secondary-text` (`#6b6660` light / `#a9a39b` dark) |
| icon | 16 px Lucide icon at 70 % opacity (the shipped set) |
| height / padding | 36 px / 10 px inline (8 px at 1024) |
| gap | 8 px (2 px at 1024) |
| hover | ink text + 100 % icon, **no background** |
| current | ink, 600, 2 px accent underline under `left:10 / right:10` (8 at 1024) |

The row is vertically centred in the 71 px band content box and the grid centres it geometrically: at 1440 the equal `1fr` side columns are 269 px each, so the auto-width nav column sits at the band's centre. The left zone fills its column; the right utilities are end-aligned inside theirs (see the measured table).

**Right (utilities, toggle only here).** 36 px bordered Search (`Search` label hides under 1280), 34 px theme ghost, 34 px owner avatar, 34 px `PanelLeft` toggle. The toggle is `js-sidebar-toggle`; at the 72 px rail its accessible name flips to **Expand sidebar** (the mockup also flips `aria-pressed`; the real control should use `aria-expanded` + `aria-controls`).

## Selection: underline, not dot — why

I chose the **2 px accent underline**:
1. A dot already means *pet status* in PetLog — `.dot--overdue`, `.dot--duesoon`, `.dot--uptodate` and `statusDotClass()` in the sidebar. A nav dot would read as status, not location.
2. The underline is the line variant the shipped `tabs.tsx` uses (`data-active:bg-transparent` + `after:bg-foreground`) and the same language as nav 01's active rule; it keeps the five items equal because it adds no glyph and no width.
3. It uses the one state colour with real non-text contrast: `--brand-accent` is **6.0:1** against light paper and **8.8:1** against dark paper — above the 3:1 non-text requirement.
4. Hover is ink only, so the resting row is calm and the underline is unambiguously “current”, not “hovered”.

`aria-current="page"` is on the current link on **both** routes: Home on `/`, Vaccinations on `pets/bella/vaccinations`. The mockup's `nav-mode=inline` never hides a link; measured `navItemCount: 5` and `currentCount: 1` on every state.

## Nothing degrades — the computed comparison

Today's `AppTopNav` items (`src/components/layout/AppTopNav.tsx` and the `text-small` token):

| | Today's nav at rest | Today's active | **04 at rest** | **04 active** | **04 hover** |
|---|---|---|---|---|---|
| font-size | 13 px | 13 px | **13 px** (12.5 px at 1024) | 13 px | 13 px |
| weight | **400** | **500** (`font-medium`) | **500** | **600** | **500** |
| colour | `--muted-foreground` #6b6660 / #a9a39b | `--accent-foreground` = ink | same muted token | ink #1b1a18 / #f4f1ec | ink |
| contrast on paper | **5.4:1** / **7.2:1** | **16.4:1** / **16.0:1** | 5.4:1 / 7.2:1 | 16.4:1 / 16.0:1 | 16.4:1 / 16.0:1 |
| non-colour cue | — | 2 px underline + soft fill | — | 2 px accent underline | — |

The four non-current links in 04 are **one weight step heavier than today's rest links** (500 vs 400) and use the same muted colour; they match today's *active* weight while staying muted. They are not disabled, hidden, reduced in opacity, or pushed aside by a title. The measured computed styles at 1440 are exactly:

- active Home: `13px / 600 / rgb(27, 26, 24)`; rest Appointments: `13px / 500 / rgb(107, 102, 96)`; hover Appointments: `13px / 500 / rgb(27, 26, 24)` (no background).
- at 1024 both modes: rest `12.5px / 500`, active `12.5px / 600`; all five labels visible; no icons (see 1024).

## Measured width and the 1024 modes

Measured with Chromium from `file://` (`_build/measure-04.json`); band inner width = main width − 2 × 24 px gutter:

| State | Sidebar mode | Band inner | Nav width | Left zone | Right utilities | Gap, nav → utilities | Overlap / nav scroll |
|---|---|---|---|---|---|---|---|
| 1440 `/` | expanded 240 | 1152 px | **614 px** | 269 px (column) | 212 px (content) | 57 px | 0 / 614 = 614 |
| 1440 pet | expanded 240 | 1152 px | **615 px** | 268 px (column) | 212 px (content) | 56 px | 0 / 615 = 615 |
| 1024 `/` | **collapsed 72 rail** | 904 px | **444 px** | 230 px (column) | 142 px (content) | 88 px | 0 / 444 = 444 |
| 1024 `/` | **expanded 240** | 736 px | **430 px** | 153 px (column) | 142 px (content) | 11 px | 0 / 430 = 430 |
| 1024 pet | collapsed 72 rail | 904 px | **445 px** | 230 px (column) | 142 px (content) | 88 px | 0 / 445 = 445 |
| 1024 pet | expanded 240 | 736 px | **431 px** | 153 px (column) | 142 px (content) | 11 px | 0 / 431 = 431 |
| 1280 `/` | expanded 240 | 992 px | 499 px | 247 px (column) | 212 px (content) | 34 px | 0 / 499 = 499 |

- **The 1024 collapsed mode is the required rail render** (`home-light-1024-rail.png`); the 1024 expanded evidence is the extra `home-light-1024-expanded.png`. Both are 1024×768 and both are zero-overflow, all five links present, one `aria-current`.
- The nav width differs by 14 px between the two 1024 modes because the expanded state tightens the nav rhythm (7 px item padding, 1 px gap) while the rail keeps the generous 8 px/2 px rhythm. That is what preserves an 11 px gap to the utilities at 736 px. The “left” column is the filled grid track; the left content itself is ~195 px at 1440 (mark 30 + gap 10 + overline title block ~155), so the table's left width is the track, not the visible text block.
- The 1280 expanded frame is a measured diagnostic; from 1280–1359 the 16 px icons are dropped (the 614 px icon row would collide with the right zone by ~23 px at 1280). From 1360 px the icons return. Below 1200, with the sidebar expanded, the scope overline is dropped and the `h1` steps to 20 px; the rail keeps both the overline and the 12.5 px labels.
- The seven-column table is content, not the band: it clips at the 784 px expanded content width in all directions (including this one) and fits in the 72 px rail's 904 px content. The band itself is zero-overflow in every measured state.

## Date and page actions — where they live

- **Date:** Home-only, in the content intro eyebrow (`Wednesday 2 December 2026`; measured 244×16), directly above “Good afternoon, Daniel”. It is not repeated in the band. Scoped routes have no date.
- **Home primary action:** the new `Quick log` primary button at the right of the Home intro (measured 108×36). This is the explicit home of the page action that `PageHeading` used to own.
- **Pet primary action:** `Add vaccination` in the vaccinations toolbar (measured 149×34), beside the filters/meta. It is the only Add-vaccination control on the screen.
- **No page heading below the band:** `content h1 count = 0` in every measured state; the content opens with the date + greeting on `/`, and with the toolbar on the pet route.

## Toggle decision

The `PanelLeft` control lives **only in the band**, at the far right after the avatar. The sidebar has no brand row and no toggle (expanded or rail), so the control appears once at every width and every sidebar mode. At the collapsed rail the band toggle is labelled **Expand sidebar**; at the expanded state **Collapse sidebar**; 34 px target, ghost treatment, 2 px focus ring in the app.

This is a deliberate placement change:
- It supersedes `e2e/layout.spec.ts`, which currently asserts “The header no longer hosts the toggle”. That assertion is now the inverse of the design and must be updated with the direction.
- The sidebar brand row disappears: its mark moves into the band as the home link, its wordmark is dropped, and its toggle is the band's toggle. `sidebar-brand` and the rail's `sidebar-toggle` test ids move/change.
- If the far-right position feels too detached from the sidebar, the control can sit before Search without changing the three-zone rule (still only here).

## Cost class

**Structural** — not token-only, and more than a component restyle, because the page-title semantics change:

- `AppTopNav.tsx` becomes a three-zone band with a scope `h1`, a five-link centred nav, the scope overline and the four utilities; the old title/promotion logic goes.
- `AppSidebar.tsx` loses the brand row and both toggle placements (expanded and rail); the pets header becomes the top of the sidebar; the wordmark leaves the shell.
- `PageHeading.tsx` is removed from every route: its `h1` becomes the scope `h1` in the band; its section overline/pet name is replaced by the scope overline; its action slot moves to the Home intro / pet toolbar; the date moves to the Home intro.
- `page-title` on `/` changes from **“Home”** to **“Household”** (and remains “Bella” on scoped routes). Every e2e/layout assertion that expects `Home` on `/` — and any geometry pin on the title — must change. This is the direction's explicit premise, not an accident. On a scoped route `page-title` still reads `Bella`.
- The active paint itself is token-only CSS (600 weight + 2 px accent rule, no new colour); the shell change is the cost.

## Accessibility notes

- One `h1` per page (`Household` / `Bella`); it is not a nav label; the content has no second `h1`.
- Exactly one `aria-current="page"` on the current link, on both routes; all five links are in the same landmark `<nav aria-label="Sections">` in a stable order.
- Selection is weight + underline, not colour alone; the underline uses a 6.0:1 / 8.8:1 accent. Rest labels are 5.4:1 / 7.2:1; ink is 16.4:1 / 16.0:1. Hover is a colour + no background; it cannot be confused with the underline.
- The band's `h1` comes before the nav in DOM order; the mark and controls have explicit names; the Search label is only visually hidden at 1024 and remains an accessible button name.
- The `header` still sits inside `<main>` (matching today's `AppShell`), so it is not a `banner`; the existing no-skip-link gap remains worth fixing in implementation.
- The current rail's expand control moves from the sidebar to the band; verify its `aria-expanded`/`aria-controls` connection to the sidebar and that the 2 px focus ring is not clipped by the band's hairline.

## Trade-offs

- **The wordmark is gone.** The band carries the mark only, per the brief's “brand mark + h1”. If the wordmark is required, add it between the mark and the scope (≈60 px) and test the 1024 expanded frame again; the overline would need to drop earlier.
- **“Household” replaces “Home” as the page title.** This is the requested scope semantics; it is also the one visible copy change the owner must accept, alongside the e2e updates.
- **The toggle is far from the sidebar it controls.** The task explicitly asks for it only in the band; if the far-right side reads as detached, moving it before Search keeps the rule.
- **At 1024 the icons and the overline are adaptive:** icons drop below 1360, the overline drops only in the expanded 1024 state, and the expanded 1024 nav tightens to 7 px/1 px. The rail 1024 render keeps the overline and the generous rhythm; the expanded evidence shows the simplification.
- **The five links are always 500 at rest**, but the active item's 600 weight can nudge neighbouring widths by ~1 px when the route changes; the nav stays in flow and no item disappears.

## Compare sheet

`compare.png` (1440×430) stacks the three bands at an **identical crop**: `x 240–1440, y 0–100`, no scaling, 1440 light Home (active Home). The left 240 px gutter holds labels that are outside the crop. It shows:

1. **01 · Title Band** — the section became a 24 px `h1`; only four links remain and they sit under the title (the degradation the owner saw).
2. **02 · Weight & Air** — no title; five links with the active one at 16 px / 700 + dot.
3. **04 · Scope Band** — scope title + five links levelled at 13 px / 500, the active one underlined, with the toggle in the band.

The three rows are the same crop rectangle from the shipped PNGs (`home-light-1440.png`), not re-renders at a different scale.

## Verification

- Build: `python3 docs/design/nav/_build/build.py` → three old directions + `04-scope-band/index.html`; no external URLs (grep for `https?://`, `<link`, `@import`, `url(`; only the data-URI mark and inline SVG).
- Render: `PLAYWRIGHT_BROWSERS_PATH=0 node docs/design/nav/_build/render.mjs` → **25 shipped frames** (18 previous + 7 for 04); 04's seven are home light/dark 1440×900, pet light/dark 1440×900, hover 1440×900, 1024 rail 1024×768, 1024 expanded 1024×768. `compare.png` is 1440×430. Every 1440 frame is 1440 wide; every 1024 frame is 1024 wide.
- `render-report.json`: 0 external requests, 0 page errors, `documentScrollWidth == viewport`, topbar/nav scroll == client, zero zone overlap on every 04 frame.
- `measure-04.mjs` findings: 5 nav links / 1 `aria-current` / 0 content `h1` / toggle 1 in band and 0 in sidebar / `h1RepeatsNavLabel: false` / date + Quick log visible on `/`, Add vaccination visible on pet; 1024 expanded and collapsed both zero-overflow.
- No `src/**` edits; no git command was run. `_build/` holds the build sources, optional 1024/1280 diagnostics and the measurement report; they are not runtime dependencies of any `index.html`.

## Not claimed

No owner reference was supplied for this direction. The 72 px height and the 24 px scope title are proposals, not measured optima. Contrast ratios are computed from tokens (REFERENCES §0), not sampled from the PNGs. The mockup implements only the Home and `Bella → Vaccinations` states; household section routes (e.g. `/journal`) would use the same band with the section link marked and the scope unchanged.
