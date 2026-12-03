#!/usr/bin/env python3
"""Compare the frozen frame in the V1 mockup against the real app.

The band, pets column, filter row and table are FROZEN: the mockup may not
change them, so the render must still match the shipped app. Two references:

* `docs/build/shots/t24-pet-section-1440-light.png` — the pinned frame for the
  Vaccinations page named in the brief (band + sidebar + table).
* a probe capture of the current build for the Appointments page, because no
  t24 still exists for it (band + segmented row + table).

Regions are aligned by content, not by absolute y: V1 adds a head, so the
table and the secondary row sit lower. Build-time only; prints a claim and
writes `_build/diagnostics/`, no app source touched.

    python3 _build/compare-frame.py
"""
from __future__ import annotations

import json
import pathlib

from PIL import Image, ImageChops

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
REPO = ROOT.parents[3]
OUT = HERE / "diagnostics"
OUT.mkdir(exist_ok=True)

REFERENCES = {
    "vaccinations": REPO / "docs/build/shots/t24-pet-section-1440-light.png",
    "appointments": OUT / "real-app-appointments-1440-light.png",
}

# (reference box, mockup box) — each pair covers the same UI content.
REGIONS = {
    "vaccinations": {
        "band": ((0, 0, 1440, 76), (0, 0, 1440, 76)),
        "pet column": ((0, 76, 280, 900), (0, 76, 280, 900)),
        "filter row": ((304, 156, 1416, 206), (304, 180, 1416, 230)),
        "table card": ((304, 230, 1416, 632), (304, 254, 1416, 656)),
    },
    "appointments": {
        "band": ((0, 0, 1440, 76), (0, 0, 1440, 76)),
        "pet column": ((0, 76, 280, 900), (0, 76, 280, 900)),
        "segmented row": ((304, 156, 1416, 188), (304, 180, 1416, 212)),
        "table card": ((304, 212, 1416, 298), (304, 236, 1416, 322)),
    },
}


def stats(a: Image.Image, b: Image.Image) -> dict:
    diff = ImageChops.difference(a, b)
    gray = diff.convert("L")
    pixels = list(gray.getdata())
    n = len(pixels)
    return {
        "pixels": n,
        "meanAbsDiff": round(sum(pixels) / n, 2),
        "maxDiff": max(pixels),
        "pctOver8": round(sum(1 for value in pixels if value > 8) * 100 / n, 2),
        "pctOver24": round(sum(1 for value in pixels if value > 24) * 100 / n, 2),
    }


report: dict[str, dict] = {}
for page, regions in REGIONS.items():
    real = Image.open(REFERENCES[page]).convert("RGB")
    mine = Image.open(ROOT / "screenshots" / f"{page}-1440-light.png").convert("RGB")
    report[page] = {}
    for name, (real_box, mine_box) in regions.items():
        a = real.crop(real_box)
        b = mine.crop(mine_box)
        assert a.size == b.size, f"{page}/{name}: {a.size} vs {b.size}"
        report[page][name] = stats(a, b)
        ImageChops.difference(a, b).point(lambda value: min(255, value * 4)).save(
            OUT / f"diff-{page}-{name.split(' ')[0]}.png"
        )

    def strip(box_real, box_mine, name: str) -> None:
        a = real.crop(box_real)
        b = mine.crop(box_mine)
        canvas = Image.new("RGB", (a.width, a.height * 2 + 8), (250, 248, 245))
        canvas.paste(a, (0, 0))
        canvas.paste(b, (0, a.height + 8))
        canvas.save(OUT / f"stack-{page}-{name}.png")

    strip((0, 0, 1440, 76), (0, 0, 1440, 76), "band")
    for name, (real_box, mine_box) in regions.items():
        if name in ("band",):
            continue
        strip(real_box, mine_box, name.replace(" ", "-"))

print(json.dumps(report, indent=2))
(OUT / "frame-diff.json").write_text(json.dumps(report, indent=2) + "\n")

# Fold the fidelity claim into measure.json so the evidence file is one place.
measure_path = ROOT / "measure.json"
measure = json.loads(measure_path.read_text())
measure["referenceFrameComparison"] = {
    "description": (
        "Mean per-pixel absolute difference (0-255) between the frozen parts of the "
        "mockup render (1440 light) and the shipped app, aligned by content. "
        "Regions are the band, the pets column, the page's own secondary row and "
        "the table card."
    ),
    "references": {
        "vaccinations": "docs/build/shots/t24-pet-section-1440-light.png",
        "appointments": "_build/diagnostics/real-app-appointments-1440-light.png "
        "(probe capture of the current build; no t24 still exists for Appointments)",
    },
    "regions": report,
}
measure_path.write_text(json.dumps(measure, indent=2) + "\n")
print("\nwrote referenceFrameComparison into measure.json")
