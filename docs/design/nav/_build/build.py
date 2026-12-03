#!/usr/bin/env python3
"""Build the three PetLog top-navigation mockups as self-contained HTML.

Sources in this folder are build inputs only; the emitted `index.html` in each
direction folder contains everything inline (CSS, SVG, base64 mark, JS) so it
renders from `file://` with no network and no app source change.

Usage:  python3 docs/design/nav/_build/build.py
"""

from __future__ import annotations

import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
NAV_ROOT = HERE.parent

MARK = "data:image/png;base64," + (HERE / "mark.b64").read_text().strip()
ICONS = json.loads((HERE / "icons.json").read_text())
BASE_CSS = (HERE / "base.css").read_text()
SHARED_JS = (HERE / "shared.js").read_text()
SIDEBAR_TEMPLATE = (HERE / "sidebar.html").read_text()
PAGE_HOME = (HERE / "page-home.html").read_text()
PAGE_PET = (HERE / "page-pet.html").read_text()
PAGE_APPOINTMENTS = (HERE / "page-appointments.html").read_text()
PAGE_HOUSEHOLD_VACCINATIONS = (HERE / "page-vaccinations-household.html").read_text()

ICON_RE = re.compile(r"\{\{icon:([a-z0-9-]+)\}\}")


def icon(name: str, klass: str = "") -> str:
    geometry = ICONS[name]
    cls = f' class="{klass}"' if klass else ""
    return (
        f'<svg{cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" '
        f'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" '
        f'aria-hidden="true">{geometry}</svg>'
    )


def expand_icons(text: str) -> str:
    return ICON_RE.sub(lambda match: icon(match.group(1)), text)


JOIN = "\n      "


def nav_badge() -> str:
    return (
        '<span class="nav-badge" title="2 overdue · 3 due soon" '
        'aria-label="5 doses need attention">5</span>'
    )


SECTIONS = [
    ("home", "Home", "layout-dashboard", False),
    ("appointments", "Appointments", "calendar-days", False),
    ("vaccinations", "Vaccinations", "syringe", True),
    ("records", "Health Records", "file-heart", False),
    ("journal", "Journal", "notebook-pen", False),
]


def nav_markup(link_class: str, with_icons: bool, hide_home: bool = False) -> str:
    """All five sections once; the promoted direction hides the item that has
    already become the h1, so the section is never named twice in the band."""
    items = []
    for key, label, icon_name, has_badge in SECTIONS:
        active = ' aria-current="page"' if key == "home" else ""
        hidden = " hidden" if hide_home and key == "home" else ""
        parts = []
        if with_icons:
            parts.append(icon(icon_name))
        parts.append(f"<span>{label}</span>")
        if has_badge:
            parts.append(nav_badge())
        items.append(
            f'<a class="{link_class}" href="#" data-nav="{key}"{active}{hidden}>{"".join(parts)}</a>'
        )
    return JOIN.join(items)


def theme_toggle() -> str:
    return (
        '<button class="icon-btn theme-toggle js-theme-toggle" type="button" '
        'aria-label="Switch to dark theme" title="Switch to dark theme">'
        f'<span class="theme-icon theme-icon--light">{icon("moon")}</span>'
        f'<span class="theme-icon theme-icon--dark">{icon("sun")}</span>'
        "</button>"
    )


def owner_avatar() -> str:
    return (
        '<a class="owner-avatar" href="#" aria-label="Profile — Daniel Ludwig" '
        'title="Profile — Daniel Ludwig">D</a>'
    )


HOME_ACTION = (
    '<button class="btn btn--primary home-action" type="button">'
    f'{icon("notebook-pen")}Quick log</button>'
)


# ------------------------------------------------------------------ headers

