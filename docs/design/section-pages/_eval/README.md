# Evaluator harness — section pages design round

Independent render/measure/compare pass for V1/V2/V3, used to produce
[`../REVIEW.md`](../REVIEW.md) and the three required comparison sheets at
`docs/design/section-pages/compare-*.png`.

Nothing here is a mockup dependency: the variants remain one self-contained
`index.html` each. No `src/**` changes, no packages added, no git commands.

## What each file is

| File | Purpose |
|---|---|
| `render.mjs` | Renders every variant from `file://` at 1440×900, 1024×768 and 900×800, light+dark, both pages (36 frames). Records the rendered HTML SHA-256, external requests, page/console errors, exact PNG size and document scroll widths → `render-report.json` + `frames/`. |
| `measure.mjs` | Second, independent live-DOM pass at the same 36 states; publishes band bottom, first content, secondary row, table top, first row, action rect, left edges, right-edge alignment, count rect/placement, overlaps and overflow → `measure-eval.json`. |
| `probe-reference.mjs` | Read-only probe of the shipped build (`dist/` + `vite preview`, demo household) at 1440/1024 light for both pages → `reference/live-app-*.png` + `reference-app.json`. Used as “today” for the review; the Vaccinations capture is validated against `docs/build/shots/t24-pet-section-1440-light.png` (band/table/filter diff 0.000). |
| `checks.py` | Pillow/numpy pixel checks: frozen-band fidelity vs the live build and t24 dark, t24-vs-live sanity, sidebar diffs, and designer-still-vs-evaluator-render → `pixel-checks.json`. |
| `compare.py` | Builds the deliverable comparison sheets (1:1 crops, no scaling, captions with the measured table-top y) and the supplementary today-vs-variants sheet. |
| `compare-900-light.png` | Supplementary below-floor 900 probe (V2 document overflow / action-count overlap; V3 chip over the Vet header). |
| `band-fidelity-1440.png` | Supplementary light+dark 1440 band strips with mean / >8-pixel diff per variant. |

## Re-run

```bash
cd pet-health-react
PLAYWRIGHT_BROWSERS_PATH=0 node docs/design/section-pages/_eval/render.mjs
PLAYWRIGHT_BROWSERS_PATH=0 node docs/design/section-pages/_eval/measure.mjs

BUNDLED_PY=/Users/daniel/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/python/bin/python3
$BUNDLED_PY docs/design/section-pages/_eval/checks.py
$BUNDLED_PY docs/design/section-pages/_eval/compare.py
```

The live reference needs a preview server first:

```bash
node node_modules/vite/bin/vite.js preview --port 4818 --strictPort &
PLAYWRIGHT_BROWSERS_PATH=0 node docs/design/section-pages/_eval/probe-reference.mjs
```

The scripts are deterministic: re-running `render.mjs`/`measure.mjs` reproduces
the same 36 state names, and V1/V2 designer stills remain pixel-identical to the
fresh render. V3's stills differ only by Chrome-vs-Chromium glyph AA
(mean 0.020–0.059).
