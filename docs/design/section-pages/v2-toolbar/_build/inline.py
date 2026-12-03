#!/usr/bin/env python3
"""Inline the SVG sprite and the PetLog mark into v2-toolbar/index.html.

Build-time only. The deliverable (index.html) is self-contained: no network,
no webfont, no sibling file. Re-runnable; it replaces its own markers so the
template in index.html can be edited and re-inlined with:

    python3 _build/inline.py

The icon geometry is Lucide (ISC), extracted once from node_modules and cached
in _build/icons.json alongside this script. The mark is the shipped
public/icon-192.png, base64-encoded in _build/mark.b64.
"""
import json
import pathlib

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
HTML = ROOT / "index.html"

NEEDED = [
    "panel-left",
    "search",
    "moon",
    "sun",
    "layout-grid",
    "plus",
    "calendar-days",
    "chevron-down",
    "chevron-up",
    "circle-check",
    "circle-alert",
    "clock",
    "history",
    "paw-print",
    "cat",
    "dog",
    "squirrel",
    "turtle",
]

icons = json.loads((HERE / "icons.json").read_text())
mark = (HERE / "mark.b64").read_text().strip()

symbols = "\n".join(
    f'    <symbol id="i-{name}" viewBox="0 0 24 24">{icons[name]}</symbol>'
    for name in NEEDED
)
sprite = (
    '  <svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" '
    'style="position:absolute;overflow:hidden" aria-hidden="true" focusable="false">\n'
    "    <defs>\n"
    f"{symbols}\n"
    "    </defs>\n"
    "  </svg>"
)

html = HTML.read_text()

if "<!--__ICON_SPRITE__-->" in html:
    html = html.replace("<!--__ICON_SPRITE__-->", sprite)
if "__MARK_B64__" in html:
    html = html.replace("__MARK_B64__", mark)

HTML.write_text(html)
print(f"inlined {len(NEEDED)} icons + {len(mark)}-char mark into {HTML.name}")