TITLE_BAND_HEADER = f"""<header class="topbar topbar--title-band" data-testid="app-header">
  <div class="band">
    <div class="band-identity">
      <button class="band-toggle js-sidebar-toggle" type="button" aria-label="Collapse sidebar" aria-pressed="true" title="Collapse sidebar">{icon("panel-left")}</button>
      <span class="band-rule" aria-hidden="true"></span>
      <div class="band-title">
        <p class="overline js-overline">Household · 6 pets</p>
        <h1 class="band-h1 js-title" data-testid="page-title">Home</h1>
      </div>
    </div>
    <nav class="band-nav" aria-label="Sections">
      {nav_markup("nav-item", with_icons=True, hide_home=True)}
    </nav>
    <div class="band-actions">
      <button class="search-trigger" type="button" aria-label="Search and commands" title="Search and commands">{icon("search")}<span class="search-label">Search</span></button>
      {theme_toggle()}
      {owner_avatar()}
    </div>
  </div>
</header>"""

WEIGHT_AIR_HEADER = f"""<header class="topbar topbar--weight-air" data-testid="app-header">
  <h1 class="sr-only js-title" data-testid="page-title">Home</h1>
  <div class="navfirst-inner">
    <div class="scope">
      <span class="overline scope-label">Household</span>
      <span class="scope-chip">
        <span class="pet-avatar avatar--xs tint-0">{icon("paw-print")}<span class="pet-initial">B</span></span>
        <span class="js-petname">Bella</span>
        {icon("chevron-down")}
      </span>
    </div>
    <span class="scope-rule" aria-hidden="true"></span>
    <nav class="navfirst-nav" aria-label="Sections">
      {nav_markup("nav-link", with_icons=False)}
    </nav>
    <div class="navfirst-actions">
      <button class="icon-btn" type="button" aria-label="Search and commands" title="Search and commands">{icon("search")}</button>
      {theme_toggle()}
      {owner_avatar()}
    </div>
  </div>
</header>"""

MASTHEAD_HEADER = f"""<header class="topbar topbar--masthead" data-testid="app-header">
  <div class="masthead-row">
    <div class="masthead-title">
      <p class="overline masthead-overline js-overline">Household · 6 pets</p>
      <div class="masthead-line">
        <h1 class="masthead-h1 js-title" data-testid="page-title">Home</h1>
        <p class="masthead-meta js-meta">Wednesday 2 December 2026</p>
      </div>
    </div>
    <div class="masthead-actions">
      <button class="search-trigger" type="button" aria-label="Search and commands" title="Search and commands">{icon("search")}<span class="search-label">Search</span></button>
      {theme_toggle()}
      {owner_avatar()}
    </div>
  </div>
  <div class="shelf-row">
    <nav class="shelf-nav" aria-label="Sections">
      {nav_markup("shelf-link", with_icons=False, hide_home=True)}
    </nav>
    <div class="shelf-actions">
      <button class="btn btn--primary shelf-action action-home" type="button">{icon("notebook-pen")}Quick log</button>
      <button class="btn btn--primary shelf-action action-pet" type="button">{icon("plus")}Add vaccination</button>
    </div>
  </div>
</header>"""

SCOPE_BAND_HEADER = f"""<header class="topbar topbar--scope-band" data-testid="app-header">
  <div class="scope-band">
    <div class="scope-left">
      <a class="scope-brand" href="#" aria-label="PetLog — Home"><img class="scope-mark" src="{MARK}" width="30" height="30" alt="" /></a>
      <div class="scope-title">
        <p class="overline scope-overline js-overline">6 pets · 2 overdue</p>
        <h1 class="scope-h1 js-title" data-testid="page-title">Household</h1>
      </div>
    </div>
    <nav class="scope-nav" aria-label="Sections">
      {nav_markup("nav-item", with_icons=True)}
    </nav>
    <div class="scope-right">
      <button class="search-trigger" type="button" aria-label="Search and commands" title="Search and commands">{icon("search")}<span class="search-label">Search</span></button>
      {theme_toggle()}
      {owner_avatar()}
      <button class="scope-toggle js-sidebar-toggle" type="button" aria-label="Collapse sidebar" aria-pressed="true" title="Collapse sidebar">{icon("panel-left")}</button>
    </div>
  </div>
</header>"""

HEADERS = {
    "01-title-band": TITLE_BAND_HEADER,
    "02-weight-air": WEIGHT_AIR_HEADER,
    "03-masthead": MASTHEAD_HEADER,
    "04-scope-band": SCOPE_BAND_HEADER,
}

