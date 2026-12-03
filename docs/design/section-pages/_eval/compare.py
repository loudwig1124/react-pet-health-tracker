#!/usr/bin/env python3
"""Evaluator comparison sheets — 1:1 crops, zero scaling, captions with the
measured table-top y. Produces the three required deliverable sheets in
docs/design/section-pages/ plus a supplementary Today-vs-variants sheet.

Run with the bundled Python (Pillow):
  /Users/daniel/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/python/bin/python3 \
    docs/design/section-pages/_eval/compare.py
"""
import json
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SECTION = os.path.dirname(HERE)

FONT_CANDIDATES = [
    '/System/Library/Fonts/Supplemental/Arial.ttf',
    '/System/Library/Fonts/Supplemental/Helvetica.ttf',
    '/System/Library/Fonts/Helvetica.ttc',
    '/Library/Fonts/Arial.ttf',
]


def font(size, bold=False):
    for path in FONT_CANDIDATES:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except OSError:
                continue
    return ImageFont.load_default(size=size)


F_TITLE = font(30, True)
F_SUB = font(17)
F_PAGE = font(21, True)
F_CAPTION = font(16, True)
F_DETAIL = font(14)
F_FOOT = font(13)

INK = (27, 26, 24)
MUTED = (107, 102, 96)
PAPER = (250, 248, 245)
CARD = (255, 255, 255)
HAIRLINE = (236, 231, 225)
ACCENT = (14, 107, 95)

VARIANT_LABELS = {'v1': 'V1 page head', 'v2': 'V2 unified toolbar', 'v3': 'V3 content-first'}
PAGES = [('vaccinations', 'Vaccinations — pet scope, Bella, 8 rows'), ('appointments', 'Appointments — pet scope, Bella, 1 visit')]
FRAMES = {
    '1440-light': {'width': 1440, 'height': 900, 'theme': 'light', 'left': 280, 'crop_y': (0, 500)},
    '1440-dark': {'width': 1440, 'height': 900, 'theme': 'dark', 'left': 280, 'crop_y': (0, 500)},
    '1024-light': {'width': 1024, 'height': 768, 'theme': 'light', 'left': 248, 'crop_y': (0, 500)},
}

with open(os.path.join(HERE, 'measure-eval.json')) as f:
    MEASURE = json.load(f)
with open(os.path.join(HERE, 'reference-app.json')) as f:
    REF = json.load(f)


def measured(variant, page, frame):
    return MEASURE['variants'][variant]['states'][f'{page}-{frame["width"]}x{frame["height"]}-{frame["theme"]}']


def today_table_top(page, width):
    """Table-card top of the shipped app (live reference), for the caption delta."""
    return REF['pages'][f'{page}-{width}']['card']['top']


def variant_frame(variant, page, frame):
    path = os.path.join(HERE, 'frames', variant, f'{page}-{frame["width"]}x{frame["height"]}-{frame["theme"]}.png')
    img = Image.open(path).convert('RGB')
    left = frame['left']
    y0, y1 = frame['crop_y']
    return img.crop((left, y0, frame['width'], y1))


def caption(variant, page, frame):
    m = measured(variant, page, frame)
    table_top = m['table']['top']
    first_row = m['table']['firstRow']['top'] if m['table']['firstRow'] else None
    delta = round(table_top - today_table_top(page, frame['width']))
    delta_text = f'+{delta}' if delta > 0 else str(delta)
    line1 = f"{VARIANT_LABELS[variant]} — table top y={int(table_top)} ({delta_text} vs today {int(today_table_top(page, frame['width']))})"
    line2 = f"first row y={int(first_row)} · action {m['action']['rect']['width']:g}×{m['action']['rect']['height']:g} at x={m['action']['rect']['left']:g}, y={m['action']['rect']['top']:g}"
    return line1, line2


def sheet(frame_key, path, extra_today=False):
    frame = FRAMES[frame_key]
    variants = ['v1', 'v2', 'v3']
    panel_w = frame['width'] - frame['left']
    panel_h = frame['crop_y'][1] - frame['crop_y'][0]
    gutter = 24
    margin = 32
    caption_h = 62
    page_label_h = 52
    header_h = 104
    row_gap = 30
    cols = variants + (['today'] if extra_today else [])
    width = margin * 2 + len(cols) * panel_w + (len(cols) - 1) * gutter
    height = (
        header_h
        + len(PAGES) * (page_label_h + caption_h + panel_h)
        + (len(PAGES) - 1) * row_gap
        + 78
    )
    canvas = Image.new('RGB', (width, height), (255, 255, 255))
    draw = ImageDraw.Draw(canvas)

    # header
    title = f"PetLog — section pages, {frame_key.replace('-', ' ')} — evaluator comparison"
    draw.text((margin, 26), title, font=F_TITLE, fill=INK)
    sub = (
        f"All panels are the same {panel_w}×{panel_h} crop at 1:1 (x {frame['left']}–{frame['width']}, y {frame['crop_y'][0]}–{frame['crop_y'][1]}), no scaling.  "
        "Table top = table-card border-box top of the rendered mockup; today = shipped build (live reference)."
    )
    draw.text((margin, 66), sub, font=F_SUB, fill=MUTED)

    y = header_h
    for page, page_label in PAGES:
        draw.text((margin, y), page_label, font=F_PAGE, fill=INK)
        y += page_label_h
        for col, variant in enumerate(cols):
            x = margin + col * (panel_w + gutter)
            if variant == 'today':
                img = Image.open(os.path.join(HERE, 'reference', f'live-app-{page}-{frame["width"]}-light.png')).convert('RGB')
                crop = img.crop((frame['left'], frame['crop_y'][0], frame['width'], frame['crop_y'][1]))
                line1 = f"TODAY (shipped build) — table top y={int(REF['pages'][f'{page}-{frame['width']}']['card']['top'])}"
                line2 = f"orphan action at x={REF['pages'][f'{page}-{frame['width']}']['toolbar']['primary']['left']:g}, y={REF['pages'][f'{page}-{frame['width']}']['toolbar']['primary']['top']:g} · no visible title"
                label1, label2 = line1, line2
            else:
                crop = variant_frame(variant, page, frame)
                label1, label2 = caption(variant, page, frame)
            draw.text((x, y), label1, font=F_CAPTION, fill=INK)
            draw.text((x, y + 24), label2, font=F_DETAIL, fill=MUTED)
            draw.rectangle([x - 1, y + caption_h - 1, x + panel_w, y + caption_h + panel_h], outline=HAIRLINE)
            canvas.paste(crop, (x, y + caption_h))
            # accent tab per column
            draw.rectangle([x, y + caption_h, x + 4, y + caption_h + 26], fill=ACCENT)
        y += caption_h + panel_h + row_gap

    footer = (
        "Rendered by evaluator from file:// with Playwright Chromium, deviceScaleFactor 1. "
        "Captions carry the evaluator's own measurements (measure-eval.json); designer stills were never used."
    )
    draw.text((margin, height - 38), footer, font=F_FOOT, fill=MUTED)
    canvas.save(path)
    print('wrote', os.path.relpath(path, SECTION), canvas.size)


sheet('1440-light', os.path.join(SECTION, 'compare-1440-light.png'))
sheet('1440-dark', os.path.join(SECTION, 'compare-1440-dark.png'))
sheet('1024-light', os.path.join(SECTION, 'compare-1024-light.png'))
sheet('1440-light', os.path.join(HERE, 'compare-today-1440-light.png'), extra_today=True)
