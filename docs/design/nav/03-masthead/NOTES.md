# 03 · Masthead — a two-tier header that absorbs the page heading

**Status:** mockup, not implemented. **Scope:** the top band only; sidebar and content are the shipped PetLog shell rebuilt as static HTML so the band can be judged in context. No `src/**` file touched, no git command, no network at render time.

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

The page gets a real 30 px masthead — overline + title + meta — inside the header, with a 36 px shelf underneath for the section links. The masthead absorbs what `PageHeading` used to print (`Home` + date; on a pet page `Bella` + breed/age/weight); the shelf carries the sections and the page's primary action, so the navbar genuinely is the header rather than a strip above a second one.

## What changed in the shell

- **Height:** header `64 → 90 px`: 54 px masthead row + 35 px shelf row + the hairline. It is 26 px taller than today's band, but the page no longer renders `PageHeading` (title + overline/meta) or its 24 px gap — roughly 70–80 px — so the net is about 45–50 px more content height on Home and on the scoped page.
- **Masthead type:** `h1` 30/700, letter-spacing −0.02em (the `display` pole, above the content's 24/600 greeting); overline 10.5/700 at 0.16em; meta 12/400 `--secondary-text` sitting on the title's baseline. Household: `HOUSEHOLD · 6 PETS` + `Home` + `Wednesday 2 December 2026`. Pet: `DOG · GOLDEN RETRIEVER MIX` + `Bella` + `5 y · 12.4 kg`.
- **Shelf:** 35 px band separated by a hairline; links 13/500 `--secondary-text`, 26 px tall, 9 px inline padding. Active is 600 ink, a **3 px × 16 px leading accent bar**, and a 6% ink tint (hover is 4% ink). The tint is a wash, not a pill: it never covers a full-bleed row and it disappears in grayscale into a barely-there surface.
- **Page action moves into the shelf:** Home shows `Quick log`, the pet page shows `Add vaccination`, both as the shipped primary button (28 px high in this context). The content toolbar's copy of `Add vaccination` is hidden so there is exactly one.
- **Date removed from the content:** the masthead meta is the only date on screen (`.home-date` hidden in this direction). The Home greeting block starts directly with `Good afternoon, Daniel`.
- **Controls:** search is a 208×32 bordered field in the masthead's trailing edge (icon-only below 1280); theme and avatar are 34 px; the sidebar collapse control stays in the sidebar brand row / rail tile.
- **Sidebar toggle not in the band:** direction 01 is the variant that owns that move; this direction keeps the existing sidebar placement so the masthead stays symmetrical.

## How the current section is identified

**Household Home** — the masthead `Home` is the section, and because the masthead title already names it, `Home` is **removed from the shelf**: the shelf reads `Appointments  Vaccinations 5  Health Records  Journal`. The masthead carries the accent bar (a 3×38 leading rule) as the “you are here” marker, so the current section still has the same bar language as the nav gets on a pet page.

**Bella → Vaccinations** — the masthead is `Bella` (pet scope), the shelf keeps all five sections, and `Vaccinations` is the active shelf item with the bar + tint + 600 weight. The section is named once; the pet is named once. The shelf action flips to `Add vaccination`.

The active treatment is therefore **leading-edge accent bar + subtle tint + weight**, using the accent's 6.0:1 (light) / 8.8:1 (dark) against paper; the tint is deliberately too weak to be the signal (6% ink is ~1.07:1 light / 1.25:1 dark), which keeps the bar and the weight as the real cues.

## Controls

| Control | Placement | Treatment |
|---|---|---|
| Sidebar collapse | sidebar brand row + rail tile (unchanged) | 30 px ghost button; no sixth control in the band |
| Search | masthead trailing edge | 208×32 bordered field with magnifier + label; icon-only at 1024 |
| Theme | masthead trailing edge | 34 px ghost icon, moon / sun |
| Owner avatar | masthead trailing edge | 34 px “D” on `--accent-soft` |
| Page primary action | **shelf trailing edge** | `Quick log` on Home, `Add vaccination` on the pet screen |

## Household vs pet scope

- **Household:** masthead = section (`Home`), meta = date, shelf = the other four sections, action = `Quick log`. The nav item for the current section is omitted; the masthead title is the nav's identity.
- **Pet:** masthead = pet (`Bella`), overline/meta = breed/age/weight, shelf = all five sections with `Vaccinations` marked, action = `Add vaccination`; the sidebar pet row is active (shipped styling).

## 1024

- **Rail (shipped 1024×768 shot):** fits with 0 px topbar overflow. The masthead `h1` steps to 26 px, the meta is hidden, the 208 px search field becomes a 34 px icon, and the shelf keeps four links + `Quick log`.
- **Expanded sidebar at 1024** (784 px content, the app default at that width): the band also fits (diagnostic `_build/diagnostics/03-masthead-diag-pet-light-1024-expanded.png`). The masthead title and the shelf compress without collision, though the 7-column vaccinations table then clips at 784 px; the rail's 904 px content fits it.
- **What the height costs:** the 90 px band is 26 px taller than today's 64 px header; on a 768 px-tall window that is visible. The trade is the removed heading block; if it still feels tall, the masthead row can drop to 48 px and the title to 26 px without touching the shelf.
- **What breaks before it ships:** the `page-title` `h1` sits in the band and its x is still `main.left + 24` at 1440 (so the current `layout.spec.ts` x-pin survives), but `layout.spec.ts` also asserts the header does not host the toggle — still true for this direction. The real spec change is `PageHeading` disappearing from every page and the primary action moving into the header on scoped routes.

## Implementation cost

**Structural.** This is the direction with the largest shell change:

- `AppTopNav.tsx` → a two-row header: masthead block (overline / `h1` / meta) + shelf nav + shelf action slot.
- `AppShell.tsx`: header height token 64 → 90 (new `--header-height-masthead` or a shell variant); content top padding drops because the heading is gone.
- `PageHeading.tsx`: its title/overline/meta surface is absorbed by the masthead; its action slot becomes the shelf's right-hand slot on scoped routes and Home's `Quick log`. The `page-title` test id moves with the `h1`.
- `AppTopNav`'s `NavAttentionBadge` stays on Vaccinations; the shelf action needs the same action ids that `PageHeading` currently passes (`vaccination-add`, etc.) so e2e doesn't lose them.
- E2E/spec: `page-title` still reads `Home` / `Bella` / `Journal`, but the heading is in the header; `layout.spec.ts`'s title-gutter pin needs review (x holds, y changes); the removed `.home-date` affects any screenshot diff. This is a deliberate supersession the owner must approve.
- Token-only part: the whole active paint (bar width 3, height 16, tint 6%, hover 4%, weight 600) uses existing tokens plus `color-mix`, no new palette entries.

## Accessibility

- One `h1` in the masthead, before the shelf in DOM order; `page-title` carries the existing strings.
- Household routes: the current section is the `h1`, so no shelf link has `aria-current`; the masthead's accent bar is the visual marker and the heading announces the location. Pet routes: `Vaccinations` has `aria-current="page"` and the bar/tint/weight.
- The bar + 600 weight are non-colour cues; the tint is not relied upon (it is deliberately ~1.07:1 against paper). The accent bar is 6.0:1 light / 8.8:1 dark; ink labels 16.4:1 / 16.0:1; muted labels 5.4:1 / 7.2:1.
- The `<header>` still sits inside `<main>` (today's shell), so it is not a `banner`; if the title is the page title, either move the band outside `<main>` or keep the landmark name honest.
- Search remains a button with an explicit label even when its text label is hidden at 1024; the theme toggle has an explicit name and both theme glyphs are `aria-hidden`.
- Focus: the mockup uses the global 2 px accent ring; the real app should pick one of the two existing focus styles rather than stacking them (REFERENCES §Hard constraints).

## Trade-off named up front

This is the boldest and most “header-like” of the three, and the most expensive: a taller band, a new shelf, and the page's primary action relocated. It also inherits the same promotion rule as direction 01 — on household routes the current section leaves the shelf, so the remaining links shift one slot. If that shift is rejected in review, the fallback is to keep `Home` in the shelf and accept one repeated word rather than losing the navigation slot.

## Verification

- All six PNGs render from `file://` with **zero external requests** and no page errors (`_build/render-report.json`).
- Width check: the four 1440 frames are **1440×900**; the rail frame is **1024×768**; the hover frame is **1440×900**. `documentElement.scrollWidth` equals the viewport in every shipped frame; topbar overflow is 0.
- The 1024 expanded frames are diagnostics only (`_build/diagnostics/03-masthead-*`).

## Not claimed

No owner reference was supplied. The 90 px height is a proposal, not a measured optimum; the masthead meta line's contents are demo data, not a content decision. Contrast ratios are computed from tokens (REFERENCES §0), not sampled from the PNGs.
