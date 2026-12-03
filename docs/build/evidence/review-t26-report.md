# t26 · Delivery review of the frozen shell — PASS

**Verdict: PASS — delivery-ready.** This review supersedes the stale `t4` failure: t4 judged the s1
snapshot before the repairs; this review judges the frozen tree the t24 gate verified. The reviewer
implemented nothing and ran no git command. The only file written is this report.

## 0 · Snapshot (the bytes judged)

`dist/index.html` **2026-12-03 09:13:37**; no `src/**` or `e2e/**` **code** file is newer than the t24
build (`find src e2e -newermt '2026-12-03 09:11:30'` returns only `e2e/README.md`, the t25 docs file).
The shell/test bytes are therefore the ones t24 gated (t24 report §0: dist built after t22/t23, every
frame served by a Playwright-managed fresh preview).

| File | sha256 (frozen tree) |
|---|---|
| `src/components/layout/AppTopNav.tsx` | `4909b1c8365fa6265490256e300bd09f21fcb58d63839b6337a9428f0b45270a` |
| `src/components/layout/AppShell.tsx` | `a6b4c68f63da6d749c3a3a7095651cde7f1aa69d23a9684a1ee5d9f8e380e636` |
| `src/components/layout/AppSidebar.tsx` | `5b31a7d30650c2a68a0cf4f57caa055b8601affa8a53fd3b83011339fa6d5562` |
| `src/lib/shell.ts` | `0236d82f38ee2c56a3d2cd6a10893f4fbc4c5b9005630b2210371de0866c269c` |
| `src/index.css` | `763aee0c3837ffa57976a2aa75e377db680e342d8173403d1c9bd428d3676d0a` |
| `e2e/layout.spec.ts` | `b6e751075dd2ca0704a60866bf16e4f5b75d6cbbd85d5f78d929a3725a8779df` |
| `src/routes/vaccinations/VaccinationsPage.tsx` | `aa8534a0288ad11c76b3be913381183d6d12a4b146fc8b2742b07c30c5f7974b` |
| `src/components/layout/CommandPalette.tsx` | `c84ea658069e63f6e44a22264ced9f335df91bfdae1ffc80ae8354ef52e53c42` |
| `src/routes/pets.$petId/page.tsx` | `1d19e7f32e5d8cfb5bd2314e8931043ea9803661218876b801cb298501bb40aa` |
| `src/routes/dashboard/HomeKpiStrip.tsx` | `168313a3eabd7de6ce0b5081b52f90684f96ed52d1b4ea8edf6e25b4b356c588` |
| `src/routes/dashboard/DueForecastCard.tsx` | `59de3de0f67cd59afb579a04272a03a6db812be6123352413255fe2fbe8e2843` |

Gate evidence used: [`verify-t24-report.md`](./verify-t24-report.md) (PASS, no defects), its JSON
(`verify-t24-{light,dark,responsive,frames}.json`), `t24-playwright.log` (89/89), `t24-visual-run.log`
(4/4), and the frames `docs/build/shots/t24-*.png`. The gate: typecheck · lint · format · **513 Vitest /
65 files** · build+size · **89/89 Playwright** · 4/4 harness · 0 console/page errors.

