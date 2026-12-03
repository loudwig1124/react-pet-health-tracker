# t34 · Review round 2 — mobile layout against plan 13 (after the t33 repair)

| | |
| --- | --- |
| Task | t34 — second-round independent review of the mobile layout (`plan 13`) after the t33 repair |
| Verdict | **PASS — delivery-ready.** The one blocker from round 1 (B-01: the Add/Edit pet form clipped at 360×800) is fixed and independently re-measured: the form is now the P2 bottom sheet, full width, bottom-flush, with internal scroll, a sticky footer and a 44×44 Close at both phone sizes; the safe-area ceiling drops by exactly the injected inset. The two medium items (M-01 `viewport-fit=cover`, M-02 stale `e2e/README`) are fixed, and M-03/L-01/L-02 are now **decisions on record** in plan 13 §P3. Desktop at 1440/1024 is unchanged to the pixel-level anchors, no desktop spec was edited by the repair, the suite is 26 files / 155 tests, and the size gate passes on the current dist. **No open findings.** |
| Reviewed task | t33 (repair round 2), closing t28's findings on the t32-verified mobile layout. |
| Bytes bound | Last independent verifier: **t32 build 01:46:52** (frozen `/tmp/t32-dist-Iuh7YE`, manifest `0ba5a1ed…`). Repair gate: **t33 build 02:21:38**; current `dist/.vite/manifest.json` sha256 **`3b3f812c5809842da9d9be6e3270681b547e582a1bc869311c7a9010b6d24f7e`**; 39 reviewed files content-addressed in [`review-t34-bytes.json`](./review-t34-bytes.json). See §1. |
| Rule | **Review only:** no source, test, config or dependency file was changed; no git command was run. Writes are confined to `docs/build/evidence/` (this report, the byte manifest and the t34 probe harness/JSON). |

## 1 · Binding — the bytes this review judges

| Object | Identity |
| --- | --- |
| Last independent verifier | **t32, build 2026-12-04 01:46:52**; frozen `/tmp/t32-dist-Iuh7YE`; manifest sha256 `0ba5a1edbb2a6860f3e0d39e837d811efbf3eb1a94517594ef0339e588e73e6a`; gate **153/153** Playwright, 565 unit ([`t32-report.md`](./t32-report.md)) |
| Repair | **t33, build 2026-12-04 02:21:38**; the working `dist/` is that build; manifest sha256 `3b3f812c5809842da9d9be6e3270681b547e582a1bc869311c7a9010b6d24f7e` |
| Reviewed source | 39 files (mobile components, pages, cards, sheets, tokens, specs, plan 13) hashed with mtimes in [`review-t34-bytes.json`](./review-t34-bytes.json) |
| Repair file set | exactly `PetFormDialog.tsx`, `index.html`, `e2e/mobile-pets.spec.ts`, `e2e/README.md`, `docs/plan/13-mobile-layout.md`, plus comment-only `JournalPage.tsx` / `switch.tsx` — no other `src/**` or `e2e/**` change after the t32 build |
| Provenance, stated plainly | **No verifier task followed t33.** The full-suite **155/155** is the repair's own gate claim (no gate log/frozen copy was archived in `docs/build/evidence/`). This review therefore binds the repaired bytes by the t33 build timestamp + current-dist manifest + 39-file hashes, and independently re-executed the delta: the changed spec `e2e/mobile-pets.spec.ts` **5/5 passed** on this dist, `playwright --list` reports **155 tests in 26 files**, and the size gate re-runs green. The unchanged remainder of the suite rests on t32's verifier-bound 153/153. |

Independent reviewer evidence on the repaired build:
[`t34-probe.json`](./t34-probe.json) + `t34-probe.mjs` (desktop 1440/1024 anchors; pet form at
390/360 with the safe-area ceiling; desktop pet-form surface) and the targeted Playwright run above.
The reviewer did **not** run the full suite; no full-gate claim is made beyond the repair gate + the
targeted re-execution.

