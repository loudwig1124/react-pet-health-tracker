# REFERENCES — named patterns for the PetLog shell exploration

**Stage:** research (t5), before the three mockup explorations. **Scope:** names, evidence and accessibility angles only — no mockups, no app source change, no git. **Consumers:** the top-nav, left-column and Home explorers, then the synthesis.

**Owner references: none supplied.** `docs/design/OWNER-REFERENCES.md` says "none supplied yet" and `docs/design/references/` is empty (checked 2026-12-02), so the complaints recorded there are the only first-class owner input. Everything below is repo evidence, a fetched standard, or a clearly-labelled from-memory product note.

**Evidence base.** `web_search` was tried once and failed with **HTTP 402 Insufficient Balance** — no results, and nothing below claims a search. `web_fetch` **did** work on w3.org and MDN (full text, URLs cited). Apple HIG / Material 3 were not re-attempted; the captain's finding that they are JS-rendered stands.

## 0 · Measured baseline (read off the repo, not estimated)

Tokens (`src/styles/tokens.css`): sidebar `240px` / rail `72px`; header `64px` (`56px` <1024); rail tile `40px`; `--nav-row: 36px`, compact `32px`; `--page-gutter: 24px` (`16px` <1024 — **no 32px ≥1440 step**, although `04-components-and-tokens.md` §1.2 asks for one); rows `44/64px`; radii 10 control / 16 card / 20 panel. Type: display 36/700 · title 24/600 · heading 17/600 · body 14/400 · small 13/400 · caption 12/400 · **overline 11/700, 0.14em tracking** · stat 28/700. System stack only, 0 webfont bytes (decision 5).

Contrast computed from those token hexes (WCAG formula):

| pair | light | dark |
|---|---|---|
| ink / paper | 16.4:1 | 16.0:1 |
| muted-foreground / paper — inactive labels | 5.4:1 | 7.2:1 |
| brand accent / paper — the cue with headroom | 6.0:1 | 8.8:1 |
| **accent-soft fill / paper — the active pill** | **1.09:1** | **1.81:1** |
| paper-raised (hover) vs accent-soft (selected) | 1.03:1 | 1.42:1 |
| ink vs muted-foreground — the two text colours | 3.06:1 | 2.22:1 |

Read: the pill the owner calls **heavy** is a large area at ~1.1:1, and top-nav hover (1.06:1 vs paper) and selected (1.09:1) sit **1.03:1 apart** in light — indistinguishable as fills. Today selection reads only through the 3px bar, `font-medium` and hue. In dark the two label colours are 2.22:1 apart, so colour alone is a weak active signal there.

## A · Selection treatment without a filled pill

**A1 · Weight-and-ink selection.** The active row keeps a transparent background; its label steps up in weight (500/600) and from `--muted-foreground` to `--ink`, while hover stays a text-colour lift. The repo already writes weight but *after* the fill — `active && 'bg-accent-soft text-accent-foreground font-medium'` (`AppTopNav.tsx:104`); the vendored `tabs.tsx` goes the other way, `text-foreground/60` → `data-active:text-foreground`, with no weight change. (From memory, unverified: GitHub's repository tab row reads as weight + underline, not a filled pill.)
*Fits:* removes exactly the element the owner named, and weight is density-invariant (compact changes spacing only). *Fights:* alone it is quiet — a 13px 500→600 step is hard to notice beside a 12px caption.
*A11y:* both label colours pass AA (5.4 / 16.4 light, 7.2 / 16.0 dark), but the state change is 3.06:1 light and **2.22:1 dark**. [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) asks 3:1 for "visual information necessary to indicate state" yet exempts non-adjacent state colours; either way the number shows how weak colour-only is. Weight is not colour, so it is not "colour alone" under 1.4.1 — pair it with `aria-current="page"` (already present) and one non-colour marker.

**A2 · Lower-rule underline (line variant).** Active item gets a 2px rule under its label and no fill. The repo ships it already: `.app-topnav-item[data-active='true']::after { height: 2px; left: 10px; right: 10px; bottom: 2px; background: var(--primary) }` (`src/index.css:110`), and `tabs.tsx`'s line variant (`group-data-[variant=line]/tabs-list:data-active:bg-transparent` + `after:bg-foreground`).
*Fits:* the natural "you are on this page" marker once the h1 leaves the content; 6.0/8.8:1 gives it headroom no fill has. *Fights:* it is a second horizontal rule 2px above the header's own `border-b`; no room under a 40px rail tile; its width changes with the label.
*A11y:* passes 1.4.11 as a graphical object; [2.4.13](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html) wants a 2px *perimeter*, and 1.4.11 warns thin lines anti-alias faint — 3px or a short thick rule is safer. Never the only cue: keep `aria-current`.

**A3 · Leading-edge accent bar (keep the pill, drop the fill).** A 3×16 rounded bar at the row's leading edge, transparent row. The repo has the bar — `.app-nav-item[data-active='true']::before { width: 3px; height: 16px; background: var(--primary) }` (`src/index.css:88`) — but the same rule also paints `background: var(--sidebar-accent)`, the part the owner calls heavy. (From memory, unverified: the VS Code activity bar and Slack's channel rail use a leading bar rather than a full fill.)
*Fits:* costs zero width from the 240px column; survives the 72px rail as a tile-edge marker; uses the one state colour with real contrast. *Fights:* at `px-4` aside + `px-2` row inset the bar lands 24px from the window edge, next to the 32px avatar; 16px is a literal, so it does not scale with compact rows.
*A11y:* a shape, not colour alone (1.4.1), and passes 1.4.11 at 6.0/8.8:1 — the strongest cheap cue PetLog has. Still needs `aria-current`; do not let it be the only change in compact.