## 1 · Criteria (plan 08 §1b–§1d + delivery scope)

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | **Band nav 02** — no visible title, no icons, current = 16/700 + accent dot + air | **PASS** | `AppTopNav.tsx:96` sr-only h1; `:165-193` text-only links, current class `text-foreground font-bold xl:text-[16px]/[24px]` + `bg-primary size-1.5` dot, rest `13/500`; t24 light JSON: `/` and pet home current 700/16, relatives 500/13, `svgCount: 0`; frames `t24-home-1440-*.png` |
| 2 | **sr-only `h1`** keeps `page-title` and every old string | **PASS** | `AppTopNav.tsx:96-99`; `shell.ts:195-235` (section labels, pet name, `All pets`, `Profile`, `Page not found`, `Pet not found`); t24 §2.7: 14 routes, one h1/page-title each, ≤2 px, not `aria-current`, strings intact |
| 3 | **Household overline + single mark** | **PASS** | `shell.ts:236-249` (`Household · N pets`); t24 §2.1 (plain text, no link); `AppTopNav` draws no logo, `AppSidebar` brand has the only mark; t24 JSON `petlog-mark: 1, bandBrand: 0` on every state |
| 4 | **Toggle unboxed with the short rule**, absent <1024 | **PASS** | `AppTopNav.tsx:104-123` bare 34 px toggle (no border/bg) + `band-rule` 1×24; `AppShell.tsx:139-142` `showSidebarToggle={!sidebar.forced}`; `layout.spec.ts:160` marker asserts header 1 / sidebar 0; shell spec at 900 asserts 0 |
| 5 | **Scope-relative first slot** — Home household, Overview pet; `aria-current` truthful, exactly one per nav set on `/`, `/pets/<id>`, `/pets/<id>/<section>` | **PASS** | `AppTopNav.tsx:66-76` (`navCurrent`/`firstSlot`); t24 light JSON: `/` → `topnav-home` Home currentCount 1; `/pets/<id>` → Overview currentCount 1; responsive `/pets/<id>/vaccinations` → Vaccinations currentCount 1; sidebar pet row is the only pets-set current; h1 never `aria-current` |
| 6 | **Breadcrumb** `Household › Bella`, working link to `/`, full ≥1280, plain `Household` at 1024, never hidden | **PASS** | `AppTopNav.tsx:128-155` link `href="/"`, `aria-label="Household home"`, separator + pet name; `index.css:78-105` full ≥1280, degraded Household-only at 1024–1279 (10 px), hidden only below the 1024 floor; t24 §2.6 + responsive JSON (1280 full, 1024 link 10 px, separator/pet `display:none`, 475/475 no clip) |
| 7 | **No caret; no “Back to …” names** | **PASS** | `AppTopNav` has no chevron/`Back to`; grep `src/**` finds no nav caret or “Back to” text/name; t24 §2.1: nav svg 0, first-slot svg 0, no `Back to` label/title/text, first-slot accessible name = visible label |
| 8 | **Vaccinations:** one Manage per row at the header's right edge, reaching Edit and Add | **PASS** | `VaccinationsTable.tsx:167-172` one `vaccination-manage-<id>` per row, right-aligned; `VaccinationActionsDialog.tsx:76,84` Edit/Add dose testids; t24 §2.4: 40 rows, exactly one Manage each, zero legacy controls, header/cell/Manage right all 1407 px, Edit + Add both reach the form |
| 9 | **Palette:** no accent ring on the input, glyph tint on focus, corrected records copy | **PASS** | `CommandPalette.tsx:180` `group-focus-within:text-primary` glyph, `:200` `outline-none focus:ring-0 focus-visible:ring-0`; `src/lib/palette.ts:71` “Clinical notes you can correct or delete”; t24 §2.3: max shadow spread 0, outline none, glyph `rgb(14,107,95)`/`rgb(87,199,182)`, corrected copy |
| 10 | **Home:** seven solid forecast bars with the heavy month annotated; overline KPI labels | **PASS** | `DueForecastCard.tsx:88-106` solid `barFill` (no fillOpacity), `:212` legend “months ahead”, `:214-219` heavy-month annotation; `HomeKpiStrip.tsx:58-62` `text-overline uppercase`; t24 §2.5: 7 buckets, every positive bucket solid (opacity 1), zero April keeps the approved dashed marker, “May is the heavy month — 7 doses.”; labels uppercase 11/700 muted |
| 11 | **Pet home:** About card shows Species and Breed | **PASS** | `pets.$petId/page.tsx:214-215` (`Species`, `Breed` with `'Not recorded'` fallback), `:64` `about-row-<label>`; t24 §2.2: “Species Dog” / “Breed Golden Retriever mix”, band does not repeat the descriptor |
| 12 | **Hygiene:** one remaining `SUPERSESSION` marker is the header-toggle; the title-pin one is obsolete and explained | **PASS** | `grep SUPERSESSION e2e src` = 1, at `e2e/layout.spec.ts:160` (header-only toggle); t21 report §4 + t24 report §4 + ACCEPTANCE v2 §9.3 explain the title-pin supersession is obsolete (nav 02 has no visible title; sr-only h1 asserted ≤1×1; stricter replacements). No `test.skip`/`fixme`/`.only` in `e2e/` or `src/` (grep = 0) |
| 13 | **Budget within limits** | **PASS** | t24 §1: first load **184.6 / 200 kB**, CSS **16.6 / 35 kB**, largest lazy **24.3 / 90 kB**, DashboardOverview 7.3, JournalPage 8.2, all JS 345.2 kB/84 files; eager-shell scan clean |

