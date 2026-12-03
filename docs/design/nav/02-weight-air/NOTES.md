# 02 · Weight & Air — the nav is the title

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

There is no separate page title: the five section labels are the loudest type in the band and the current one is a genuine size/weight step (13/500 muted → 16/700 ink) with a leading accent dot and more inline air. It is the quietest possible answer to “the navbar should feel like the header”: no fill, no rule, no title block — just type.

## What changed in the shell

- **Height:** header stays **64 px** (the shipped height). The sidebar brand row still carries the collapse toggle; only the right-hand contents of the band changed.
- **Hierarchy:** `HOUSEHOLD` overline (10.5/700, 0.16em) → nav labels 13/500 `--secondary-text` → active label 16/700 `--ink`, letter-spacing −0.015em, 12 px inline padding (9 px when inactive), 6 px accent dot before the word.
- **Hover:** the label steps to 600 and to ink — still no background, no underline. Weight is the whole interaction language.
- **Scope:** on a pet route the household overline is replaced by a 30 px pet chip (24 px avatar, 13/600 name, chevron) before a 1×20 rule, then the same nav. The `h1` is visually hidden but still present with `page-title` and the text `Home` / `Bella`; on pet routes the active nav link carries `aria-current="page"`.
- **Controls:** the search label is gone entirely at this height — a 36 px magnifier button, the theme toggle and the 34 px avatar sit at the trailing edge with 4 px gaps. The sidebar collapse control stays in the sidebar brand row (and its 40 px rail tile).
- **Colour:** no selected or hover surface in the band; the accent is used only as the 6 px active dot. Everything else is ink / secondary-text / hairline.

## How the current section is identified

**Household Home** — the band reads `HOUSEHOLD | • Home  Appointments  Vaccinations 5  Health Records  Journal`. `Home` is the only 16 px/700 item, has the accent dot and extra air around it; the other four are 13/500. The `h1` remains in the DOM (visually hidden) so the page still has exactly one heading and the existing `page-title` text.

**Bella → Vaccinations** — `Bella ⌄` chip (pet scope) sits before a hairline, then the same nav with `Vaccinations` at 16/700 + dot. The pet is once in the chip, the section once in the nav. The chevron marks the chip as a scope control; it is not a link in this mockup.

**Why it reads as “selected”, not just “emphasised”:** the combination of a type-size step, a weight step, a non-colour dot and extra inline space is four cues, none of which is a fill. The dot uses `--brand-accent`, the one state colour with headroom (6.0:1 light / 8.8:1 dark on paper). `aria-current="page"` is the programmatic equivalent.

## Controls

| Control | Placement | Treatment |
|---|---|---|
| Sidebar collapse | stays in the sidebar brand row (30 px) and the rail's 40 px tile | Unchanged from the shipped shell; the band has no sixth control |
| Search | trailing group | 36 px icon button (`aria-label="Search and commands"`); no label at any width |
| Theme | trailing group | 36 px ghost icon, moon / sun |
| Owner avatar | trailing group | 34 px “D” on `--accent-soft` |

## Household vs pet scope

- **Household:** a 10.5 px `HOUSEHOLD` overline at the leading edge, then the nav. No visible title; the current page is the active nav word.
- **Pet:** pet chip (`Bella`) + rule, then the nav; `Vaccinations` is the active item. The hidden `h1` says `Bella`, matching the current `page-title` expectation.

## 1024

- **Rail (shipped 1024×768 shot):** fits with 0 px topbar overflow. The active label steps to 15 px (from 16), inactive to 12.5 px, and the 30 px pet chip makes a pet-scoped band ~90 px wider. No labels wrap.
- **Expanded sidebar at 1024** (784 px content, app default at that width): the band also fits (diagnostic `_build/diagnostics/02-weight-air-diag-pet-light-1024-expanded.png`, 0 px overflow), because nothing in the band is a fixed-width title block.
- **Content at 1024 expanded:** the 7-column vaccinations table clips at 784 px, as in the other directions; the rail's 904 px content fits. Not a band problem.
- **The real risk here is not width, it is the size step:** the active label is 16 px in a 64 px band. If it were raised further (18 px), the nav row would need a reserved track or a height step, otherwise the item reflows on every route change; at 16 px the reflow is ~1 px per neighbouring item.

## Implementation cost

**Mostly structural markup, no new layout token.** The band keeps the 64 px `--header-height` and takes the current shipped controls; the cost is the loss of a visible page title:

- `AppTopNav.tsx`: remove the icon-only assumption, re-order the five links so the active one can grow; add the scope chip/overline; move the `h1` to a visually-hidden node in the header (or keep `PageHeading` in the content as a hidden heading — but then the shell has not really absorbed it).
- `PageHeading.tsx`: on Home the `Home` title and date move out of the content (date can be the first line of the greeting block); on pet routes the pet name moves into the header chip. The per-page action slot still has to be placed in the content toolbar.
- The active state itself is token-only CSS: `font-size: 16px`, `font-weight: 700`, dot 6 px, padding 12 px vs 9 px; hover `font-weight: 600`.
- E2E/spec: `page-title` still exists but is a 1×1 sr-only element, so any test that reads its geometry (`e2e/layout.spec.ts` pins the title to `main.left + 24`) fails. Every text-based assertion (`toHaveTextContent('Home')`, `'Bella'`) still passes. The sidebar toggle stays where the current tests expect it.

## Accessibility

- One `h1`, visually hidden but before the nav in DOM order, so the page announces its identity before the section list. On pet routes the `Vaccinations` link has `aria-current="page"`; on household routes `Home` does.
- The active state is size + weight + dot, not colour alone; the dot has 6.0:1 / 8.8:1 against paper. Inactive labels are 5.4:1 (light) / 7.2:1 (dark); ink is 16.4:1 / 16.0:1.
- Hover raises weight from 500 to 600 — a font-synthesis-free system stack; in the real app `font-synthesis-weight: none` is already set, so the 600 face must exist (it does for the UI stack).
- Hidden `h1` + visible chip both say “Bella” on pet routes; the chip is a scope control, not a heading. If the duplication in the accessibility tree is judged noisy, mark the chip's name `aria-hidden` and give the chip a `button` name of “Switch pet — Bella”.

## Trade-off named up front

This is the “no title” pole. It is the least heavy and the most dependent on the nav being understood: on a household screen the page's only visible identity is the active nav word, and on a pet screen it is the chip + active nav word. If the owner wants the navbar to *look* like a header with a title, direction 01 or 03 is the better candidate; this one is the control case for “is a title even needed?”.

## Verification

- All six PNGs render from `file://` with **zero external requests** and no page errors (`_build/render-report.json`).
- Width check: the four 1440 frames are **1440×900**; the rail frame is **1024×768**; the hover frame is **1440×900**. `documentElement.scrollWidth` equals the viewport in every shipped frame; topbar overflow is 0.
- 1024 expanded frames are diagnostics only (`_build/diagnostics/02-weight-air-*`), not deliverables.

## Not claimed

No owner reference was supplied. The chip is not implemented as a real pet switcher, only as a scope indicator; the hover/active weights are not measured for layout shift beyond the 1 px note above. Contrast ratios are computed from tokens (REFERENCES §0), not sampled from the PNGs.
