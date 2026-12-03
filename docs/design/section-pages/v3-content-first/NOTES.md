# V3 · content-first — notes

**What this is:** one self-contained HTML mockup of the two section pages after nav 02 — **Vaccinations** and **Appointments**, pet scope (Bella) — with the same frozen shell as the real app. V3 removes the visible page title (the band's `h1` stays sr-only), puts the page's secondary controls **and** the primary action on **one** row, moves the count into the **table card's header row**, and lets the table start **56 px higher**. Everything below is measured from the render (`measure.json`) and, where the app itself is the reference, from the current production build (`_build/real-app.json`).

No app source was edited. Nothing here ships to `src/**`.

---

## 1 · How to open / re-render

Open `index.html` from `file://` — no server, no build:

- `index.html?screen=vaccinations` (default) or `?screen=appointments`
- add `&theme=dark` for the dark palette; the theme button in the band also switches live
- one document, both pages; one section is rendered at a time, and the band's current link follows it

Re-render the six decision frames and all measurements from the project root:

```bash
node docs/design/section-pages/v3-content-first/_build/render.mjs
```

It writes `screenshots/*.png` (exact viewports, `deviceScaleFactor: 1`), `measure.json`, and `_build/render-report.json`. Playwright 1.65.1 is driven through the machine's Chrome channel (`channel: "chrome"`, Chrome 158) because the bundled Chromium binary is not installed here; the mockup itself needs neither.

Ground-truth check against the actual app (build-time only; starts a `vite preview` on `127.0.0.1:4399`, seeds the demo household through raw IndexedDB, and measures the live DOM):

```bash
cd pet-health-react && pnpm preview --port 4399 --strictPort   # in one shell
node docs/design/section-pages/v3-content-first/_build/verify-against-app.mjs
```

`_build/real-app.json` is that run. It is evidence, not a deliverable.

---

## 2 · The measured result

Today's baselines were measured on the **current production build** at the same clock as the t24 frame (2026-12-03) and cross-checked against `docs/build/shots/t24-pet-section-1440-light.png`. The Vaccinations numbers match the PNG; the PNG is only stale on the sidebar status size (§6).

| Claim | Vaccinations today | V3 | Δ | Appointments today | V3 | Δ |
|---|---:|---:|---:|---:|---:|---:|
| band bottom | 76 | 76 | 0 | 76 | 76 | 0 |
| first content row | 100 | 100 | 0 | 100 | 100 | 0 |
| **table card top** | **230** | **174** | **−56** | **212** | **156** | **−56** |
| thead top / height | 231 / 40 | 175 / 40 | −56 | 213 / 40 | 157 / 40 | −56 |
| **first data row top** | **271** | **215** | **−56** | **253** | **197** | **−56** |
| row pitch | 45 | 45 | 0 | 44.5 | 45 | +0.5 |
| card height | 401.5 | 402 | +0.5 | 86.5 | 87 | +0.5 |
| action size | 149.4 × 32 | 149.4 × 32 | 0 | 108.3 × 32 | 108.3 × 32 | 0 |
| action rect | 1266.6, 100 | 1266.6, **118** | left 0, **+18 y** | 1307.7, 100 | 1307.7, 100 | 0 |
| action label | 14 / 500, primary | 14 / 500, primary | same | 14 / 500, primary | 14 / 500, primary | same |
| count today | text line x 1254–1416, y 188–206 | **chip** x 1222.2–1407, y 183–207 | attached to card head | text line x 1379.7–1416, y 170–188 | **chip** x 1354.1–1407, y 165–189 | attached to card head |
| left-edge x | gutter 304 / first control 304 / card 304 | same | 0 | same | same | 0 |

At **1024** the same deltas hold: Vaccinations card 230 → **174**, first row 271 → **215**; Appointments card 212 → **156**, first row 253 → **197**. The 1024 gutter/left edge is **272**; the content right edge is **1000**. The count chip is **143 × 24 px at x 848–991** on Vaccinations (visible text `8 doses · 1 overdue`) and **52.9 × 24 px at x 938.1–991** on Appointments (`1 visit`).

Why the number is exactly 56: the page root uses the app's `--section-gap: 24`. Today is `toolbar 32 + gap 24 + controls (50 Vaccinations / 32 Appointments)`; V3 is `one row (50 / 32)`. One 32 px control row plus its 24 px gap disappears; 56 px is removed from both pages, and the **first content row does not move** (the page does not start higher — the table does).

### Left anchor and one row

- Vaccinations: the `Status` label and its select start at **x 304** (1440) / **272** (1024), exactly the content gutter and the table card's left edge. The control cluster is **262 px** wide (Status 119 + 12 gap + Vaccine 131).
- Appointments: the two segmented groups start at the same x; the cluster is **287.2 px** (Upcoming 87.5 + 2 + Past 48.9 + 12 + Table 55.4 + 2 + Calendar 79.3 = 287.1, measured 287.2).
- The action's **right edge is still 1416 / 1000**, its **width is unchanged** (149.4 / 108.3) and its height is 32. It moved *into* the row; it did not shrink or change fill.
- At 1024, the Appointments row is **287.2 + 12 + 108.3 = 407.5 px of 728** (320.5 px of air); Vaccinations is **262 + 12 + 149.4 = 423.4 of 728**. Nothing wraps, nothing clips.

### The count chip

- It is a 24 px pill, 12/16, 500, on `--paper-raised` with a hairline border and muted text; its vertical centre is the header row's centre (195 / 177), and its **right edge equals the row actions' right edge** (1407 at 1440, 991 at 1024).
- At 1440 the chip's left is 1222.2, leaving a **102.1 px** gap to the nearest column label (`Vet`, whose text ends at 1120.1). At 1024 it leaves **31.5 px** — so the chip drops the redundant `1 pet` (full count still in `title` and in the sr-only sentence).
- It lives in the table card's header row, above the empty Actions header cell (that cell's label stays sr-only); it is visually a summary pill, not a column heading.
- The chip is a `<p>` before the table in DOM order, so assistive tech hears the summary before the column headers; `pointer-events: none` keeps the sort headers clickable.

