#!/usr/bin/env python3
"""Compose 04's compare.png: nav 01, nav 02 and nav 04 at one identical crop.

Build-time only. The three source PNGs are the shipped 1440x900 light Home
frames; the crop (x 240-1440, y 0-100) is the same for all three and is not
scaled, so the band heights and the nav item positions are directly comparable.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
NAV = HERE.parent
OUT = NAV / "04-scope-band" / "compare.png"

PAPER = (250, 248, 245)
INK = (27, 26, 24)
MUTED = (107, 102, 96)
HAIRLINE = (236, 231, 225)
ACCENT = (14, 107, 95)
SURFACE = (255, 255, 255)

LEFT = 240
CROP = (LEFT, 0, 1440, 100)
ROW_H = CROP[3] - CROP[1]
GAP = 14
TOP = 58
BOTTOM = 30

ROWS = [
    (
        "01 · Title Band",
        "section promoted to h1 → 4 links left",
        NAV / "01-title-band" / "home-light-1440.png",
    ),
    (
        "02 · Weight & Air",
        "no title · 5 links · 16 px active + dot",
        NAV / "02-weight-air" / "home-light-1440.png",
    ),
    (
        "04 · Scope Band",
        "scope title · 5 links levelled 13/500",
        NAV / "04-scope-band" / "home-light-1440.png",
    ),
]


def load_font(size, bold=False):
    candidates = [
        "/System/Library/Fonts/SFNS.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
        "/System/Library/Fonts/Supplemental/Arial.ttf",
    ]
    for candidate in candidates:
        if Path(candidate).exists():
            try:
                return ImageFont.truetype(candidate, size)
            except OSError:
                continue
    return ImageFont.load_default()


TITLE_FONT = load_font(15)
NAME_FONT = load_font(13)
NOTE_FONT = load_font(10)
SMALL_FONT = load_font(10)

width = 1440
height = TOP + len(ROWS) * (ROW_H + GAP) + BOTTOM
canvas = Image.new("RGB", (width, height), PAPER)
draw = ImageDraw.Draw(canvas)

draw.text((16, 16), "BAND COMPARISON", font=TITLE_FONT, fill=INK)
draw.text(
    (170, 19),
    "identical crop  ·  x 240–1440  ·  y 0–100  ·  no scaling  ·  1440 light Home (active Home)",
    font=NOTE_FONT,
    fill=MUTED,
)
draw.line((16, 44, width - 16, 44), fill=HAIRLINE, width=1)

for index, (name, note, png) in enumerate(ROWS):
    row_top = TOP + index * (ROW_H + GAP)
    crop = Image.open(png).convert("RGB").crop(CROP)
    canvas.paste(crop, (LEFT, row_top))

    # A quiet label column, aligned with the band's vertical centre.
    draw.rectangle((16, row_top + 18, 20, row_top + 18 + 28), fill=ACCENT)
    draw.text((30, row_top + 16), name, font=NAME_FONT, fill=INK)
    draw.text((30, row_top + 34), note, font=NOTE_FONT, fill=MUTED)

    # Row separator only in the label column; the cropped app keeps its own edge.
    if index < len(ROWS) - 1:
        y = row_top + ROW_H + GAP // 2
        draw.line((16, y, LEFT - 16, y), fill=HAIRLINE, width=1)

# The crop edge line makes the shared crop explicit.
draw.line((LEFT, 44, LEFT, height - BOTTOM + 6), fill=HAIRLINE, width=1)

draw.text(
    (16, height - BOTTOM + 8),
    "Sources: 01-title-band / 02-weight-air / 04-scope-band · home-light-1440.png. "
    "Shared crop rectangle, no scaling; composed from the shipped PNGs.",
    font=SMALL_FONT,
    fill=MUTED,
)

canvas.save(OUT)
print(f"wrote {OUT.relative_to(NAV.parent.parent.parent)} ({canvas.width}x{canvas.height})")
