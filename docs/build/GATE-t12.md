# GATE t12 — owner-address migration (Dexie v2) + legacy `?pet=` redirects

| | |
| --- | --- |
| Task | t12 — Verify owner address migration and legacy redirects (verifier) |
| Verdict | **PASS** — migration and redirects proven on a real browser database; one reachable redirect gap found and repaired (labelled, §8) |
| Date | 2026-12-02, Asia/Manila |
| Revision | `dc73aff` (committed shell) + the **uncommitted** t11/t13 changes that add the address and the redirects |
| Gate logs | [`evidence/verify-t12-gates-final.log`](./evidence/verify-t12-gates-final.log) · [`evidence/verify-t12-playwright.log`](./evidence/verify-t12-playwright.log) · [`evidence/verify-t12-visual-run.log`](./evidence/verify-t12-visual-run.log) |
| Visual harness | archived at [`evidence/t12-verify.spec.ts`](./evidence/t12-verify.spec.ts) (5 tests: migration, address round-trip, redirects, unknown-id notice, persona restore); removed from `e2e/` after the run |
| Evidence JSON | [`verify-t12-migration.json`](./evidence/verify-t12-migration.json), [`verify-t12-address.json`](./evidence/verify-t12-address.json), [`verify-t12-redirects.json`](./evidence/verify-t12-redirects.json), [`verify-t12-persona.json`](./evidence/verify-t12-persona.json) |

## 1 · Gate table (fresh bytes, fresh build, fresh preview)

| Step | Command | Result | Numbers |
| --- | --- | --- | --- |
| Typecheck | `pnpm typecheck` | **PASS** (exit 0) | `tsc -b`, 0 errors |
| Lint | `pnpm lint` | **PASS** (exit 0) | `oxlint`: 0 warnings, 0 errors · 272 files · 117 rules |
| Format | `pnpm format:check` | **PASS** (exit 0) | `oxfmt`: 257 files, all formatted |
| Unit/integration | `pnpm test` | **PASS** (exit 0) | **64 files / 486 tests** |
| Build + size gate | `pnpm build` | **PASS** (exit 0) | see §2 |
| Playwright (all specs) | `GATE=t12 PLAYWRIGHT_BROWSERS_PATH=0 PW_PORT=4492 pnpm exec playwright test --workers=1` | **PASS** (exit 0) | **82/82**, 0 failed, 0 skipped, 0 console/page errors |
| Visual harness | `e2e/t12-verify.spec.ts` (archived) | **PASS** | **5/5** browser proofs in §3–§6 |

Perf in the same suite: first load **LCP 44 ms**, **257** DOM nodes, no long task > 50 ms; route swaps
Appointments 12.2 ms · Vaccinations 4.4 ms · Health Records 5.0 ms · Journal 6.2 ms.

## 2 · Size gate (gzip, `dist/`)

| Budget | Limit | Measured | Result |
| --- | --- | --- | --- |
| First load (shell + `/`) | 200.0 kB | **184.7 kB** | PASS |
| Initial CSS | 35.0 kB | **16.51 kB** (check-size prints 16.1) | PASS |
| Largest lazy chunk | 90.0 kB | **24.3 kB** (`write-helpers`) | PASS |
| Eager-shell content | no table/calendar/palette/chart/motion code in the first chunk | none present | PASS |
| All JS chunks | — | 341.9 kB gzip across 85 files | — |

## 3 · Migration: a real v1 database upgraded by the shipped Dexie v2

The harness opened a **real v1-shaped IndexedDB database before the app booted** (same origin):

- DB `pet-health` at IDB version **10** (Dexie v1), with the seven stores and their indexes exactly as
  `src/lib/db/db.ts` declared them at v1 (`owner`, `pet` incl. `&microchip`, `journal_entry`
  `[petId+occurredAt]`, `health_record` `[petId+recordedOn]`, `vaccination` `[petId+vaccinationDate]`,
  `appointment` `[status+scheduledAt]`, `vaccine_type`).
- Owner row **without `address`**: Maria Santos / maria@example.com / +63 917 555 0100 and fixed
  `createdAt`/`updatedAt`.
- One v1 pet row: `v1-pet-biscuit` (Biscuit) — so any row loss would be visible.

Then the app's normal boot (`openDb()` → Dexie v2) ran. Observed
([`verify-t12-migration.json`](./evidence/verify-t12-migration.json)):

| Check | Observed |
| --- | --- |
| Database upgraded | `indexedDB.databases()` reports `pet-health` at **version 20** (Dexie v2) |
| Owner survives with its data | name **Maria Santos**, email **maria@example.com**, phone **+63 917 555 0100**, `createdAt`/`updatedAt` unchanged |
| New field backfilled | `address: ''` |
| No row loss | the v1 pet `v1-pet-biscuit` still exists, the sidebar renders it, and the dashboard greets “Maria” |
| App boots on the upgraded DB | shell renders (no first-run takeover), no console/page error (the shared console guard fails the test otherwise) |
| Profile reflects the empty field | owner card shows “Add an address” — [`petlog-t12-migration-profile-1440.png`](./shots/petlog-t12-migration-profile-1440.png) |

