# t11 · Delivery screenshots on the demo household

Owner-facing delivery set, captured from the **opt-in demo household** (Daniel Ludwig, six pets) — not the
e2e fixture household. No git commands, no `src/**`/`e2e/**` edits (one temporary capture harness, removed
after the run), no code changes.

Build under test: `dist/` rebuilt from the current tree on 2026-12-03 05:50 (`pnpm build` + size gate PASS:
first load **185.2 kB gzip / 200**, CSS 16.8/35, largest lazy 24.3/90, all JS 344.4 kB/83 files). Every
frame below was rendered by a **Playwright-managed fresh** `vite preview` on an isolated free port
(59073), never a stale preview.

## 0 · The demo household is provably the one on screen

Seeded by clicking the first-run takeover's **sample household** action, then asserted before every frame
(`docs/build/evidence/verify-t11-home.json`):

| Signal | Measured |
|---|---|
| Greeting | **“Good morning, Daniel”** (date line “Thursday 3 December 2026”) |
| Owner avatar label | **“Profile — Daniel Ludwig”** |
| Sidebar pets (6) | **Bella, Coco, Juniper, Miso, Nala, Pepper** |
| Fixture household text | **absent** — no “Alex Rivera”, “Ravi”, “Tilly” or `e2e-` string in the rendered body |
| Counters | Pets 6 · Overdue 2 · Due soon 3 · Visits this week 1 (the demo's own numbers) |

## 1 · Delivered frames (all in `docs/build/shots/`)

| # | File | State | Stated size | Verified size | Contents |
|---|---|---|---|---|---|
| 1 | `petlog-final-home-1440-light.png` | Home, light | 1440×900 | **1440×900** | greeting + Quick log on one row, flat KPI strip, 7-bar forecast, 10-week rhythm, needs attention, next visit, recent journal; demo sidebar |
| 2 | `petlog-final-home-1440-dark.png` | Home, dark | 1440×900 | **1440×900** | same composition in the dark theme |
| 3 | `petlog-final-pet-vaccinations-1440-light.png` | Bella → Vaccinations, light | 1440×900 | **1440×900** | band overline “DOG · GOLDEN RETRIEVER MIX”, h1 “Bella”, five-section nav with Vaccinations marked (600 + 2 px rule + `aria-current`), scoped 8-dose table |
| 4 | `petlog-final-pet-vaccinations-1024-light.png` | Bella → Vaccinations, 1024 | 1024×768 | **1024×768** | 248 px sidebar, five-link nav with **both** badges (Appointments 1, Vaccinations 5), Vaccinations marked, nothing clipped |
| 5 | `petlog-final-pet-vaccinations-900-light.png` | Bella → Vaccinations, 900 | 900×800 | **900×800** | forced 72 px rail (avatars + status dots only), descriptor overline retained, five-link nav, no page overflow |
| 6 | `petlog-final-before-home-1440-light.png` | **before** — previous shipped shell, Home | 1440×900 | **1440×900** | copied byte-for-byte from `m5-1440-dashboard.png` (sha256 `0145cab0…`, identical to source) |

Sizes were asserted inside the capture run from the PNG IHDR (the run fails on a mismatch) and re-checked
afterwards with `sips -g pixelWidth -g pixelHeight` — the table above is the second check.

## 2 · What the frames show (checks made before each shutter)

**Home 1440 (light + dark)** — on both themes, from `verify-t11-home.json`:
- `dashboard-greeting-row` contains the Quick log slot, and the greeting text and Quick log overlap
  vertically with the Quick log to its right → one row, as the approved KPI frame draws it.
- `dashboard-counters` reads “Pets 6 … Overdue 2 … Due soon 3 … Visits this week 1”.
- 7 forecast bars (`forecast-bar-*`), 10 rhythm dots (`circle[r="2.4"]`), attention rail, next visit and
  recent journal all visible in the frame; vaccination badge count 5.
- The demo rows survive the theme reload (greeting/pets re-asserted after switching to dark).

**Pet 1440 light** — `verify-t11-pet.json`: overline `Dog · Golden Retriever mix` (displayed), h1 `Bella`
with no `aria-current`, nav labels exactly Home / Appointments / Vaccinations / Health Records / Journal,
current item `topnav-vaccinations` with `aria-current="page"`, `data-active="true"` and weight 600.

**1024 with both badges** — the demo household has **no visit on its seed day** (its first upcoming visit
is seed + 2 days). To show both attention badges from the demo's *own* rows, the page clock is pinned to
that visit's day — Saturday 5 December 2026, the demo's 09:30 Bella wellness check — so “visits booked
today” is the demo's own visit. **No rows were added or substituted**; the vaccination badge stays at the
demo's 5. Measured (`verify-t11-responsive.json`): sidebar **248 px expanded**, five nav links,
`nav-badge-appointments=1`, `nav-badge-vaccinations=5`, nav `clientWidth 440 = scrollWidth 440`, document
overflow 0.

**900 rail** — same route on the same pinned day: sidebar `data-state="collapsed"`, **72 px**, five nav
links (both badges still visible), document overflow 0, descriptor overline retained in the rail.

**Before / after pair** — same route (`/` Home) and width (1440×900): `m5-1440-dashboard.png` is the
previous shipped shell captured during the last milestone (old “Pet Health Tracker” sidebar with a filled
active row, content `PageHeading`, four tinted KPI cards); `petlog-final-home-1440-light.png` is this
delivery. The “before” copy is bit-identical to the source (`verify-t11-before-after.json`); note it was
captured on the fixture household before the shell change — it is the pre-shell reference, not the demo
household. Provenance and both hashes are recorded in that JSON.

**Date note** — the demo seeds dates relative to the day it is loaded; the Home frames are therefore
“Thursday 3 December 2026” and their forecast digits read 2 / 3 / 4 / 5 / 1 / 0 / 7, where the 2 December
design mock shows 2 / 3 / 7 / 2 / 1 / 0 / 7. The **7-bar contract (overdue + six forward months)** and the
labels are identical; only the relative demo dates moved. The design NOTES fix the mock date, so this is
expected. The 1024/900 pet frames carry the 5 December page clock, but a pet route shows no date.

## 3 · Method and cleanup

- Temporary harness `e2e/t11-shots.spec.ts` (kept at `docs/build/evidence/t11-shots.spec.ts`) ran 4/4
  PASS in 17.2 s: `docs/build/evidence/t11-shots-run.log`. It seeds via the first-run sample action,
  asserts the demo household, captures each frame, asserts its PNG size, and writes the JSON evidence.
- Removed from `e2e/` after the run; `find e2e -newer dist/index.html` returns nothing, so no permanent
  `e2e/**` edit remains. No `src/**` file was touched.
- Re-ran after cleanup: `pnpm typecheck` PASS · `pnpm lint` PASS (0 errors, 5 pre-existing
  `docs/design/**` warnings) · `pnpm format:check` PASS (263 files).
- No git commands were run.

## 4 · Evidence index

- `verify-t11-home.json` — demo-household proof + Home component/geometry facts for both themes.
- `verify-t11-pet.json` — band/nav facts for the pet-scoped frame.
- `verify-t11-responsive.json` — 1024 both-badge and 900 rail measurements, pinned visit day.
- `verify-t11-before-after.json` — pair provenance + sha256 of both files.
- `verify-t11-frames.json` — machine-readable list of the six delivered frames.
- `t11-shots-run.log` — harness run (4/4 PASS, fresh preview).
- `t11-shots.spec.ts` — the temporary harness (reproduction).