### The band is frozen and matches

The band is not part of V3; it is compared to the live app, not redesigned. Reproduced 1:1:

| Viewport | nav item left deltas (5 items) | nav width deltas | overline right | actions |
|---|---|---:|---:|---|
| 1440 | 0.0 / 0.0 / 0.0 / 0.0 / 0.0 px | 0.0 px | 507.7 (0.0) | 1243.9–1416 (0.0) |
| 1024 | +1.3 px on all five (the 10 px degraded `HOUSEHOLD` sets the nav start; overline right 394.1 vs 395.3) | 0.0 px | −1.2 px | 878–1000 (0.0) |

The current item keeps 16/700 ink + 6 px accent dot + the red `5` badge; siblings are 13/500 muted at 1440 and 12/500 at 1024; the `Appointments` empty badge slot (0 px + 2 px margin at ≥1280) is reproduced, which is what makes the nav widths land exactly on the app's.

---

## 3 · What it fixes

1. **The orphan action.** The primary action is no longer alone on a row of air at the top-right. It terminates the same row that starts with the page's filters (Vaccinations) or segmented controls (Appointments). The top-left of the page is the `Status` label at x 304 / 272 — an anchor, not a void. The first control's y moves **156 → 100** (the top row is no longer empty), while the page's first content row itself stays at y 100.
2. **The second right-aligned fragment.** The count (`8 doses · 1 pet · 1 overdue` / `1 visit`) is no longer a mid-air line in the body. It is a quiet chip attached to the table card's header row, aligned to the same right edge as the `Manage` column.
3. **The table starts 56 px higher** on both sections — card top and first data row both move −56 px (measured; 230 → 174, 212 → 156; rows 271 → 215, 253 → 197 at 1440 and 1024).
4. **The action keeps its size and prominence.** 149.4 × 32 and 108.3 × 32 px, 14/500, primary fill — identical to today; only the y changes on Vaccinations (+18, aligned with the select boxes). Nothing shrank to make the row fit.
5. **The wide segmented control survives at 1024.** The Appointments controls (287.2 px) plus the action (108.3) fit the 728 px content width with no wrap and no overflow.
6. **The inherited Appointments-table clip is handled at 1024.** The real app overflows the table pane by **44 px** at 1024 (`scrollWidth 770` vs `clientWidth 726`, measured in `_build/real-app.json`) and cuts the `Manage` button. V3 lets only the long `Clinic` cell take a second line inside the same 45 px row at `≤1279`, so every column and the row action stay whole. At 1440 nothing wraps; that frame is unchanged.

