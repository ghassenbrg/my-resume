#!/usr/bin/env python3
"""Build the trimmed web fonts in assets/fonts from the full files in
scripts/fonts/web-src.

The full variable fonts carry every weight from thin to black and every
optical size. The site uses a narrow part of that, so each file is cut down
to the range the styles ask for. The look does not change.

Run after changing which weights or sizes the styles use:

    /usr/local/bin/python3 scripts/fonts/build-web-fonts.py

Needs fontTools and brotli. Check what the page really renders first
(family, style, weight, size of every text node); a weight outside a range
below would be drawn with a faked bold.
"""
import io
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "scripts/fonts/web-src"
OUT = ROOT / "assets/fonts"

# (source, axis limits, output). A (min, max) pair keeps the axis variable
# within that range; a single number fixes it.
JOBS = [
    # Serif headings: weights 400 to 500, product titles at 700, never below 21px.
    ("newsreader-latin-opsz-normal.woff2", {"wght": (400, 700), "opsz": (18, 72)}, "newsreader-latin-trim-normal.woff2"),
    # Italic: the hero headline and one emphasised word in the contact card.
    ("newsreader-latin-opsz-italic.woff2", {"wght": 400, "opsz": 36}, "newsreader-latin-trim-italic.woff2"),
    # Text: weights 400 to 700; optical size kept for the large uses.
    ("inter-latin-opsz-normal.woff2", {"wght": (400, 700)}, "inter-latin-trim-normal.woff2"),
]

for source, limits, output in JOBS:
    font = instancer.instantiateVariableFont(TTFont(SRC / source), limits)
    font.flavor = "woff2"
    data = io.BytesIO()
    font.save(data)
    (OUT / output).write_bytes(data.getvalue())
    before = (SRC / source).stat().st_size
    print(f"{output}: {before / 1024:.0f} kB -> {len(data.getvalue()) / 1024:.0f} kB")
