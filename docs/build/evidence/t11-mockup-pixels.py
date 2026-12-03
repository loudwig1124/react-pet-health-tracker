#!/usr/bin/env python3
"""t11 — compare rendered geometry against the approved V1 mockup screenshots.

Detects, from the PNGs themselves (not from CSS):
  * the page-title ink bbox (same strings in both: Vaccinations / Appointments);
  * the table card's top border row;
  * the first secondary-control row (select border for Vaccinations, segmented
    pill for Appointments).
Compares the shipped page (docs/build/shots/t11-head-*) with the approved
mockup (docs/design/section-pages/v1-page-head/screenshots/*)."""
from PIL import Image
import json

PAGES = ['vaccinations', 'appointments']
WIDTHS = [1440, 1024]
SHOTS = 'docs/build/shots'
MOCKUPS = 'docs/design/section-pages/v1-page-head/screenshots'
OUT = 'docs/build/evidence/t11-mockup-pixels.json'


def is_ink(pixel, threshold=120):
    luminance = 0.2126 * pixel[0] + 0.7152 * pixel[1] + 0.0722 * pixel[2]
    return luminance < threshold


def title_bbox(image, left, width):
    region = image.crop((left - 4, 92, left + width, 142))
    w, h = region.size
    pixels = region.load()
    xs, ys = [], []
    for y in range(h):
        for x in range(w):
            if is_ink(pixels[x, y]):
                xs.append(x)
                ys.append(y)
    if not xs:
        return None
    return {
        'left': left - 4 + min(xs),
        'top': 92 + min(ys),
        'right': left - 4 + max(xs) + 1,
        'bottom': 92 + max(ys) + 1,
    }


def first_non_background_row(image, x, y_from, y_to):
    background = image.getpixel((x, y_from - 10))
    for y in range(y_from, y_to):
        pixel = image.getpixel((x, y))
        if max(abs(pixel[i] - background[i]) for i in range(3)) > 6:
            return y
    return None


def first_control_row(image, left, y_from, y_to, span=300, min_pixels=90):
    background = image.getpixel((left + span // 2, y_from - 10))
    for y in range(y_from, y_to):
        hits = 0
        for x in range(left, left + span):
            pixel = image.getpixel((x, y))
            if max(abs(pixel[i] - background[i]) for i in range(3)) > 10:
                hits += 1
        if hits >= min_pixels:
            return y
    return None


out = {}
for page in PAGES:
    for width in WIDTHS:
        shipped = Image.open(f'{SHOTS}/t11-head-{width}-light-{page}.png').convert('RGB')
        mockup = Image.open(f'{MOCKUPS}/{page}-{width}-light.png').convert('RGB')
        left = 304 if width == 1440 else 272
        # table card top: x=700 is page background until the card starts in both.
        shipped_table = first_non_background_row(shipped, 700, 200, 400)
        mockup_table = first_non_background_row(mockup, 700, 200, 400)
        shipped_title = title_bbox(shipped, left, 240)
        mockup_title = title_bbox(mockup, left, 240)
        shipped_control = first_control_row(shipped, left, 165, 215)
        mockup_control = first_control_row(mockup, left, 165, 215)
        entry = {
            'page': page,
            'width': width,
            'shipped': {
                'title': shipped_title,
                'tableCardTop': shipped_table,
                'firstControlTop': shipped_control,
            },
            'mockup': {
                'title': mockup_title,
                'tableCardTop': mockup_table,
                'firstControlTop': mockup_control,
            },
            'deltas': {
                'titleTop': None if None in (shipped_title, mockup_title) else shipped_title['top'] - mockup_title['top'],
                'titleBottom': None if None in (shipped_title, mockup_title) else shipped_title['bottom'] - mockup_title['bottom'],
                'titleLeft': None if None in (shipped_title, mockup_title) else shipped_title['left'] - mockup_title['left'],
                'tableCardTop': None if None in (shipped_table, mockup_table) else shipped_table - mockup_table,
                'firstControlTop': None if None in (shipped_control, mockup_control) else shipped_control - mockup_control,
            },
        }
        out[f'{page}-{width}-light'] = entry
        print(page, width, json.dumps(entry['deltas']), '| shipped table', shipped_table, 'mockup table', mockup_table)

json.dump(out, open(OUT, 'w'), indent=2)
print('wrote', OUT)