Unit-level coverage is also in the green suite: `src/lib/db/__tests__/owner-migration.test.ts`
(v1 fixture → v2 backfill, reopening keeps a stored address) and `owner-address.test.ts`.

## 4 · Address round-trip in the browser

Starting from the seeded demo household (`address = 18 Rosario Street, Barangay Poblacion, Makati City 1210`):

| Step | Observed |
| --- | --- |
| Profile owner card | shows the seeded address — [`petlog-t12-profile-card-1440-light.png`](./shots/petlog-t12-profile-card-1440-light.png) |
| Edit form (light) | Address input prefilled with the seeded value — [`petlog-t12-profile-form-1440-light.png`](./shots/petlog-t12-profile-form-1440-light.png) |
| Type + save | “221B Baker Street, Marylebone, London NW1 6XE” saved; card updates; the owner row carries it |
| Reload | address still there (card and `owner.address`) |
| Dark form | same value in the dark theme — [`petlog-t12-profile-form-1440-dark.png`](./shots/petlog-t12-profile-form-1440-dark.png) |
| Clear to empty + save | accepted; card shows “Add an address”; row `address: ''`; survives a reload |
| Name-only edit | “Daniel A. Ludwig” saved while `address` stayed “1 Test Lane” |

Evidence: [`verify-t12-address.json`](./evidence/verify-t12-address.json).

## 5 · Legacy `?pet=` redirects in a real browser

Pasted (real `page.goto`, not client-side clicks) against a two-pet household:

| Legacy URL | Lands on | URL replaced |
| --- | --- | --- |
| `/appointments?pet=<id>` | `/pets/<id>/appointments` | yes, `?pet=` gone |
| `/vaccinations?pet=<id>` | `/pets/<id>/vaccinations` | yes — [`petlog-t12-redirect-vaccinations-1440.png`](./shots/petlog-t12-redirect-vaccinations-1440.png) |
| `/records?pet=<id>` | `/pets/<id>/records` | yes |
| `/journal?pet=<id>` | `/pets/<id>/journal` | yes |
| `/pets?pet=<id>` | `/pets/<id>` (pet overview) | yes |
| `/vaccinations?pet=<id>&status=overdue&sort=pet&dir=desc` | `/pets/<id>/vaccinations?status=overdue&sort=pet&dir=desc` | yes, other filters kept, only `pet` dropped |
| `/appointments/?pet=<id>` … `/journal/?pet=<id>` (trailing slash) | the same scoped paths | yes (this was the §8 repair) |

Each landing renders “Bella” with the section overline, the `pet-section-*` marker, no pet filter and no
404. **History is replaced:** four pasted legacy URLs added exactly four history entries (3 → 7, not
8), so Back never returns to a dead URL; `goBack()` from a redirected page lands on the previous real
page (`/pets`), not the legacy link. Evidence: [`verify-t12-redirects.json`](./evidence/verify-t12-redirects.json).

**Unknown id** — `/records?pet=demo-pet-that-left` redirects to
`/records?petNotice=demo-pet-that-left`: the household Health Records page renders with a visible
`role="status"` banner (“That pet link no longer matches a pet in this household. Showing every pet
instead — choose one in the sidebar.”), the sidebar reaches every pet, and `not-found` is absent.
`/pets?pet=<unknown>` behaves the same on All pets. Both themes:
[`petlog-t12-unknown-notice-1440-light.png`](./shots/petlog-t12-unknown-notice-1440-light.png) /
[`petlog-t12-unknown-notice-1440-dark.png`](./shots/petlog-t12-unknown-notice-1440-dark.png). A plain
household URL shows no notice.

## 6 · Demo persona restore

| Step | Observed ([`verify-t12-persona.json`](./evidence/verify-t12-persona.json)) |
| --- | --- |
| Enable sample data (first run) | owner **Daniel Ludwig** + email/phone + seeded address; Profile card matches |
| Clear the sample in a demo-only household | demo rows removed; owner restored to the placeholder **“My household”** with `address: ''`; with no pets left the app shows the first-run takeover (intended `shouldShowFirstRun` rule) — [`petlog-t12-persona-cleared-1440.png`](./shots/petlog-t12-persona-cleared-1440.png) |
| Re-seed (first-run “start with the sample household”, or the Profile toggle) | **Daniel Ludwig comes back with the seeded address** (`18 Rosario Street, Barangay Poblacion, Makati City 1210`), email `daniel.ludwig@example.com`, phone `+63 917 555 0142`, six demo pets — [`petlog-t12-persona-restored-1440.png`](./shots/petlog-t12-persona-restored-1440.png) |
| Mixed household (user pet present) | clearing the sample keeps the shell, restores “My household”/empty address, and keeps the user pet; re-enabling brings Daniel + seed address back beside it |
| User-typed owner wins | after setting “Dana Ludwig” / “99 Custom Road”, clearing the sample leaves those values untouched |