---

## 4 · What it costs (the honest part)

- **No visible page name anywhere.** This is the headline cost. The section is named only by the band's current link (`Vaccinations` 16/700 + dot, or `Appointments` 16/700 + dot); the content itself never prints it. A reader who looks only at the working surface sees `Status` / `Vaccine` (Vaccinations) or `Upcoming / Past / Table / Calendar` (Appointments) and the column headers; the count chip's noun (`doses` / `visits`) is the only in-content hint. The page is identifiable **at a glance only by reading the band**. That is the deliberate V3 trade — it buys the calmest, most content-first surface of the three variants and pays for it in orientation. V1 (visible page head) is the answer if the owner weights orientation higher.
- **The document heading is the pet, not the section.** nav 02's frozen `h1` is `Bella` (sr-only). V3 does not add a second heading, so the outline says "Bella", and the section exists in the accessibility tree only as `aria-current="page"` on the band link. Screen-reader users get the current section from the nav, not from the page heading.
- **At 1024 the breadcrumb degrades to `HOUSEHOLD` only** (the frozen rule). The pet's identity moves to the selected sidebar row and the sr-only `h1`; the band no longer proves "Bella" visually. V3 leaves that alone.
- **The action moves down 18 px on Vaccinations** to sit with the select boxes (the row is 50 px tall because the app labels the filters above the controls). On Appointments the action stays at y 100 because the segmented row is 32 px. If the owner expects the action pinned at the very top of the page, that is the price of joining the row.
- **The count chip shares the table header.** It overlays the empty right end of the header row (the Actions header cell is sr-only). At 1024 the full summary loses `1 pet` from the visible chip to keep 31.5 px from the `Vet` label; the `title` and sr-only sentence keep the full count. It is 12/16 — quieter than the old 13/18 count line.
- **The sidebar status line follows the current app, not the t24 PNG.** The live build renders the status text as 12/16, 500, muted (`rgb(107,102,96)`, 57.7 × 16 px at x 197.3; the mockup's wrapper includes the 6 px dot and 6 px gap, hence 69.7 px at x 185.3). The t24 PNG shows a larger, ink 16 px status from an older render, while the current build and current tokens are 12/16. The mockup follows the current app. If the review compares pixel-for-pixel against that PNG, this one line differs.
- **The 1024 Appointments clinic wrap is a new responsive rule** not present in the app (the app clips instead). It is scoped to `≤1279` and does not alter the 1440 frame. The table's other anatomy is untouched.
- **No new visible section identity was invented** (no eyebrow, no breadcrumb in content, no card title). A card title would have given the chip a left anchor, but it would also have reintroduced a heading-like line just below the band — the exact "title under the title" pattern nav 02 removed.

---

## 5 · What it leaves alone

- **The band**: 76 px, nav 02 hierarchy (`16/700 + 6 px accent dot` current, `13/500` siblings, 12/500 at 1024), the `Household › Bella` overline (degrading to the 10 px `HOUSEHOLD` link at 1024), the Search / theme / avatar cluster, the red attention badge. Reproduced 1:1 to the live app; not redesigned.
- **The sidebar**: 280 px / 248 px at 1024, brand row 76, `PETS` overline, 52 px pet rows with 32 px avatars, the 2 px accent ring on Bella, status dots, `Add pet`, 52 px row rhythm.
- **The tokens**: every colour, radius, spacing step and type size is copied from `src/styles/tokens.css`; the 24 px gutter, 40 px table head, 45 px row pitch, 24 px status chips and 28 px `Manage` button are the app's.
- **The content model**: the same filters with labels above the controls, the same segmented groups, the same 8 Bella doses (given/next-due dates, vets, chips) and the same Bella visit (Sat 05 Dec 09:30, Paws & Claws, Annual wellness check). Dates use the app's en-GB format, including `04 Sept 2026`.
- **Structure**: the sr-only `h1` stays the band's only heading; there is no visible page title; the 1024 sidebar stays expanded; no new navigation, no new route.

---

## 6 · Fidelity evidence (the frame vs the app)

- `_build/real-app.json` is the current production build (`dist/`, `vite preview`) with the same demo household at 2026-12-03, measured at 1440 and 1024. It is the source of every "today" number and of the band reference.
- On Vaccinations the live build measures exactly: card top **230**, thead **40**, first row **271** (`tr` height **45**), toolbar **100–132**, filter row **156–206**, action **1266.6–1416 × 100–132**, count line **1254–1416 × 188–206**. The t24 PNG confirms the card border and row hairlines at those y's.
- On Appointments the live build measures: card top **212**, first row **253**, action **1307.7–1416 × 100–132**, count **1379.7–1416 × 170–188**. No current Appointments PNG exists; the live build is the source.
- The band's five nav items, overline and right cluster are compared item-by-item in `measure.json` (`band_match`); the max left delta is **0.0 px at 1440** and **1.3 px at 1024** (from the 10 px `HOUSEHOLD` overline width, not a nav change).
- The live build's Appointments table at 1024 has `scrollWidth 770` vs `clientWidth 726` → **44 px overflow**; V3's measured overflow is **0** because of the clinic wrap described in §3.6.
- The t24 frame's sidebar status is the only place the 1440 pet-section PNG and the live build disagree; the mockup follows the live build/tokens (§4).
- The attention badge is data-driven: on the mockup's 2026-12-03 clock there are **0 visits today**, so `Appointments` renders no badge and `Vaccinations` keeps its red `5` (2 overdue + 3 due soon) — the same state as the live build and the 1440 t24 frame. The 1024 t24 band capture happens to show an `Appointments 1` badge; that is its data, not a shell difference.

---

## 7 · Accessibility

- One `h1` (sr-only `Bella`, as shipped); the current section is `aria-current="page"` on exactly one band link; the nav still has its `aria-label="Sections"`.
- Filter selects use real `<label for>` elements; the segmented controls are `role="group"` with `aria-label` and `aria-pressed`; the theme toggle has an accessible name; the skip link is the first focusable control.
- The count chip carries the full sentence for assistive tech (`8 doses, 1 pet, 1 overdue`) and the visible text is the same at 1440; at 1024 the omitted `1 pet` is still in the sr-only sentence and `title`.
- Status is never colour-only: every chip is an icon + word; the sidebar status is a word + dot; the chip's red dot is redundant with the words `1 overdue`. Contrast (computed from tokens): chip text **5.05:1** light / **5.64:1** dark on the raised fill; primary button label **6.39:1** light / **9.26:1** dark; muted table text **5.36:1** light / **7.2:1** dark on paper.
- Focus is the app's 2 px accent ring via `:focus-visible`; not captured in the stills.

---

## 8 · Verification (all six frames)

- PNG sizes exact: 1440 × 900 (light/dark) and 1024 × 768 (light), `deviceScaleFactor: 1`; filenames in `screenshots/`.
- **0 external requests, 0 page errors** per frame; the only `url()` in the file is the inline base64 mark; no `<link>`, no `@import`, no `<script src>`, no webfont, no `http(s)` string.
- One visible screen per frame, one `aria-current` nav item, one `sr-only h1` at 1 × 1, **no content headings** (the intended cost).
- Document and content-pane horizontal overflow **0** in every frame; table overflow **0** in every frame (including Appointments at 1024).
- `measure.json` carries every claim above, including the band match and the chip's gap to the nearest header label; `_build/render-report.json` carries the per-frame checks and SHA-256 hashes.

---

## 9 · Deliberately not done

- No app source edit, no `src/**`, no dependency, no CDN/webfont; the file renders offline from `file://`.
- The band was not touched (no visible title added, no nav geometry changed).
- The primary action was not shrunk, restyled or moved off the row's right edge.
- No page-level count row was reintroduced; no card title was invented to anchor the chip.
- The table at 1440 is untouched; the only table adaptation is the 1024-only clinic wrap (§3.6).