## 2 · Round-1 findings — closure

| ID | Round-1 severity | Status | Evidence on the repaired bytes |
| --- | --- | --- | --- |
| **B-01** Pet form clipped at 360 | blocker | **CLOSED** | `PetFormDialog.tsx:176` now renders `DialogSheetContent` (desktop branch still the exact `DialogContent`). Independent probe at **390**: sheet **390×832.75**, top 11.25, bottom **844**, `overflow-y: auto`, max-height 836, sticky footer 719→844, Close **44×44**, no centred dialog, **0** controls outside the viewport. At **360**: sheet **360×792**, top 8, bottom **800**, content 832 > client 791 so the body scrolls, sticky footer 675→800, Close **44×44**, **0** clipped controls. With `--safe-top: 20px` the sheet becomes **360×772** (top 28) — the ceiling consumes the inset exactly. Regression test `e2e/mobile-pets.spec.ts:194–324` (390 **and** 360, plus the Add-pet flow) passes 5/5 in the independent run. |
| **M-01** iOS safe-area mechanism | medium | **FIXED** | `index.html:8` now `width=device-width, initial-scale=1.0, viewport-fit=cover`; plan 13 **D3** records what CI proves (the consumer side — bar growth + sheet ceiling via injected insets) and explicitly does **not** claim a real-device measurement. The probe confirms the ceiling drop; the device side remains an honest limit (§7). |
| **M-02** stale `e2e/README.md` | medium | **FIXED** | `e2e/README.md:4–5` now **26 spec files / 155/155 tests, build 02:21:38, serial**; the mobile spec table rows (mobile-home/cards/pets/touch at `:63–66`) and the per-file counts (`:74–77`) are current; the stale “22-spec snapshot / mobile-home still being added” paragraph is gone. Independent `playwright --list`: **155 tests in 26 files**. |
| **M-03** Journal editor side sheet | medium | **DECISION ON RECORD** | Plan 13 **D2** states the Journal editor stays the right-side sheet; the decision is also at the call site (`JournalPage.tsx:568–573`). Accepted by the captain, so it is no longer an open finding. |
| **L-01** other modals not sheets | low | **DECISION ON RECORD** | Plan 13 **D1** records the sheet scope (table-row dialogs + Add/Edit pet); Owner/reset/delete/palette stay dialogs because they fit 360×800. |
| **L-02** sample-data switch | low | **DECISION ON RECORD** | Plan 13 **D4** + the comment in `switch.tsx:13–18`: 32×18.39 track, 54×32.4 hit relief, 94 px labelled row, WCAG 2.5.8 AA; the touch audit excludes `[role="switch"]` by name. |
| F4 · desktop-spec edit | accepted | **ACCEPTED, UNCHANGED** | Plan 13 **D5**; the only desktop-spec difference remains the captain-accepted `shell.spec.ts` supersession note; the repair edited no desktop spec (repair file set above). |

## 3 · Plan 13 criteria — judged again on the repaired build