Note: the task wording “after clearing …, Daniel Ludwig comes back” is satisfied by the re-seed step —
clearing alone intentionally restores the placeholder owner (D5/D11 parity in
`src/lib/rules/demo-ownership.ts:241-256`), and the subsequent seed writes the persona back.

## 7 · Screenshots (round-trip, redirects, both themes)

| File | Shows |
| --- | --- |
| [`petlog-t12-migration-profile-1440.png`](./shots/petlog-t12-migration-profile-1440.png) | migrated v1 household: Maria Santos, “Add an address”, Biscuit |
| [`petlog-t12-profile-card-1440-light.png`](./shots/petlog-t12-profile-card-1440-light.png) | Profile owner card with the seeded address |
| [`petlog-t12-profile-form-1440-light.png`](./shots/petlog-t12-profile-form-1440-light.png) | Edit-profile dialog with the Address field (light) |
| [`petlog-t12-profile-form-1440-dark.png`](./shots/petlog-t12-profile-form-1440-dark.png) | Edit-profile dialog with the saved address (dark) |
| [`petlog-t12-redirect-vaccinations-1440.png`](./shots/petlog-t12-redirect-vaccinations-1440.png) | a pasted `/vaccinations?pet=<id>` after landing on `/pets/<id>/vaccinations` |
| [`petlog-t12-unknown-notice-1440-light.png`](./shots/petlog-t12-unknown-notice-1440-light.png) / [`-dark`](./shots/petlog-t12-unknown-notice-1440-dark.png) | unknown-id household view with the visible notice |
| [`petlog-t12-persona-cleared-1440.png`](./shots/petlog-t12-persona-cleared-1440.png) | demo-only household cleared → first-run takeover with the “Sample data off” toast |
| [`petlog-t12-persona-restored-1440.png`](./shots/petlog-t12-persona-restored-1440.png) | Daniel Ludwig + seeded address + six pets after re-seeding |

The suite's own gate shots are the 16 `t12-{1920,1440,1024,900}-*` files; the t11 evidence shots
(`t11-profile-address-*-1440.png`, `t11-legacy-redirect-vaccinations-1440.png`,
`t11-legacy-unknown-notice-1440.png`) were regenerated by the same suite run.

## 8 · Defects

| # | Severity | Finding | Status |
| --- | --- | --- | --- |
| 1 | **medium** (narrow trigger) | **Legacy links with a trailing slash did not redirect.** `/vaccinations/?pet=<id>` (and `/records/`, `/journal/`) stayed on the household URL with the stale `?pet=` visible — precisely the silent household view Q2 exists to prevent — while `/pets/?pet=` was special-cased. `src/lib/legacy-pet-redirect.ts:41-54` compared the raw pathname against the section paths. | **FIXED** by verifier (minimal, labelled): `legacyPetTarget` normalises one trailing slash before matching (`src/lib/legacy-pet-redirect.ts:44-47`), plus a unit case in `src/lib/__tests__/legacy-pet-redirect.test.ts:28-33`. Browser-verified for all four sections (harness §5); all gates and the full suite re-ran green above. |
| 2 | observation | Clearing sample data in a **demo-only** household restores the placeholder owner and no pets, so the app returns to the first-run takeover (by design); “Daniel comes back” therefore requires the re-seed step (first-run shortcut or the Profile toggle). | Not a defect — behaviour confirmed and documented (§6) so the wording is not misread. |

No other defect was found: the migration preserves every v1 row and field, the address round-trips and
clears, every legacy form lands on the canonical path with the dead URL replaced, unknown ids show a
notice rather than a 404, and the persona/seed restore keeps user data.

## 9 · Notes

- The repair in §8 changed two lines of code plus one unit case; every gate above (including the full
  Playwright suite) ran **after** it. Nothing else in the tree was edited by this task besides the
  evidence in `docs/build/`.
- The whole cycle is still **uncommitted** (HEAD `dc73aff` contains the shell only; t11/t13/t12 work is
  in the working tree), so the screenshots/report are in the repo under the tracked `docs/build/`
  directory but not in a git commit yet — the delivery commit is the captain's step. The verifier did
  not stage or commit, so the delivery stays together.
- The visual harness is archived at [`evidence/t12-verify.spec.ts`](./evidence/t12-verify.spec.ts); it
  was removed from `e2e/` after the run. `e2e/shots.spec.ts` only regenerated the `t12-*` gate shots and
  the tracked `local-*`/`edge-*` historical shots were restored.