# ------------------------------------------------------------------ sidebar

PETS = [
    ("bella", "Bella", "tint-0", "paw-print", "1 overdue", "overdue"),
    ("coco", "Coco", "tint-0", "paw-print", "1 due soon", "duesoon"),
    ("juniper", "Juniper", "tint-3", "rabbit", "Up to date", "uptodate"),
    ("miso", "Miso", "tint-1", "cat", "1 due soon", "duesoon"),
    ("nala", "Nala", "tint-1", "cat", "1 overdue", "overdue"),
    ("pepper", "Pepper", "tint-2", "rabbit", "1 due soon", "duesoon"),
]


def pet_rows() -> str:
    rows = []
    for pet_id, name, tint, glyph, status, dot in PETS:
        rows.append(
            f'<a class="pet-row" href="#" data-pet="{pet_id}" title="{name} — {status}">'
            f'<span class="pet-avatar {tint}">{icon(glyph)}<span class="pet-initial">{name[0]}</span></span>'
            f'<span class="pet-text"><span class="pet-name">{name}</span>'
            f'<span class="pet-status"><span class="dot dot--{dot}" aria-hidden="true"></span>{status}</span></span>'
            "</a>"
        )
    return JOIN.join(rows)


SIDEBAR_TOGGLE = (
    '<button class="sidebar-toggle js-sidebar-toggle" type="button" '
    'aria-label="Collapse sidebar" aria-pressed="true" title="Collapse sidebar">'
    f'{icon("panel-left")}</button>'
)
RAIL_TOGGLE = (
    '<button class="rail-only rail-tile js-sidebar-toggle" type="button" '
    'aria-label="Expand sidebar" aria-pressed="false" title="Expand sidebar">'
    f'{icon("panel-left")}</button>'
)


def brand_row(toggle_in_sidebar: bool) -> str:
    return (
        '<div class="brand-row">'
        '<a class="brand" href="#" aria-label="PetLog — Home">'
        f'<img class="brand-mark" src="{MARK}" alt="" width="32" height="32" />'
        '<span class="wordmark" role="img" aria-label="PetLog">'
        '<span class="wm-pet">Pet</span><span class="wm-log">Log</span></span>'
        '</a>'
        + (SIDEBAR_TOGGLE if toggle_in_sidebar else "")
        + "</div>"
    )


def build_sidebar(toggle_in_sidebar: bool, show_brand: bool = True) -> str:
    html = SIDEBAR_TEMPLATE
    html = html.replace("{{BRAND_ROW}}", brand_row(toggle_in_sidebar) if show_brand else "")
    html = html.replace("{{RAIL_TOGGLE}}", RAIL_TOGGLE if toggle_in_sidebar else "")
    html = html.replace("{{PET_ROWS}}", pet_rows())
    return expand_icons(html)


# ------------------------------------------------------------------- build

DIRECTIONS = [
    {
        "folder": "01-title-band",
        "number": "01",
        "name": "Title Band",
        "css": "dir-01.css",
        "header": TITLE_BAND_HEADER,
        "sidebar_toggle": False,
        "sidebar_brand": True,
        "home_action": False,
        "title_home": "Home",
        "overline_home": "Household · 6 pets",
        "overline_pet": "Dog · Golden Retriever mix",
        "nav_mode": "promote",
        "title_mode": "section",
        "active_series": True,
    },
    {
        "folder": "02-weight-air",
        "number": "02",
        "name": "Weight & Air",
        "css": "dir-02.css",
        "header": WEIGHT_AIR_HEADER,
        "sidebar_toggle": True,
        "sidebar_brand": True,
        "home_action": False,
        "title_home": "Home",
        "overline_home": "Household · 6 pets",
        "overline_pet": "Dog · Golden Retriever mix",
        "nav_mode": "inline",
        "title_mode": "none",
        "active_series": True,
    },
    {
        "folder": "03-masthead",
        "number": "03",
        "name": "Masthead",
        "css": "dir-03.css",
        "header": MASTHEAD_HEADER,
        "sidebar_toggle": True,
        "sidebar_brand": True,
        "home_action": False,
        "title_home": "Home",
        "overline_home": "Household · 6 pets",
        "overline_pet": "Dog · Golden Retriever mix",
        "nav_mode": "promote",
        "title_mode": "section",
        "active_series": False,
    },
    {
        "folder": "04-scope-band",
        "number": "04",
        "name": "Scope Band",
        "css": "dir-04.css",
        "header": SCOPE_BAND_HEADER,
        "sidebar_toggle": False,
        "sidebar_brand": False,
        "home_action": True,
        "title_home": "Household",
        "overline_home": "6 pets · 2 overdue",
        "overline_pet": "Dog · 5 y",
        "nav_mode": "inline",
        "title_mode": "scope",
        "active_series": True,
    },
]

