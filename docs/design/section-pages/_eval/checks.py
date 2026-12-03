#!/usr/bin/env python3
"""Evaluator pixel checks — run with the bundled Python (Pillow).

1. Frozen-band fidelity: every rendered mockup band vs the shipped app
   (live reference captured from dist/ by probe-reference.mjs, same browser).
2. Reference sanity: t24 vs the live build; the t24 sidebar status-line delta
   the designers documented must be the only visible difference.
3. Designer-PNG comparison: their shipped stills vs the evaluator's render of
   the current HTML (catches a still rendered from different HTML).
4. Theme fidelity: dark band vs the t24 dark production still.

Writes _eval/pixel-checks.json.
"""
import json
import os
from PIL import Image, ImageChops
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SECTION = os.path.dirname(HERE)
REPO = os.path.abspath(os.path.join(SECTION, '..', '..', '..'))
SHOTS = os.path.join(REPO, 'docs', 'build', 'shots')

VARIANTS = {'v1': 'v1-page-head', 'v2': 'v2-toolbar', 'v3': 'v3-content-first'}
PAGES = ['vaccinations', 'appointments']
FRAME_SPECS = [(1440, 900), (1024, 768), (900, 800)]


def load(p):
    return Image.open(p).convert('RGB')


def region_diff(a, b, box):
    """Mean absolute per-pixel diff (0..255) over a box; max; share over 8."""
    ca = a.crop(box)
    cb = b.crop(box)
    if ca.size != cb.size:
        raise SystemExit(f'crop size mismatch {ca.size} vs {cb.size}')
    arr = np.abs(np.asarray(ca, dtype=np.int16) - np.asarray(cb, dtype=np.int16))
    mean = float(arr.mean())
    maxv = int(arr.max())
    share8 = float((arr.max(axis=2) > 8).mean() * 100)
    return {'meanAbs': round(mean, 3), 'max': maxv, 'pctPixelsOver8': round(share8, 3), 'box': list(box)}


def file_meta(p):
    return {'path': os.path.relpath(p, REPO), 'sha256': __import__('hashlib').sha256(open(p, 'rb').read()).hexdigest()[:16]}


result = {'generatedAt': __import__('datetime').datetime.utcnow().isoformat() + 'Z', 'checks': {}}

# --- 1/2. frozen frame vs the shipped app -----------------------------------
ref = {
    ('vaccinations', 1440): os.path.join(HERE, 'reference', 'live-app-vaccinations-1440-light.png'),
    ('vaccinations', 1024): os.path.join(HERE, 'reference', 'live-app-vaccinations-1024-light.png'),
    ('appointments', 1440): os.path.join(HERE, 'reference', 'live-app-appointments-1440-light.png'),
    ('appointments', 1024): os.path.join(HERE, 'reference', 'live-app-appointments-1024-light.png'),
}
t24_light = os.path.join(SHOTS, 't24-pet-section-1440-light.png')
t24_dark = os.path.join(SHOTS, 't24-pet-section-1440-dark.png')

result['reference'] = {
    'liveApp': {f'{k[0]}-{k[1]}': file_meta(v) for k, v in ref.items()},
    't24Light': file_meta(t24_light),
    't24Dark': file_meta(t24_dark),
}

stills = {}
for v, d in VARIANTS.items():
    stills[v] = {
        f'{p}-{w}-{t}': os.path.join(SECTION, d, 'screenshots', f'{p}-{w}-{t}.png')
        for p in PAGES
        for w, t in [(1440, 'light'), (1440, 'dark'), (1024, 'light')]
    }

# t24 vs live build (Vaccinations only) — demonstrates the t24 delta claim.
a = load(t24_light)
b = load(ref[('vaccinations', 1440)])
result['reference_check'] = {
    't24_vs_liveBuild_1440_light': {
        'band': region_diff(a, b, (280, 0, 1440, 76)),
        'sidebar': region_diff(a, b, (0, 0, 280, 900)),
        'tableCard': region_diff(a, b, (280, 230, 1440, 660)),
        'filterRow': region_diff(a, b, (280, 156, 1440, 230)),
    }
}

