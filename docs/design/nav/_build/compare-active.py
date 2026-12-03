#!/usr/bin/env python3
"""t7 contact sheet: rows = 01/02/04, columns = Home/Appointments/Vaccinations.

Every cell is the same crop (x 240-1440, y 0-100) from a shipped 1440x900 light
screen; nothing is scaled. The left gutter and the top header are outside the
crop so the three band frames stay directly comparable.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
NAV = HERE.parent
OUT = NAV / "compare-active.png"

PAPER = (250, 248, 245)
INK = (27, 26, 24)
MUTED = (107, 102, 96)
HAIRLINE = (236, 231, 225)
ACCENT = (14, 107, 95)

CROP = (240, 0, 1440, 100)
CROP_W = CROP[2] - CROP[0]
CROP_H = CROP[3] - CROP[1]
GUTTER = 176
GAP = 12
MARGIN = 14
HEADER_H = 42
COL_HEADER_H = 24
FOOTER_H = 26

COLUMNS = [
    ("HOME", "home-light-1440.png"),
    ("APPOINTMENTS", "active-appointments-1440.png"),
    ("VACCINATIONS", "active-vaccinations-1440.png"),
]
ROWS = [
    ("01 · Title Band", "title changes, 4 links left"),
    ("02 · Weight & Air", "no title, active grows"),
    ("04 · Scope Band", "scope title, 5 links"),
]
DIRS = ["01-title-band", "02-weight-air", "04-scope-band"]

left = MARGIN + GUTTER + GAP
width = left + len(COLUMNS) * CROP_W + (len(COLUMNS) - 1) * GAP + MARGIN
rows_top = MARGIN + HEADER_H + COL_HEADER_H
height = rows_top + len(ROWS) * CROP_H + (len(ROWS) - 1) * GAP + FOOTER_H + MARGIN

canvas = Image.new("RGB", (width, height), PAPER)
draw = ImageDraw.Draw(canvas)


def load_font(size):
    for candidate in [
        "/System/Library/Fonts/SFNS.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
        "/System/Library/Fonts/Supplemental/Arial.ttf",
    ]:
        if Path(candidate).exists():
            try:
                return ImageFont.truetype(candidate, size)
            except OSError:
                continue
    return ImageFont.load_default()


TITLE = load_font(15)
SUB = load_font(10)
COL = load_font(11)
ROW = load_font(12)
NOTE = load_font(9)
FOOT = load_font(10)

draw.text((MARGIN, 14), "ACTIVE-STATE SERIES", font=TITLE, fill=INK)
draw.text(
    (MARGIN + 190, 17),
    "rows = direction · columns = current section · identical crop x 240–1440, y 0–100 · no scaling · 1440 light",
    font=SUB,
    fill=MUTED,
)

for index, (column_name, _) in enumerate(COLUMNS):
    x = left + index * (CROP_W + GAP)
    draw.text((x + CROP_W // 2 - 30, MARGIN + HEADER_H + 6), column_name, font=COL, fill=MUTED)

for row_index, (name, note) in enumerate(ROWS):
    y = rows_top + row_index * (CROP_H + GAP)
    for col_index, (_, filename) in enumerate(COLUMNS):
        source = NAV / DIRS[row_index] / filename
        crop = Image.open(source).convert("RGB").crop(CROP)
        x = left + col_index * (CROP_W + GAP)
        canvas.paste(crop, (x, y))
        draw.line((x, y + CROP_H, x + CROP_W, y + CROP_H), fill=HAIRLINE, width=1)

    draw.rectangle((MARGIN, y + 20, MARGIN + 3, y + 46), fill=ACCENT)
    draw.text((MARGIN + 12, y + 18), name, font=ROW, fill=INK)
    draw.text((MARGIN + 12, y + 35), note, font=NOTE, fill=MUTED)

    if row_index < len(ROWS) - 1:
        line_y = y + CROP_H + GAP // 2
        draw.line((MARGIN, line_y, left - GAP, line_y), fill=HAIRLINE, width=1)

draw.text(
    (MARGIN, height - FOOTER_H + 2),
    "Max shift of a non-active link: 01 80.5 px · 02 27.3 px · 04 1.4 px   |   "
    "row width change: 01 64.4 px · 02 11.9 px · 04 1.6 px",
    font=FOOT,
    fill=MUTED,
)

canvas.save(OUT)
print(f"wrote {OUT.relative_to(NAV.parent.parent.parent)} ({canvas.width}x{canvas.height})")