**A4 · Hairline outline row.** Active row gets a 1px border instead of a fill, keeping a container identity at low mass (`Badge` outline = `border-border text-foreground`; `Button` outline = `border-border bg-background`). *Fights hard:* PetLog already focuses with a ring — `focus-visible:ring-2 focus-visible:outline-none` on every nav item plus the global `:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px }` (`src/index.css:41`) — so a resting outline reads as a focus ring and selected becomes indistinguishable from focused.
*A11y:* `--border` is 1.16/1.43:1, far under the 3:1 [1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) needs for a state indicator; it would have to be `--ring`/`--primary` and offset — i.e. the focus style again. **Name it, don't pick it.**

## B · Navigation that doubles as the page header

**B1 · Single-title shell (the nav band carries the one `h1`).** One heading per page, in the header band: the active section label for household routes, the pet name for scoped routes; the content repeats neither. Today `PageHeading` renders `h1.text-title` plus a `text-overline` section line (`PageHeading.tsx:64-70`) while `AppTopNav` carries the same five labels — that is the "Home, then Home" the owner sees ("Vaccinations" over "Bella" on pet routes is the same bug).
*Fits:* exactly the ask, and returns 60–90px of vertical space per page. *Fights:* the h1 is not always the section (`page-title` reads "Home" on `/`, "Bella" on `/pets/:id`), so the nav absorbs only the section half — the pet half still needs a scope line (B3).
*A11y:* keep exactly one `h1` and move `data-testid="page-title"` with it (30+ assertions across 12 e2e specs depend on it). A `<header>` is a `banner` landmark only when **not** inside `article|aside|main|nav|section` ([APG Landmarks](https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/)) — `AppShell.tsx:120-125` nests `AppTopNav` inside `<main>`, so today's header is *not* a banner; if the title moves there, either move the band outside `<main>` or stop calling it a banner. There is **no skip link anywhere** today (grep of `src/components/layout`, `src/app`, `index.html`), and a nav-as-header shell makes one more valuable (WCAG 2.4.1).

**B2 · Header-owned sidebar toggle.** Move the `PanelLeft` control from the brand row to the header's left edge. Today it is `data-testid="sidebar-toggle"`, `aria-label="Collapse sidebar"`, `aria-pressed={open}`, `size-8`, in the brand row, with a second `size-10` copy in the rail.
*Fits:* the owner asked for it; frees the brand row to be brand only; one control instead of two placements. *Fights:* the header already holds five items + search + theme + avatar, and `AppTopNav.tsx:78-82` records a **measured 21px nav overflow at 1024×768** — a sixth control overflows unless items compress first. It also reverses an existing owner fix: `e2e/layout.spec.ts` asserts "The header no longer hosts the toggle" and ≥4px air inside the sidebar, so this is a deliberate supersession, not a free change.
*A11y:* prefer `aria-expanded` + `aria-controls` and a stable name ("Toggle sidebar") over `aria-pressed` for a show/hide control; keep the 2px ring.

**B3 · Scope line, not a second title.** Header shows `Pets / Bella` (or an avatar + name chip); the section nav stays left; content opens with meta and actions. `PageHeading` already has `petId`, `meta` and an overline slot, and the original header was "title or breadcrumb" (`03-ia-layout-motion.md` §1).
*Fits:* resolves what the nav alone cannot — a page about Bella inside the Vaccinations section — without reintroducing a section title. *Fights:* two navigation groups in a 64px band at 1024.
*A11y:* a second `<nav>` needs `aria-label="Breadcrumb"` without repeating the role ("Site Navigation Navigation", [APG](https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/)); `aria-current` is scoped per set, so both may mark a current item, but if the two point at the same URL mark only one ([MDN](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-current): "Only mark one element in a set of elements as current").

