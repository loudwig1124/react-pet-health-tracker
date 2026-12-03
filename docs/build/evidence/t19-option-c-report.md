# t19 · Option C illustration — first nav slot = the scope's home

**Status:** illustration only. **No source file was changed** and no commit was run. The frames are a
Playwright harness that mutates the rendered DOM (label text, current styling, `aria-current`) after the
app has painted — nothing is built or shipped from them.

Base bytes: the current working tree (t1–t18 shell/Home work, uncommitted by design; the owner
authorises commits). `dist/index.html` (08:11) was newer than every `src/**` file when the frames were
taken, so the renders are from the current build.

## Frames (1440×900, light, DPR 1)

| # | Frame | State | How it was produced |
|---|---|---|---|
| 1 | `docs/build/shots/t19-c-home-1440-light.png` | C on `/` — first slot `Home`, current | **shipped** (today's `/` already is C) |
| 2 | `docs/build/shots/t19-c-pet-home-1440-light.png` | C on `/pets/<id>` — first slot `Overview`, current dot + weight; sidebar pet marked | **simulated** (DOM injection) |
| 3 | `docs/build/shots/t19-c-pet-section-1440-light.png` | C on `/pets/<id>/vaccinations` — first slot `Overview`, **not** current; `Vaccinations` keeps the marker | **simulated** (DOM injection) |
| 4 | `docs/build/shots/t19-a-pet-home-1440-light.png` | A (today) on `/pets/<id>` — first slot `Home` with up-caret, **nothing** current | **shipped** (unmodified) |
| 5 | `docs/build/shots/t19-b-pet-section-1440-light.png` | B on `/pets/<id>/vaccinations` — `Home` marked current, the section marker gone | **simulated** (DOM injection) |
| 6 | `docs/build/shots/compare-first-slot.png` | contact sheet — A / B / C / C, 1:1 band crops, one caption per row | HTML sheet over the five band crops (no scaling) |

Supporting 1024 frames: `docs/build/shots/t19-c-1024-section-light.png`,
`docs/build/shots/t19-c-1024-home-light.png`.

Band crops used by the sheet: `t19-crop-a-pet-home.png`, `t19-crop-b-pet-section.png`,
`t19-crop-c-pet-home.png`, `t19-crop-c-pet-section.png` (all 1440×76, identical crop, unscaled).

## How the simulation was injected (harness only)

A temporary Playwright script (`.t19-illustrate.mjs`, deleted after the run) seeded a two-pet household
(2 attention doses, 1 visit today → both badges), rendered each route in the production build, and then
mutated the first nav link in the page:

1. **Capture the app's own state strings** from the shipped `/pets/<id>/vaccinations` render: the current
   link's full `className` (`text-foreground gap-1.5 px-3 … font-bold xl:text-[16px]/[24px]`), the rest
   link's `className`, and the current dot's `outerHTML` (`bg-primary size-1.5 … rounded-full`).
2. **C (rest, on the section)**: set the first link's label text to `Overview`, set `href` to
   `/pets/<id>`, and remove the up-caret (`<svg>`) plus `aria-label`/`title` — the first slot is the
   scope's home, not an up control. `Vaccinations` keeps its shipped current state.
3. **C (current, on the pet home)**: the same, then apply the captured current `className`, insert the
   captured dot, and set `aria-current="page"` + `data-active="true"` on the first link.
4. **B (on the section)**: copy the first link's rest `className` onto `Vaccinations` and remove its dot /
   `aria-current` / `data-active`, then apply the captured current state to the first link (label stays
   `Home`, caret removed) — this is "Home current, section marker gone".
5. `aria-current` is set/removed at the DOM level for the illustration; the app's real state machine is
   untouched.

## `src/` untouched

`git status --short src` was recorded before and after the run; both are **39 lines** (the project's
pre-existing uncommitted t1–t18 work — no commits have been authorised) and the outputs are
**byte-identical** (`diff` empty). The `src/**` content hash is identical before and after:

```
7096409f0177e4785eb9721a3d21fef7bf1a1164  (ts/tsx/css files, sorted, combined)
```

The tree-wide status is therefore *not* empty (the working tree carries the project's uncommitted work,
and no commit was run — as required). What t19 can and does prove is that it added **zero** changes:
`git status --short src` after == before, and the content hash is unchanged. Only
`docs/build/shots/**` and this report were written.

## Measured width cost of `Home` → `Overview`

Rendered measurements (first nav slot's bounding width, 1440 light):

| State | First-slot label / style | Width |
|---|---|---|
| C on `/` (shipped) | `Home`, current (16/700 + dot) | **81.7 px** |
| A on the pet home (shipped) | `Home`, rest + up-caret | **72.5 px** |
| C on the pet section | `Overview`, rest (no caret) | **77.8 px** → +5.3 vs A |
| B on the pet section | `Home`, current (16/700 + dot) | **81.7 px** |
| C on the pet home | `Overview`, current (16/700 + dot) | **108.7 px** → +27.0 vs `Home` current, +36.2 vs A |

### 1024 five-link row, 248 px sidebar, BOTH badges

| State | nav `clientWidth` / `scrollWidth` | First slot | Last link right | Right cluster left | Slack | Clipped |
|---|---|---|---|---|---|---|
| A (shipped) on `/pets/<id>/vaccinations` | 547 / 547 | `Home` rest + caret, 67.2 px | 838.4 | 878 | 39.6 | none |
| C on `/pets/<id>/vaccinations` | 547 / 547 | `Overview` rest, 71.8 px (+4.6) | 843.0 | 878 | 35.0 | none |
| A (shipped) on `/pets/<id>` | 547 / 547 | `Home` rest + caret, 67.2 px | 798.9 | 878 | 79.1 | none |
| C on `/pets/<id>` | 547 / 547 | `Overview` current, 104.7 px (+37.5) | 836.3 | 878 | 41.7 | none |

**Answer: no reflow.** In every state `nav.scrollWidth === nav.clientWidth` (547) and the last link stays
at least 35 px clear of the right cluster; nothing clips. The label swap costs +4.6 px in the rest state
and the current `Overview` is +37.5 px versus the shipped caret state at the pet home — noticeable, but
inside the row's existing slack. (The 1440 row has 93–137 px of slack in the same states.)

## Notes / not claimed

- The 1024 frames were not part of the required set; they are included as the evidence for the reflow
  answer.
- The simulation does not implement C's routing, keyboard order, or `aria-current` semantics in the app —
  it only draws the four compared states.
- The palette and the shipped Home-hierarchy work from earlier tasks are untouched.
