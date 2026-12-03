# t28 · Review — mobile layout against plan 13

| | |
| --- | --- |
| Task | t28 — independent review of the mobile layout (`plan 13`) on the bytes the verifier bound |
| Verdict | **NEEDS REVISION — not delivery-ready.** The frame, Home stack, card lists, count parity, table-flow bottom sheets, 44 px audit and desktop pin are all met and independently confirmed. One **blocker** remains: `PetFormDialog` (Add/Edit pet on `/pets` and the pet detail) is still a centred dialog and is **835.8 px tall at 360×800** — it does not fit the viewport, has no internal scroll (`overflow-y: visible`, `max-height: none`), and clips its Close control (9.9 px off-screen), title (1.9 px) and footer (17.9 px below the screen). Plan 13's P3 “no clipped control at 360×800” and its “dialogs become bottom sheets” are not met for the Pets flows. Two medium gaps (iOS `viewport-fit=cover`, stale `e2e/README`) and two low completed/exception items are listed in §4. |
| Reviewed task | t24 (P0 shell), plus the mobile phases t25 (Home), t26 (cards/sheets), t29/t30 (calendar pointers), t31 (repairs) and t32 (verification). |
| Bytes bound | Verifier build **t32, 2026-12-04 01:46:52**, frozen `/tmp/t32-dist-Iuh7YE`, `dist/.vite/manifest.json` sha256 **`0ba5a1edbb2a6860f3e0d39e837d811efbf3eb1a94517594ef0339e588e73e6a`**; the current `dist/` manifest is byte-identical. No `src/**` or `e2e/**` write after the build (only the verifier's own t27 harness cleanup in evidence). 45 reviewed source/spec files are content-addressed in [`review-t28-bytes.json`](./review-t28-bytes.json). See §1. |
| Rule | **Review only:** no source, test, config or dependency file was changed; no git command was run. Writes are confined to `docs/build/evidence/` (this report, the byte manifest and the three probe harnesses/JSONs). |

## 1 · Binding — which bytes this review judges

The verifier's t32 report records the build timestamp and the frozen copy; this review hashes both
that frozen build and the source it was built from:

| Object | Identity |
| --- | --- |
| Verifier build | t32, **2026-12-04 01:46:52** (local); [`t32-report.md`](./t32-report.md) |
| Frozen rendered bytes | `/tmp/t32-dist-Iuh7YE`, `manifest.json` sha256 `0ba5a1edbb2a6860f3e0d39e837d811efbf3eb1a94517594ef0339e588e73e6a` (still present) |
| Working `dist/` | same manifest sha256 `0ba5a1ed…` — the working build is the verified build |
| Current source | 45 files hashed in [`review-t28-bytes.json`](./review-t28-bytes.json) (mobile components, pages, cards, sheets, tokens, specs, unit tests) |
| Post-build writes | none under `src/**` or `e2e/**`; only `docs/build/evidence/t27-verify.mjs` / `t27-touch-probe.mjs` (verifier harness cleanup, 01:52) and this review's probe files |
| Verifier gate | typecheck 0; lint 0 errors / 8 pre-existing `docs/design` warnings; format 294 files; unit **75 files / 565 tests**; build **187.5/200 kB**, CSS 17.6/35, all JS 348.2 kB/87; Playwright **153/153** serial, 0 skipped — [`t32-report.md`](./t32-report.md):54–63 |

The review's own rendered evidence is three read-only probes against the **same frozen `dist`**
(served from a local static server, demo household seeded through the shipped first-run takeover):
[`t28-probe.json`](./t28-probe.json) (desktop 1440/1024, mobile 390/360, Home order/strip/calendar
deep link, 767/768), [`t28-probe-extra.json`](./t28-probe-extra.json) (frozen-band pin, Journal
sheet, 390 pet form, sample switch) and [`t28-probe-forms.json`](./t28-probe-forms.json) (pet form at
360/390, owner/delete dialogs at 360). Harnesses: `t28-probe.mjs`, `t28-probe-extra.mjs`,
`t28-probe-forms.mjs`. The suite was **not** re-run by the reviewer — the gate above is the verifier's
`153/153`; the probes are the independent check.

## 2 · Plan 13 criteria — judged one by one

| # | Criterion | Verdict | Evidence (file:line / measured) |
| --- | --- | --- | --- |
| 1 | **One breakpoint, additive (`< 768` only)** | **PASS** | `useIsMobile.ts:13` `MOBILE_MEDIA_QUERY = '(max-width: 767px)'`; `useSyncExternalStore` at `:42–43`; `AppShell.tsx:126–131` chooses `MobileShell` below 768, desktop JSX is unchanged from `:134`. Independent probe: at **767** band/rail 0, top bar + tab bar 1; at **768** header 1 (height **76**), mobile bars 0. Every mobile rule is behind `max-[767px]` / `useIsMobile()` — e.g. `PageToolbar.tsx:81/95/107`, `AppointmentCalendar.tsx:45–79`, `DashboardOverview.tsx:327`. |
| 2 | **Desktop unchanged at ≥768/1024/1440** | **PASS** | Independent probe at **1440**: header **76**, sidebar **280**, page head **100→156**, title **24/30 @600**, meta **138→156 one line**, action **1416** right, table-card top **254**, doc overflow **0**; at **1024**: header 76, sidebar **248**, head 100→156, action right **1000**, table **254**. Home row 1 **324→604 (280.0 both)**. Matches the pre-mobile t21/t32 references exactly (`t32-report.md`:32–47). Frozen band: topnav last link right **1058.6875**, header 76 (`t28-probe-extra.json`), matching the pin. |
| 3 | **Tab bar: five destinations, icon + label, one `aria-current`, scoped badges reused** | **PASS** | `MobileTabBar.tsx:72–74` nav, `:86–88` five `mobile-tab-<section>` links with `aria-current="page"`, `:24–25` lazy `NavAttentionBadge` reuse (same component as the band), labels `:116`; badge parity measured by t32 (household 6/2, pet 3/1 — `t32-report.md`:28). Independent probe: 5 tabs, exactly one `aria-current` (Home), labels Home/Appointments/Vaccinations/Health Records/Journal. |
| 4 | **Top bar: scope dropdown with status dot, theme toggle, avatar** | **PASS** | `MobileShell.tsx:75–76` top bar, `:84` `ScopeSwitcher`, `:93` theme toggle, `:97–110` profile/avatar; `ScopeSwitcher.tsx:78–79` rows ≥44 px; `t32-report.md`:28 (scope switch keeps the section, Back returns, one-click theme). |
| 5 | **Scope-switch mapping is one tested function for all five sections** | **PASS** | `ScopeSwitcher.tsx:22–45` `scopeSwitchHref(pathname, petId)` pure; unit `scope-switcher.test.ts` (8 tests) covers all five sections both directions, Home→pet overview, section-less pages, idempotence and trailing slash (`:11–35` etc.). |
| 6 | **Home: single column in the plan order; strip 2×2; compact calendar with dots and day deep link** | **PASS** | `DashboardOverview.tsx:295–312` (row 1 Next appointments → calendar, row 2 attention → journal; `SecondarySlot` `:325–329` becomes `flex` at `max-[767px]`); `HomeKpiStrip.tsx:131` `grid-cols-2` at phone widths, caption wrap `:106`; `HomeCalendarCard.tsx:51` phone padding; `AppointmentCalendar.tsx:71–79` 44 px compact day/arrow arms. Independent probe at **390/360**: tops **563 → 912 → 1328 → 1688** (strictly below each other), strip **2×2** (178/163 px cells, rows 305/421), **6 dots**, day click → **`/appointments?day=2026-12-06`**, title “Appointments”, chip “06 Dec 2026”; no document overflow. |
| 7 | **List cards use the table view models; count parity** | **PASS** | `VaccinationCards.tsx:22/32` takes `VaccinationsTableProps` and the same `filteredViews` (`VaccinationsPage.tsx:403–415`); `AppointmentCards.tsx:21/72` takes `AppointmentTableProps` / same `visible` (`AppointmentsPage.tsx:403–415`, calendar branch `:451–463`); `HealthRecordCards.tsx:12/73` takes `RecordsTableProps` / same `filteredRows` (`records/page.tsx:236–248`); `PetsCards.tsx:36` uses the same `PetTableRow` / `PetTableQuery` from `lib/pets-table` (`pets/page.tsx:254–266`). Count parity t32: desktop rows 2/6/4 = mobile cards 2/6/4 (`t32-report.md`:30); filtered parity in `e2e/mobile-cards.spec.ts:330–336`. |
| 8 | **Table-flow dialogs become bottom sheets: full width, scrollable, sticky action, safe-area, 44 px** | **PASS (table flows only)** | `dialog-sheet.tsx:28–44` sheet classes (max-height `100svh − safe-top − 8`, `overflow-y-auto`, sticky `DialogFooter`, `--safe-bottom` footer padding, 44 px controls), `:46–65` desktop branch renders the exact `DialogContent`; wired into the five table dialogs (`HealthRecordDialog.tsx:123`, `VaccinationActionsDialog`, `VaccinationDialog`, `AppointmentActionsDialog`, `BookingDialog`). `e2e/mobile-cards.spec.ts:242–247` asserts `data-sheet="bottom"`, full-width box, sticky footer y unchanged after scroll, all controls ≥44. **Journal and the Pets/owner/reset/confirm modals are exceptions — findings M-03/L-01 below.** |
| 9 | **44 px targets** | **PASS (audited surfaces)** | Component-level `max-[767px]:min-h-11` floors: `button.tsx:7/28/30/32–33`, `input.tsx:10`, `native-select.tsx:26`, `toggle.tsx:7/16–18`, `QuickLogBar.tsx:15/40/79`, `AppointmentCalendar.tsx:45–79`, `ProfilePage.tsx:417`, Home actions (`DashboardOverview.tsx:121/218`, `HomeCalendarCard.tsx:59`, `NextAppointmentsCard.tsx:37/53`). t32 measured every content-pane control ≥44 and every converted-sheet control 44 (`t32-report.md`:13–15, 51). One documented exception below (L-02). |
| 10 | **Safe areas** | **PARTIAL — finding M-01** | Tokens `tokens.css:112–113` (`env(safe-area-inset-*)`), bars `index.css:133–140`, sheet footer `dialog-sheet.tsx:37`; `e2e/mobile.spec.ts:546–604` measures 52/56 → 99/90 after *injecting* 47/34 px into the CSS variables. But `index.html:8` has `content="width=device-width, initial-scale=1.0"` **without `viewport-fit=cover`** — on iOS Safari `env(safe-area-inset-*)` resolves to `0` without it, so the emulated experiment does not prove the real mechanism. |
| 11 | **Hygiene: no dead code, no new dependency, budget, no skips, assertions listed** | **PASS with one doc gap** | `package.json` (mtime 2026-12-02 15:04) and `pnpm-lock.yaml` (Nov 25) predate the mobile work; 17 deps, no new package. Build 187.5/200 kB, CSS 17.6/35, all JS 348.2/87 (`t32-report.md`:62). `pnpm lint` (independent) **0 errors / 8 pre-existing warnings**; format 294 files clean; grep over `e2e/*.spec.ts` and `src/**/*.test.*` → **0** `.only`/`.skip`/`.fixme`. Changed assertions are listed in t24/t25/t26/t31 outputs and `t32-report.md`:67–71. The plan's Files list includes `e2e/README.md` (`plan 13:65`), but it still says **22 spec files / 125 tests at 23:32:18** and “mobile-home is being added” (`e2e/README.md:4–5,69–71`) — finding M-02. |
| 12 | **Desktop specs untouched** | **PASS with one captain-accepted exception** | Only `e2e/shell.spec.ts` differs from the pre-mobile tree: the retired 360 px desktop-fallback test was removed and replaced by the captain's DECISION ON RECORD (`shell.spec.ts:425–438`; t32 `:18,:47,:69`); no desktop assertion values changed and the file's remaining tests pass. Every other desktop spec's mtime predates the mobile phases. This is the accepted F4 supersession, not a new defect — but it does mean the literal “no desktop spec was edited” is not met. |
| 13 | **Honesty: what is not covered** | **REPORTED** | §6. |

## 3 · Independent desktop pin (reviewer's own measurement)

Measured on the frozen t32 build through the review probes (no verifier harness reuse):

| Anchor | 1440 | 1024 | Pre-mobile reference | Δ |
| --- | --- | --- | --- | --- |
| Band/header height | **76** | **76** | 76 | 0 |
| Sidebar width | **280** | **248** | 280 / 248 | 0 |
| Page head box | **100→156** | **100→156** | 100→156 | 0 |
| Title / meta | **24/30 @600** / **138→156, one line** | same | same | 0 |
| Action right | **1416** | **1000** | 1416 / 1000 | 0 |
| Vaccinations table card top | **254** | **254** | 254 | 0 |
| Home row 1 (Next appointments / Calendar) | **280.0 / 280.0** | — | 280/280 | 0 |
| Topnav last link right | **1058.6875** | — | 1058.6875 | 0 |
| Document overflow | 0 | 0 | 0 | 0 |

The only desktop-spec edit is the captain-accepted `shell.spec.ts` supersession note (§2 #12).
Independent 767/768: 767 → mobile frame (band/rail 0, bars 1); 768 → desktop frame (header 1, bars 0,
header **76**).

## 4 · Findings

| ID | Severity | File:line | Problem | Required fix |
| --- | --- | --- | --- | --- |
| **B-01** | **blocker** | `src/components/app/PetFormDialog.tsx:176`; wrapper `src/components/ui/dialog.tsx:64` | `PetFormDialog` is still a centred `DialogContent` with no max-height/scroll (`dialog.tsx:64` has `max-w-[calc(100%-2rem)]` but no `max-h`/`overflow`). At **360×800** the dialog renders **835.75 px tall** (top **−17.875**, bottom **817.875**), `overflow-y: visible`, `max-height: none`, `scrollHeight === clientHeight`; the Close control is **9.9 px off-screen**, the title **1.9 px clipped**, the footer **17.9 px below** the viewport. Plan 13's P3 “no clipped control at 360×800” and “Dialogs become bottom sheets” fail for Add/Edit pet (`pets/page.tsx:278`, `pets.$petId/page.tsx:324`, `AddPetDialog.tsx:24`). The t32 audit never opened this dialog at 360 (`e2e/mobile-pets.spec.ts:176–177` only asserts it is visible and prefilled). | Render `PetFormDialog` through `DialogSheetContent` (the P2 bottom sheet: `max-height: 100svh − safe-top − 8`, internal scroll, sticky footer, `--safe-bottom` padding) like the five converted dialogs — or add a `max-[767px]` max-height + `overflow-y-auto` + sticky footer arm and re-audit Add/Edit pet at 360×800 and 390×844. |
| **M-01** | medium | `index.html:8` | The viewport meta has no `viewport-fit=cover`. Without it, iOS Safari resolves `env(safe-area-inset-top/bottom)` to `0`, so the `--safe-top/--safe-bottom` tokens (`tokens.css:112–113`) and the bar padding rules (`index.css:133–140`, `dialog-sheet.tsx:37`) do not produce the designed inset padding on a notched iPhone. The verifier's evidence cannot catch this: `e2e/mobile.spec.ts:577–586` **injects** `--safe-top:47px` / `--safe-bottom:34px` directly into the document instead of exercising the environment. | Add `viewport-fit=cover` to the viewport meta and verify the bars/sheets on iOS Safari (or a WebKit viewport emulation); if edge-to-edge is not intended, document that the safe-area tokens are inert on iOS and the browser's own insetting is relied on. |
| **M-02** | medium | `e2e/README.md:4–5,61,69–71` | The suite README is stale: it still claims **22 spec files / 125 tests at build 23:32:18** and says `mobile-home.spec.ts` is still being added, while the verified tree has **26 spec files / 153 tests at 01:46:52**, including `mobile-home` (7), `mobile-cards` (16), `mobile-pets` (3), `mobile-touch` (2). Plan 13 lists `e2e/README.md` as a changed file (`plan 13:65`). | Refresh the header count/gate build and the spec table with the five mobile specs (and their 153-test count) before the owner's delivery commit — docs-only. |
| **M-03** | medium | `src/routes/journal/JournalPage.tsx:568–582` | The Journal editor is the pre-existing right **side** Sheet (`side="right"`, 75 % width by the base `sheet.tsx:65` rule), not the plan's full-width bottom sheet with sticky action and safe-area padding. Measured at 390×844: sheet **292.5 × 844** at `left 97.5`, `data-side="right"`, no `data-sheet="bottom"`, `padding-bottom: 0`; the Save button and textarea are 44/64 px and the body scrolls, so it is usable. t32 records this as “F5 recorded deviation” (`t32-report.md`:19) but no owner decision is on record (unlike F4), and it is outside the converted-sheet touch audit. | Convert the Journal editor to the `DialogSheetContent` mobile treatment (or at minimum full-width bottom sheet + safe-area padding) and add it to the sheet audit; if the owner accepts the existing side Sheet as the intended mobile editor, record that decision in plan 13/t32 like F4. |
| **L-01** | low | `src/components/app/OwnerFormDialog.tsx:37`, `ResetHouseholdDialog.tsx:32`, `DeletePetDialog.tsx:58`, `CommandPalette.tsx:158–161` | Plan 13's “Dialogs become bottom sheets” was applied to the five table dialogs only; these modals remain centred dialogs / the palette's top-anchored scroll panel. Independent measurement at 360: owner form **594 px** and delete confirm **291 px** fit without clipping; the palette has its own `max-h`/scroll (`:209`), so no functional defect was found, only an unrecorded scope decision. | Record the intended scope in plan 13/t32 (table-row sheets only) or extend `DialogSheetContent` to the remaining modals in a later pass; no blocker found in this review. |
| **L-02** | low | `src/components/ui/switch.tsx:17`; `ProfilePage.tsx:331` | The Sample-data switch track is **32 × 18.39** with a 54 × 32.4 pseudo hit relief inside a 326 × 94.4 row — the only content-pane control under 44. The WCAG 2.5.8-AA rationale (t32 `:51`) is sound and the pitch is documented, but no owner acceptance is on record. | Record the accepted exception (like F4) or give the switch a 44 px mobile hit box; WCAG AA is met either way. |

## 5 · Accepted exceptions (not new defects)

- **F4 — one desktop spec edited.** `e2e/shell.spec.ts:425–438` removes the retired 360 px desktop-fallback test and carries the captain's DECISION ON RECORD (2026-12-04, t31); no assertion values changed; its intent is asserted in `e2e/mobile.spec.ts`. The literal “no desktop spec was edited” in the task contract is therefore not met — by captain decision.
- **Shell skip link** remains 120×36 off-screen until focused (`MobileShell.tsx:62–70`) — keyboard affordance outside the content pane, not a touch target.
- **Health-records card fields:** plan 13's card row names “status”, but `HealthRecord` has no status field and the desktop table has no status column; the card mirrors the table's actual fields (`HealthRecordCards.tsx:28–68`). Plan wording, not an implementation defect.

## 6 · What this review does NOT cover (honest limits)

- **Chromium only.** The verifier and this review use Playwright Chromium 159 (desktop engine) at synthetic viewports; **no Firefox, no Safari, no WebKit**. iOS Safari specifics are therefore unproven, and M-01 is a concrete reason to check them: `viewport-fit=cover` / `env()` behaviour, `100svh`, the dynamic toolbar, the on-screen keyboard/visual viewport, momentum scrolling, overscroll and native date/time input presentation.
- **No real devices.** No iPhone/Android hardware, no notch/home-indicator hardware; safe areas are emulated by injecting CSS variables (`e2e/mobile.spec.ts:577–586`), not by a device. No real touch sampling/gesture behaviour (Playwright mouse; no touch context), no device-pixel-ratio/zoom, no OS text scaling.
- **No PWA/install/offline.** Out of scope in plan 13 (no service worker, no APK/Capacitor, no push); none is claimed.
- **No tablet redesign.** 768–1023 intentionally keeps the desktop rail/band (plan 13 out-of-scope); the boundary is verified, the tablet experience is not separately designed.
- **No small-height / landscape / 320 px** audits; the supported floors exercised are 390×844 and 360×800 (plus 1440/1024 desktop). No screen-reader/VoiceOver/TalkBack pass, no keyboard-only mobile pass beyond the existing specs, no low-end-device performance measurement (the perf spec runs the desktop frame).
- **No real network / hosted copy.** Local `vite`/static preview only.

## 7 · Done?

- [x] Bytes bound: t32 build 01:46:52 + frozen manifest sha256 + 45-file source manifest ([`review-t28-bytes.json`](./review-t28-bytes.json)); no `src`/`e2e` write after the build (§1)
- [x] Plan 13 judged criterion by criterion: breakpoint additive, tab bar/scope dropdown, Home stack, cards/count parity, sheets, 44 px, safe areas (§2)
- [x] Desktop unchanged independently checked at 1440/1024 and the 767/768 boundary (§3); one captain-accepted desktop-spec edit disclosed
- [x] Every defect reported with id, severity, file, line, problem, required fix (§4)
- [x] Verdict **needs_revision** — B-01 is delivery-blocking; M-01/M-02 are required before delivery; M-03/L-01/L-02 need a decision or a later pass
- [x] Honest limits stated: Chromium-only, no real devices, no iOS Safari, no PWA/install (§6)
- [x] Reviewer implemented nothing and ran no git command
