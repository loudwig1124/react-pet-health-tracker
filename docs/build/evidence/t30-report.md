# t30 · Re-verification — calendar month navigation after the pointer fix (t29)

| | |
| --- | --- |
| Task | t30 — Re-verify calendar month navigation (pointer + keyboard) after t29 closed t21's blocker |
| Verdict | **PASS** — on fresh bytes, real mouse clicks now advance/return the month on **both** surfaces (Home's compact calendar and `/appointments?view=calendar`) in **both themes**, with `elementFromPoint` resolving to the arrow **button** (not the caption), keyboard Enter still working, and no visual change: the compact Home calendar closeup and the Appointments calendar card are **pixel-identical (0/0)** to their pre-fix frames. The t29 regression test is present and passed in the full suite. |
| Snapshot | Gate build **23:19:40** (t29 fix in; frozen copy `/tmp/t30-dist-9U6P23` used for all rendered evidence). Mobile work (t24) continued to edit `src/components/layout/AppShell.tsx` (23:24, 23:29) and rebuilt `dist` at 23:29:13, after the gate build — out of t30's scope; the calendar evidence is bound to the frozen build. |
| Harness | [`t30-verify.mjs`](./t30-verify.mjs) — 84/84 checks across both surfaces, both themes and 1024. Raw: [`t30-calendar-nav.json`](./t30-calendar-nav.json), [`t30-pixels.json`](./t30-pixels.json); run log [`t30-verify-run.log`](./t30-verify-run.log). |
| Rule | No git commands were run; the verifier wrote only `docs/build/shots/t30-*` and `docs/build/evidence/t30-*`; no app-code edits. |

## 1 · Pointer navigation (real mouse clicks, both themes)

`elementFromPoint` at the centre of **both** arrows returns `BUTTON` with the arrow's `aria-label` on every surface/theme (`isButton: true`); a real `page.mouse.click` at the same coordinates moves the month and the caption text:

| Surface / theme | Sequence driven by real pointer clicks | Captions seen |
| --- | --- | --- |
| **Home, compact (1440 light)** | `2026-12-01 → 2027-01-01 → 2026-12-01 → 2026-11-01 → 2026-12-01` | December 2026 → January 2027 → December 2026 → November 2026 → December 2026 |
| **Home, compact (1440 dark)** | same sequence | same captions |
| **Appointments (1440 light)** | same sequence | same captions |
| **Appointments (1440 dark)** | same sequence | same captions |
| **Appointments (1024 light)** | next → start → previous → start | same captions |

- Hits: `next` = `BUTTON` / “Go to the Next Month”, `prev` = `BUTTON` / “Go to the Previous Month” on all five audited states (previously the caption/panel intercepted them — t21's blocker).
- **Keyboard still works:** focus + Enter advances and returns the month on both Home and Appointments (light), in each audit.

## 2 · Geometry — no visual change

| Surface | Now | Pre-fix reference (t29 / t15 / t21) | Δ |
| --- | --- | --- | --- |
| Home compact arrows (1-pet/no-data fixture) | next x=1371, y=367, 28×28; prev x=1048.4, y=367, 28×28; nav h=28 | t29: same rects, 28×28, nav 28 | **0** |
| Home compact card | 280 px high | t20/t21: 280 | 0 |
| Appointments arrows (1440) | next x=559, y=251, 32×32; prev x=317, y=251, 32×32; nav h=36 | t29: same rects, 32×32, nav 36 | **0** |
| Appointments calendar card | 300 × 311.5 at (304, 236) | t15: same | 0 |
| 1024 Appointments | arrows x=285/955, y=251, 32×32; nav h=36; caption centre 0 | t29 1024: nav 36, centred | 0 |
| Caption centring | 0.0 px on both surfaces and both densities | t29: 0.0 | 0 |

- The demo Home frame sits 2 px lower than the t29 fixture because the demo calendar shows the count chip (`h-5` = 20 px) while the t29 fixture has no chip (title-only header); the pinned t29-fixture phase confirms the exact pre-fix y=367. No layout regression.
- **Pixel proof:** the Home compact calendar closeup with the t21 fixture is **pixel-identical** to the pre-fix `t21-home-calendar-1440.png` (mean 0, max 0, bbox none), and the Appointments calendar card region is **pixel-identical** to the pre-fix `t15-appointments-calendar-after-1440.png` (mean 0, max 0). A comparison against t29's own frame differs only in transient interaction state (focus/hover ring on the arrow) in that capture — neutral stills remove it. [`t30-pixels.json`](./t30-pixels.json).

## 3 · Gate table (build 23:19:40, fresh bytes)

| Step | Command | Result | Numbers |
| --- | --- | --- | --- |
| Typecheck | `pnpm typecheck` | **PASS** (exit 0) | 0 errors |
| Lint | `pnpm lint` | **PASS** (exit 0) | 0 errors, 8 pre-existing docs/design warnings (337 files) |
| Format | `pnpm format:check` | **PASS** (exit 0) | 282 files clean |
| Unit (`--maxWorkers=2`) | `pnpm exec vitest run --maxWorkers=2` | **PASS** (exit 0) | **71 files / 552 tests**, 0 failed (40 s) |
| Build + size gate | `pnpm build` | **PASS** (exit 0) | first load **187.4 / 200.0 kB**, CSS **17.1 / 35.0 kB**, all JS 344.9 kB gzip / 85 files |
| Playwright (serial) | `PW_PORT=4591 pnpm exec playwright test --workers=1` | **PASS** (exit 0, 5.0 min) | **124/124 passed**, 0 failed, 0 skipped; includes the new `e2e/mobile.spec.ts:734` “calendar month arrows take real pointer input on Home and Appointments” ✓; perf LCP 276 ms, 320 DOM nodes, no long tasks. |

Logs: [`t30-gate-summary.txt`](./t30-gate-summary.txt), [`t30-typecheck.log`](./t30-typecheck.log), [`t30-lint.log`](./t30-lint.log), [`t30-format.log`](./t30-format.log), [`t30-vitest.log`](./t30-vitest.log), [`t30-build.log`](./t30-build.log), [`t30-playwright.log`](./t30-playwright.log).

## 4 · Regression test

`e2e/mobile.spec.ts:734` — **“calendar month arrows take real pointer input on Home and Appointments”** (present and passing in the serial full suite, line 48 of the gate log). It would catch the original defect in three independent ways:

1. `elementFromPoint` at each arrow's centre is resolved through `target.closest('button')?.aria-label` and asserted to equal the arrow label. With the caption/month panel intercepting, that returns `null` (no button ancestor) → immediate failure.
2. It performs **real mouse clicks** at the arrow centres and asserts `data-month` advances (`CalendarMonthKey(1)`), returns, and reaches the previous month, on both Home and `/appointments?view=calendar` — a pointer-dead button leaves `data-month` unchanged and fails the assertion.
3. It pins the exact pre-fix geometry (compact 28×28 at x=1048.4375/1371 y=367, nav 28; default 32×32 at x=317/559 y=251, nav 36), the caption centre offset, keyboard Enter, and the 1024 layout — so an accidental layout change also fails.

## 5 · Changed assertions (t29's list)

- `src/components/app/AppointmentCalendar.tsx` — two class strings only: `z-10` added to `nav` in **both** `CLASS_NAMES` and `COMPACT_CLASS_NAMES` (stacking context above the month panel), and `pointer-events-none` on the `chevron` class so the hit test lands on the button itself. No other class, size or spacing change.
- New `e2e/mobile.spec.ts` test (above) adds the pointer/hit-test/keyboard/geometry assertions; no existing assertion values changed.
- Grep over `e2e/` and `src/`: **no `.only`, `.skip` or `.fixme`**. No git commands; verifier wrote only `docs/build/shots/t30-*` and `docs/build/evidence/t30-*`.

## 6 · Screenshots (fresh, exact viewports)

| State | File |
| --- | --- |
| Home compact calendar — light (arrows) | [`t30-home-calendar-1440-light.png`](../shots/t30-home-calendar-1440-light.png) |
| Home compact calendar — dark | [`t30-home-calendar-1440-dark.png`](../shots/t30-home-calendar-1440-dark.png) |
| Home page 1440 light | [`t30-home-1440-light.png`](../shots/t30-home-1440-light.png) |
| Appointments calendar — 1440 light | [`t30-appointments-calendar-1440-light.png`](../shots/t30-appointments-calendar-1440-light.png) |
| Appointments calendar — 1440 dark | [`t30-appointments-calendar-1440-dark.png`](../shots/t30-appointments-calendar-1440-dark.png) |
| Appointments calendar — 1024 light | [`t30-appointments-calendar-1024-light.png`](../shots/t30-appointments-calendar-1024-light.png) |
| Home at the t29 fixture (geometry parity) | [`t30-home-t29fixture-1440.png`](../shots/t30-home-t29fixture-1440.png) |
| Appointments at the t29 fixture | [`t30-appointments-t29fixture-1440.png`](../shots/t30-appointments-t29fixture-1440.png) |
| Home compact closeup (t21 fixture, pixel parity) | [`t30-home-calendar-fixture-1440.png`](../shots/t30-home-calendar-fixture-1440.png) |

## 7 · Notes

- **Mobile churn:** t24 (mobile shell) changed `AppShell.tsx` at 23:24 and again at 23:29 (dist rebuilt 23:29:13), after the gate build; the gate ran on the 23:19:40 build and passed. Its added tests/UI explain first load 187.4 kB (vs 185.2 before) — still within the 200 kB budget. The calendar evidence is tied to the frozen gate build.
- The regression test lives inside `e2e/mobile.spec.ts`, which the mobile task also edits; t29 already had to re-append it once after an overwrite. It is present and passing at this snapshot; if mobile re-edits the file, the test must be preserved.
- No defects found in the t29 fix; t21's blocker is closed.

## 8 · Done?

- [x] Mouse-click month navigation works on both surfaces, both themes (`data-month` and caption advance/return/earlier/back)
- [x] `elementFromPoint` at each arrow centre returns the button on both surfaces, both themes, and 1024
- [x] Keyboard focus + Enter still works on both; caption visually centred (0.0 px) in default and compact modes
- [x] No layout regression: arrows (28/32), nav (28/36), grid, compact card (280) and caption all match the pre-fix geometry; compact closeup and Appointments card pixel-identical to pre-fix frames
- [x] Full gate green: typecheck, lint, format, unit at `--maxWorkers=2` (552/552), build with size, serial Playwright **124/124**; the pointer regression test present and passing
- [x] Changed assertions listed (two class strings + the new test); no skips/`.only`; no git commands