**B4 · Segmented "tab-style" nav (visual only).** Five links on one baseline with weight/underline, styled like tabs but keeping link semantics and `aria-current`. `tabs.tsx` supplies both looks (default `data-active:bg-background`; line variant transparent + `after:` rule), and the project deleted its last real tablist on purpose (`07-petlog-redesign.md` §1.3: "No tablist remains anywhere").
*Fits:* gives the header the authority the owner wants without a fill. *Fights:* genuine tab semantics import arrow-key management and tabpanels PetLog does not have.
*A11y:* MDN is explicit that `aria-selected` belongs to `tab`/`tablist` and that `aria-current` must not replace it — take the look, keep `aria-current="page"` on links, and make sure the tab *look* is not announced as a tab.

## C · Sidebar density and hierarchy

**C1 · Two-line messenger row.** 48px row: 32px avatar (`PetAvatar size="sm"` = `size-8`), 13px name, 12px status line with a 6px dot — `min-h-12 … px-2 py-1.5` plus `text-caption` and `statusDotClass()` (`AppSidebar.tsx:339-362`).
*Fits:* the pets list is a status surface, not a destination nav; vertical density is already generous, so "cramped" is horizontal rhythm, not row height. *Fights:* `--nav-row: 36px` is declared but **no sidebar row uses it** (rows 48px, top-nav items `h-9` = 36px), so the two columns run different rhythms; 13px over 12px is almost no type step.
*A11y:* the dot is `aria-hidden` beside real text (never colour-only, 1.4.1); rail rows carry one string three ways (`aria-label` + `title` + tooltip) — redundant but harmless; `text-sidebar-foreground/85` (≈10.6:1 on paper) is an alpha bypass of the token.

**C2 · Overline + weight ladder.** Hierarchy from an 11/700/0.14em uppercase overline → 13px muted → 15–17px semibold, instead of boxes and dividers. The repo already uses `text-overline` for the sidebar `PETS` label and `PageHeading`'s section line; the top nav sits at 13px/400–500.
*Fits:* the cheapest answer to "cramped" — three levels with zero added chrome. *Fights:* 11px tracked caps are hard to read; they work only as a *group* label, never as a row label.
*A11y:* no WCAG minimum size, but 200% zoom must hold (1.4.4); muted-foreground passes 4.5:1 at that size (5.4/7.2); if the overline is the only name for a link group, point that group's `aria-labelledby` at it.

**C3 · Gutter continuity and the rail's arithmetic.** One gutter shared by header and content; the rail is 72 = 16 + 40 + 16 and the expanded column 240. `--page-gutter: 24px` drives `AppTopNav` and `app-content`, but the sidebar uses `px-4` (16px) everywhere — at 1440 the brand mark sits at x=16 while the page title starts at x=264 (240+24); `e2e/layout.spec.ts` pins title/cards to `main.left + 24` but not the sidebar's inner gutter.
*Fits:* that 8px step is exactly the kind of thing that reads as "cramped but not obviously wrong". *Fights:* raising inner padding to 24 costs 16px of label width (192 left for avatar + name + status), so names truncate earlier.
*A11y:* alignment is not a criterion, but a stable gutter keeps `outline-offset: 2px` from clipping against the hairline.

**C4 · Density-invariant selection.** Compact mode changes spacing only, never type size — `:root[data-density='compact']` overrides `--nav-row`, `--row-height`, `--card-padding`, commented "Compact density changes spacing only, never type size (03 §6)".
*Fits:* weight + bar are density-invariant; a fill whose padding drops 8→6px reads as a different control in compact. *Fights:* a literal 3×16 bar beside a 32px avatar at 32px rows needs a height token, not a magic number.
*A11y:* test the active state in compact with the 2px ring and the 3:1 cue intact.

## Hard constraints the explorers must design around

- **`page-title` is load-bearing.** 36 references across 12 e2e specs read `getByTestId('page-title')`, expecting "Home" on `/`, the pet name on scoped routes, "Journal" on `/journal` (`e2e/shell.spec.ts`, `reduced-motion.spec.ts`, `schedule.spec.ts`). A mockup may move the heading; the final direction must keep one `h1` carrying that test id and those texts.
- **`e2e/layout.spec.ts` currently forbids the header toggle** and pins title/cards to a 24px gutter at 1440/1280/1024 — B2 is a supersession the owner must approve; the gutter must not move.
- **Two focus styles coexist** — app nav `focus-visible:ring-2 focus-visible:ring-ring`, shadcn primitives `focus-visible:ring-3 focus-visible:ring-ring/50`, plus the global 2px outline. Mockups should pick one.
- **Owner's words to satisfy:** the sidebar is cramped; the filled pill and the pets-list hover fill are heavy; the navbar should carry the heading; bold weight, spacing, type size and hover/selected treatments are all open.

## Not claimed here

No pixel value is attributed to Linear, Slack, Discord, Notion, GitHub, Stripe, Figma, Raycast, Arc or VS Code — those are from-memory pattern names, unverified. No search was possible. No rendered contrast was measured: the ratios are computed from token hexes, so alpha layers (`/85`) and anti-aliasing are not modelled.
