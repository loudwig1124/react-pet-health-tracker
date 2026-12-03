# 13 · Mobile layout — finalised plan (execute later)

Status: **approved direction, not started.** Written while the current desktop round is being verified and
committed; execution starts only after that commit lands.

Owner decisions (2026-12-03): bottom **tab bar** (not a drawer), **cards** on phones (not horizontal-scroll
tables), **pet dropdown** in the top bar (not a full-screen picker).

## Goal

One breakpoint, `< 768px`, with a mobile shell and card lists. Above 768px nothing changes — the committed
desktop layout is untouched, the same routes and the same data. **No new features**: no APK, no service
worker, no push notifications.

## Why a shell and not just CSS

At 390px the current app fails structurally: the band's five links do not fit, the 72px rail takes 18% of
the width, three tables scroll sideways with the status column cut off, and targets are 32–34px. A
breakpoint class cannot fix a shape.

## The mobile layout

```
┌──────────────────────────────────────────┐
│ Household ▾              ☾   (D)         │  top bar 52px + safe-area top
│                                          │
│            (route content)               │  gutter 16px
│                                          │
├──────────────────────────────────────────┤
│ ⌂     📅      💉      ▤      ✎           │  tab bar 56px + safe-area bottom
│ Home  Appts   Vaccs   Records Journal    │
└──────────────────────────────────────────┘
```