| Criterion | Verdict | Evidence |
| --- | --- | --- |
| One additive breakpoint (`< 768`) | **PASS** | `useIsMobile.ts:13`, `AppShell.tsx:126–131`; probe 767 mobile / 768 desktop header 76. Repair touched neither. |
| Desktop unchanged at ≥768/1024/1440 | **PASS** | Independent probe at **1440**: header **76**, sidebar **280**, page head **100→156**, title **24/30 @600**, action right **1416**, table card **254**, topnav last link right **1058.6875**, overflow 0; at **1024**: header 76, sidebar **248**, head 100→156, action right **1000**, table **254**, nav last right **865.71875**, overflow 0. Identical to the t21/t32 pre-mobile references. |
| Tab bar, `aria-current`, scoped badges, scope dropdown | **PASS** | `MobileTabBar.tsx:72–116` (five tabs, one `aria-current`, lazy `NavAttentionBadge` reuse), `MobileShell.tsx:75–110`, `ScopeSwitcher.tsx:22–45` + 8 unit tests; unchanged by the repair and re-verified by t32's 44 walks (no source change after t32 except the pet form/meta/comments). |
| Home stack, strip at 360, compact calendar + day deep link | **PASS** | `DashboardOverview.tsx:295–329`, `HomeKpiStrip.tsx:106/131`, `HomeCalendarCard.tsx:51`, `AppointmentCalendar.tsx:71–79`; t32 measured order 563/912/1328/1535, strip 2×2, 6 dots, `/appointments?day=…`; no change in the repair. |
| Cards use the table view models; count parity | **PASS** | `VaccinationCards.tsx:32` ← `VaccinationsTableProps`, `AppointmentCards.tsx:72` ← `AppointmentTableProps`, `HealthRecordCards.tsx:73` ← `RecordsTableProps`, `PetsCards.tsx:36` over `PetTableRow`; pages pass the same arrays (`VaccinationsPage.tsx:403`, `AppointmentsPage.tsx:403/451`, `records/page.tsx:236`, `pets/page.tsx:254`); t32 counts 2/6/4; no change in the repair. |
| Sheets: bottom, full width, scroll, sticky action, safe area, 44 px | **PASS** | `dialog-sheet.tsx:28–65`; the five table dialogs plus **Add/Edit pet** now (`PetFormDialog.tsx:176`). Independent probe confirms the pet-form sheet geometry/scroll/footer/Close; `e2e/mobile-cards.spec.ts:242–247` covers the five; Journal is a recorded decision (D2). |
| 44 px targets | **PASS** | Component floors (`button.tsx:7`, `input.tsx:10`, `native-select.tsx:26`, `toggle.tsx:7`, `QuickLogBar.tsx:15`, `AppointmentCalendar.tsx:45–79`, `ProfilePage.tsx:417`, Home actions); pet-form Close measured **44×44**; the only exception is the recorded switch (D4). |
| Safe areas | **PASS (consumer side; device side stated)** | `index.html:8` `viewport-fit=cover`; `tokens.css:112–113`, `index.css:133–140`, `dialog-sheet.tsx:37`; probe: `--safe-top: 20px` lowers the pet-form ceiling from 792 to 772 and moves the close from 21 to 41; plan D3 states plainly that headless Chromium cannot prove a notched device. |
| Hygiene: no dead code, no new dependency, budget, no skips, assertions listed | **PASS** | Repair file set is 7 files only (above); `pnpm lint` **0 errors / 8 pre-existing warnings** (independent); `format:check` **294 files** clean; `package.json` (Dec 2) / `pnpm-lock` (Nov 25) unchanged, 17 deps; `pnpm size` re-run on the current dist: first load **187.5/200**, CSS **17.6/35**, all JS **348.2/87**, gate PASSED; `playwright --list` 155 tests/26 files; grep 0 `.only`/`.skip`/`.fixme`; changed assertions listed (t33: two new tests only, no existing values changed). |
| Honesty: what is not covered | **REPORTED** | §7. |

## 4 · Independent desktop pin (reviewer's own measurement, repaired build)

| Anchor | 1440 | 1024 | Pre-mobile reference | Δ |
| --- | --- | --- | --- | --- |
| Header / band | **76** | **76** | 76 | 0 |
| Sidebar | **280** | **248** | 280 / 248 | 0 |
| Page head | **100→156** | **100→156** | 100→156 | 0 |
| Title / meta | **24/30 @600** one-line meta | same | same | 0 |
| Action right | **1416** | **1000** | 1416 / 1000 | 0 |
| Vaccinations table card top | **254** | **254** | 254 | 0 |
| Topnav last link right | **1058.6875** | **865.71875** | 1058.6875 / 865.71875 | 0 |
| Document overflow | 0 | 0 | 0 | 0 |