HTML_TEMPLATE = """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>PetLog · {number} {name} — top navigation</title>
  <!--
    Self-contained PetLog shell mockup — direction {number} “{name}”.
    Everything is inline: tokens copied from src/styles/tokens.css, Lucide
    geometry inlined, the PetLog mark embedded as a PNG data URI. No CDN, no
    webfont, no network request, and no app source file is imported.

    States (URL parameters, all optional):
      ?screen=pet          Bella → Vaccinations (h1 = Bella, nav = Vaccinations)
      ?theme=dark          dark token set
      ?sidebar=rail        user-collapsed 72 px rail
      ?hover=appointments  hover treatment on that nav item (for stills)
    Screens are 1440×900 (and 1024×768 rail); design floor is 1024.
  -->
  <style>
{BASE_CSS}

{DIR_CSS}
  </style>
</head>
<body class="dir-{number}" data-screen="home" data-nav-mode="{NAV_MODE}" data-title-mode="{TITLE_MODE}" data-title-home="{TITLE_HOME}" data-overline-home="{OVERLINE_HOME}" data-overline-pet="{OVERLINE_PET}">
  <div class="app">
{build_sidebar}
    <main class="main">
{header}
      <div class="scroll">
        <div class="content">
{page_home}
{page_pet}
{page_appointments}
{page_household_vaccinations}
        </div>
      </div>
    </main>
  </div>
  <script>
{JS}
  </script>
</body>
</html>
"""


def main() -> None:
    page_pet = expand_icons(PAGE_PET)

    for direction in DIRECTIONS:
        header = expand_icons(direction["header"]).replace("{{MARK}}", MARK)
        sidebar = build_sidebar(
            direction["sidebar_toggle"], show_brand=direction["sidebar_brand"]
        )
        home_action = HOME_ACTION if direction["home_action"] else ""
        page_home = expand_icons(PAGE_HOME.replace("{{HOME_ACTION}}", home_action))
        if direction["active_series"]:
            page_appointments = expand_icons(PAGE_APPOINTMENTS)
            page_household_vaccinations = expand_icons(PAGE_HOUSEHOLD_VACCINATIONS)
        else:
            page_appointments = ""
            page_household_vaccinations = ""
        dir_css = (HERE / direction["css"]).read_text()
        html = HTML_TEMPLATE.format(
            number=direction["number"],
            name=direction["name"],
            NAV_MODE=direction["nav_mode"],
            TITLE_HOME=direction["title_home"],
            OVERLINE_HOME=direction["overline_home"],
            OVERLINE_PET=direction["overline_pet"],
            TITLE_MODE=direction["title_mode"],
            BASE_CSS=BASE_CSS.rstrip(),
            DIR_CSS=dir_css.rstrip(),
            build_sidebar=sidebar.rstrip(),
            header=header.rstrip(),
            page_home=page_home.rstrip(),
            page_pet=page_pet.rstrip(),
            page_appointments=page_appointments.rstrip(),
            page_household_vaccinations=page_household_vaccinations.rstrip(),
            JS=SHARED_JS.rstrip(),
        )
        target = NAV_ROOT / direction["folder"] / "index.html"
        target.write_text(html)
        print(f"wrote {target.relative_to(NAV_ROOT.parent.parent.parent)} ({len(html):,} bytes)")


if __name__ == "__main__":
    main()