- **Top bar**: scope dropdown (`Household ▾` / `Bella ▾` with the pet's status dot), theme toggle, avatar.
  The section is stated by the active tab, so no breadcrumb.
- **Tab bar**: five destinations, icon + label, `aria-current` on the active one, the same scoped badges as
  the desktop band (reuse `NavAttentionBadge`).
- **Pet dropdown**: lists `Household` + every pet with its status dot; choosing one keeps the current
  section (`/vaccinations` → `/pets/<id>/vaccinations`), choosing Household returns to the household route.
- **Home**: single column — strip 2×2, Next appointments (4 rows), Calendar (compact), Needs attention,
  Recent journal. The "secondary cards hidden below 1200" rule does not apply on mobile; everything stacks.

## Lists as cards (the bulk of the work)

| Route | Card shows | Tap |
| --- | --- | --- |
| Vaccinations | pet · vaccine · given → next due · status badge | opens the actions sheet (Edit / Add dose) |
| Appointments | when · pet · clinic · purpose · status | opens the actions sheet |
| Health records | condition · diagnosed · vet · status | opens the record sheet |
| Journal | already a feed — tighten spacing only | edit sheet |
| Pets | avatar · name · species · status | opens the pet |

Dialogs become **bottom sheets**: full width, scrollable body, sticky primary action, safe-area padding.
Rows and actions are ≥44×44px.

## Files

New: `src/components/layout/MobileShell.tsx`, `MobileTabBar.tsx`, `ScopeSwitcher.tsx`,
`src/lib/hooks/useIsMobile.ts`, `src/routes/{vaccinations,appointments,records}/components/*Card.tsx`,
`e2e/mobile.spec.ts`.

Changed: `AppShell`/`router` (choose shell by breakpoint), `DashboardOverview` (stacking order),
`PageHead` (compact variant), dialog wrappers (sheet mode), `index.css`/tokens (tab-bar height, safe areas,
touch target), `e2e/README.md`.

## Phases

| Phase | Deliverable | Acceptance |
| --- | --- | --- |
| **P0 shell** | top bar, tab bar, pet dropdown, `useIsMobile` | at 390: band + rail absent, five tabs reachable, theme toggle works in one click, scope switch keeps the section, desktop unchanged at 1024+ |
| **P1 home** | stacked Home, strip 2×2, calendar compact | no horizontal scroll; order as above; strip readable at 360 |
| **P2 cards** | the three tables as cards + sheets | each list shows the same records as the desktop table (count parity), tap opens the sheet, 44px targets |
| **P3 audit** | 390×844 + 360×800, both themes, safe areas | zero horizontal overflow on every route, no clipped control, screenshots per route |

## Testing

- **Unit**: `useIsMobile` boundary at 767/768; scope-switch mapping for all five sections.
- **Playwright**: new `e2e/mobile.spec.ts` at 390×844 and 360×800, both themes — tab navigation, scope
  dropdown, cards render with count parity, Manage opens the sheet, deep link preserves scope, badge numbers
  scoped. **Desktop specs stay as they are** (they run at 1440 and must not be edited to accommodate mobile).
- **Gate**: same as desktop — typecheck, lint, format, unit, build + size, full Playwright serial.

## Risks

1. **Two shells diverging** → share everything except the frame: cards, badges, dialogs and derivations stay
   single-source; only the layout component differs.
2. **Card/table duplication** → each card takes the same view model the table row uses, so a new field shows
   up in both or neither.
3. **Desktop regressions** → the breakpoint is additive (`max-width: 767px` only); desktop classes untouched.
4. **Touch targets** → audit at P3 with measured rects, not eyeballing.
5. **Scope switch mapping** → one pure function with tests, not five conditionals in components.
6. **Bundle** → mobile shell adds code; keep the tab bar eager but the calendar/table cards lazy (they are
   already in lazy chunks).

## Out of scope

APK/Capacitor wrapping, PWA/service worker, push notifications, gestures, a tablet-specific design
(768–1023 keeps today's rail + band), and any change to the desktop composition.

## Definition of done

Every section usable at 360×800 with no horizontal scroll, ≥44px targets, both themes, the same records as
desktop, gates green, and a screenshot per route. The desktop app is byte-identical above 768px.

## P3 decisions on record (2026-12-04)

Recorded after the P3 audit (t27), the repair round (t31) and the review (t28). These are decisions, not
open items — they exist so a later audit reads them as intended behaviour instead of rediscovering them as
defects.

**D1 · Sheet scope: table-row dialogs only (t28 L-01).** `DialogSheetContent`
(`src/components/ui/dialog-sheet.tsx`) converts the dialogs that open from a table/card row and carry a
long form: vaccination actions + dose form, appointment actions + booking, the health-record form, and —
since the t33 repair — Add/Edit pet (`PetFormDialog`). Still centred dialogs: `OwnerFormDialog`,
`ResetHouseholdDialog`, `DeletePetDialog` and `CommandPalette` — measured to fit inside 360×800 (no control
outside the viewport, no internal scroll needed), so converting them would add surface without removing a
defect. Extending the sheet to them is a later pass, not a blocker.

**D2 · The Journal editor stays a right-side sheet on mobile (t28 M-03).** It is not a table-row dialog and
it is not converted: at 360 it is a usable 292.5×844 pane with 44 px controls and a scrolling body. The
decision is also recorded at the call site (`src/routes/journal/JournalPage.tsx`).

**D3 · iOS safe areas need `viewport-fit=cover` (t28 M-01).** `index.html` sets
`width=device-width, initial-scale=1.0, viewport-fit=cover`; without `viewport-fit` iOS Safari reports every
`env(safe-area-inset-*)` as 0 and the tokens below would be inert. **What CI proves and what it does not:**
headless Chromium is not a notched iPhone — it reports 0 insets, so the suite can only prove the *consumer*
side, by setting `--safe-top`/`--safe-bottom` and asserting the bars grow by exactly the inset
(`e2e/mobile.spec.ts`) and that the sheet's footer pads by `--safe-bottom`. The device side is covered by
the meta tag; no run in this repo claims a real-device measurement.

**D4 · Touch exception: the sample-data switch (t28 L-02).** Its track is 32×18.39 px, its `after:`
pseudo-element extends the hit relief to 54×32.4 px, the surrounding preference row is 94 px tall and the
row's label toggles the same control — WCAG 2.5.8 AA is met. The mobile touch audit therefore excludes
`[role="switch"]` by name, with the reason recorded at the component
(`src/components/ui/switch.tsx`) and in `e2e/mobile-touch.spec.ts`.

**D5 · The retired 360 px desktop-fallback test stays retired (t24/t31 F4).** One desktop spec was edited in
the P0 round: `e2e/shell.spec.ts` lost its "forced rail + scrollable band at 360" test, replaced by a
SUPERSESSION comment. The captain accepted it as plan-sanctioned (2026-12-04); its surviving intent — no
sideways page scroll at 360 — is asserted in `e2e/mobile.spec.ts` and `e2e/mobile-touch.spec.ts`. It must not
be restored.