Desktop pet form: no `[data-sheet="bottom"]`; the centred `dialog-content` is **512×442** at both
1440 and 1024 (top 229/163, bottom 671/605) — the committed desktop dialog, inside the viewport. No
desktop spec was edited by the repair (repair file set in §1); the only desktop-spec difference from
the pre-mobile tree remains the captain-accepted `shell.spec.ts` supersession (D5).

## 5 · Decisions on record (accepted, not defects)

Plan 13 §P3 records **D1** (sheet scope), **D2** (Journal side sheet stays), **D3**
(`viewport-fit=cover`; CI proves the consumer side only), **D4** (sample-data switch WCAG 2.5.8 AA)
and **D5** (the retired 360 px desktop test stays retired). Each is reflected at the relevant call
site (`JournalPage.tsx:568–573`, `switch.tsx:13–18`, `shell.spec.ts:425–438`). The reviewer accepts
these as sanctioned scope, so they are not findings in round 2.

## 6 · Findings

**None.** Round 1's blocker and both medium items are closed; the remaining round-1 items are
accepted decisions on record. No new defect was found in the repair: the pet form is the intended P2
sheet at both phone sizes and the committed desktop dialog above 768; the viewport meta change is
correct and documented; the README now matches the suite; and the desktop anchors are byte-level
unchanged (Δ0 on every measured anchor).

## 7 · What this review does NOT cover (honest limits)

- **Chromium only.** Playwright Chromium 159 at synthetic viewports; **no Firefox, Safari or WebKit**.
  iOS Safari specifics are unproven: `env(safe-area-inset-*)` on a real notched device, `100svh` with
  the dynamic toolbar, the on-screen keyboard/visual viewport, momentum scroll, overscroll and native
  date/time inputs. D3 states this limitation explicitly: the suite proves the consumer side of the
  safe-area tokens, not a notched device.
- **No real devices.** No iPhone/Android hardware; safe areas are emulated by injecting CSS variables;
  no real touch sampling/gestures (Playwright mouse), no device-pixel-ratio/zoom, no OS text scaling.
- **No PWA/install/offline.** Out of plan 13 scope (no service worker, APK/Capacitor or push); none is
  claimed.
- **No tablet redesign.** 768–1023 intentionally keeps the desktop rail/band; the boundary is verified,
  the tablet experience is not separately designed.
- **No small-height / landscape / 320 px audits.** The supported floors exercised are 390×844 and
  360×800; no screen-reader/VoiceOver/TalkBack pass, no keyboard-only mobile pass beyond the specs, no
  low-end-device performance measurement (the perf spec runs the desktop frame).
- **No full-suite re-run by the reviewer.** The changed spec was re-executed (5/5) and `--list` confirms
  155/26; the full 155/155 is the t33 repair gate's claim (no archived log/frozen copy), with the
  unchanged remainder resting on t32's verifier-bound 153/153.
- **Local preview only.** No hosted deployment/network path was exercised.

## 8 · Done?

- [x] Bytes bound: t32 verifier build + t33 repair build, current-dist manifest sha256 and 39-file hash
      manifest; the absence of a verifier task after t33 and of its gate logs is stated plainly (§1)
- [x] Plan 13 judged criterion by criterion on the repaired build: breakpoint additive, tab bar + scope
      dropdown, Home stacking, card lists/count parity, sheets, 44 px, safe areas (§3)
- [x] Desktop-unchanged independently checked at 1440/1024 (Δ0 anchors, desktop pet-form dialog) and no
      desktop spec edited by the repair (§4; D5 accepted from t24)
- [x] Round-1 findings closed or accepted on record (§2); no open findings (§6)
- [x] Honest limits stated: Chromium-only, no real devices, iOS Safari device side unproven, no
      PWA/install, no tablet redesign, no small-height/landscape/320, no screen-reader/low-end perf (§7)
- [x] Reviewer implemented nothing and ran no git command