## 2 · Earlier findings — all closed

| Finding (origin) | Status | Evidence |
|---|---|---|
| t4 SHELL-01 — section removed from nav on pet routes, no current marker | **CLOSED** | The adopted rule changed: nav 02 keeps all five on every route (`shell.ts:263`, `AppTopNav.tsx:165-193`), current marked 16/700 + dot + `aria-current`; t24 JSON currentCount 1 on `/`, pet home, pet section; section never disappears below 1440 |
| t4 SHELL-02 — pet descriptor overline wrong/disappeared | **CLOSED** | §1d moved the descriptor to the About card (`page.tsx:214-215`); t24 §2.2 (t21 D1 repair); band breadcrumb carries the pet name |
| t4 HOVER-01 — hover painted the active rule | **CLOSED** | nav 02 has no hover rule/underline/fill (`index.css:68-73`, `AppTopNav.tsx:187-189`); hover is ink only; t18/t24 |
| t4 NAV-01 — 1024 clip with both badges | **CLOSED** | 475/475 at 1024, 12.3 px slack, no clipped item (t24 §2.6; t21 §2.6); permanent layout test |
| t4 BRAND-01 — duplicate PetLog mark | **CLOSED** | petlog-mark 1 / bandBrand 0 on every t24 state; `layout.spec.ts:154-158`, shell spec |
| t21 D1 — About card missing Species/Breed | **CLOSED** | `page.tsx:214-215` + `about-row-*`; t22 repair; t24 §2.2; e2e pets test |

The original t4 verdict is superseded by this review: the shell it judged was the pre-repair s1 snapshot;
the frozen tree has since passed t8→t24.

## 3 · Clarifications / accepted limits (not defects)

1. **1024 metric compression.** The nav 02 design is 16/700 current / 13/500 rest; at the 1024 floor the
   band uses 15/700 current, 12/500 rest and a 10 px breadcrumb so five links + both badges fit
   (475/475, 12.3 px slack). This is recorded as the accepted cost in ACCEPTANCE v2 §9.2/§9.5 and the t24
   report. The 16/700 spec is met at ≥1280 (t24 light JSON).
2. **Zero forecast bucket.** “Seven solid bars” is seven buckets; every positive bucket is solid and the
   demo's zero month keeps the approved dashed zero placeholder (t23/t24 §3). No bar is transparent.
3. **Breadcrumb below 1024.** The breadcrumb is never hidden at the 1024 desktop floor (it degrades to the
   plain `Household` link); it only disappears below 1024, where the sidebar brand remains the escape
   (plan 08 §1d: “rather than disappearing” at 1024). Held.
4. **Plan 08 §3’s “two supersessions” line** is the pre-nav-02 planning text; §1b–§1d supersede it and the
   final inventory is one marker ± the explained obsolete title-pin (t21 §4 / t24 §4 / ACCEPTANCE §9.3).
   Not a tree defect.
5. Known-open low items remain recorded in ACCEPTANCE §9.5 (stale `shell.ts` comments, per-set
   cardinality assertion, demo-date rollover, 1024 density); none is a delivery blocker.

## 4 · Confirmation

The reviewer implemented nothing, edited no shell/test file, and ran no git command. The only file
written by this task is this report. The tree is delivery-ready: all plan 08 §1b–§1d and delivery-scope
criteria pass on the t24-bound bytes; the owner authorises the commit.