band_checks = {}
for v in VARIANTS:
    band_checks[v] = {}
    for page in PAGES:
        for width in (1440, 1024):
            mine = load(os.path.join(HERE, 'frames', v, f'{page}-{width}x{768 if width == 1024 else 900}-light.png'))
            app = load(ref[(page, width)])
            left = 280 if width == 1440 else 248
            band = region_diff(mine, app, (left, 0, width, 76))
            sidebar = region_diff(mine, app, (0, 0, left, mine.height))
            band_checks[v][f'{page}-{width}-light'] = {'band': band, 'sidebar': sidebar}

result['frozenBand_vs_liveApp'] = band_checks

# t24 dark band (Vaccinations, 1440) vs each mockup's dark band.
dark_checks = {}
t24d = load(t24_dark)
for v in VARIANTS:
    mine = load(os.path.join(HERE, 'frames', v, 'vaccinations-1440x900-dark.png'))
    dark_checks[v] = {
        'band_vs_t24dark': region_diff(mine, t24d, (280, 0, 1440, 76)),
        'sidebar_vs_t24dark': region_diff(mine, t24d, (0, 0, 280, 900)),
    }
result['frozenBand_dark_vs_t24'] = dark_checks

# --- 3. designer stills vs evaluator render ---------------------------------
designer_checks = {}
for v in VARIANTS:
    designer_checks[v] = {}
    for page in PAGES:
        for width, theme in [(1440, 'light'), (1440, 'dark'), (1024, 'light')]:
            height = 900 if width == 1440 else 768
            mine = load(os.path.join(HERE, 'frames', v, f'{page}-{width}x{height}-{theme}.png'))
            theirs = load(stills[v][f'{page}-{width}-{theme}'])
            if mine.size != theirs.size:
                designer_checks[v][f'{page}-{width}-{theme}'] = {'error': f'size {theirs.size} vs {mine.size}'}
                continue
            designer_checks[v][f'{page}-{width}-{theme}'] = region_diff(mine, theirs, (0, 0, width, height))
result['designerStill_vs_evalRender'] = designer_checks

os.makedirs(os.path.join(HERE, 'pixel'), exist_ok=True)
with open(os.path.join(HERE, 'pixel-checks.json'), 'w') as f:
    json.dump(result, f, indent=2)
    f.write('\n')

print('== frozen band vs live app (meanAbs / max / %pixels>8) ==')
for v, states in band_checks.items():
    for state, d in states.items():
        b = d['band']
        print(f'{v} {state:26s} band mean={b["meanAbs"]:6.3f} max={b["max"]:3d} >8={b["pctPixelsOver8"]:5.2f}%   sidebar mean={d["sidebar"]["meanAbs"]:6.3f}')
print('\n== dark band vs t24 dark ==')
for v, d in dark_checks.items():
    print(f'{v} band mean={d["band_vs_t24dark"]["meanAbs"]:6.3f} max={d["band_vs_t24dark"]["max"]:3d}   sidebar mean={d["sidebar_vs_t24dark"]["meanAbs"]:6.3f}')
print('\n== t24 vs live build ==')
for k, d in result['reference_check']['t24_vs_liveBuild_1440_light'].items():
    print(f'{k:12s} mean={d["meanAbs"]:6.3f} max={d["max"]:3d} >8={d["pctPixelsOver8"]:5.2f}%')
print('\n== designer still vs evaluator render ==')
for v, states in designer_checks.items():
    for state, d in states.items():
        if 'error' in d:
            print(f'{v} {state:26s} {d["error"]}')
        else:
            print(f'{v} {state:26s} mean={d["meanAbs"]:6.3f} max={d["max"]:3d} >8={d["pctPixelsOver8"]:5.2f}%')
