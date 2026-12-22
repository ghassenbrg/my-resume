#!/usr/bin/env python3
"""Build the trimmed web fonts in assets/fonts from the full files in
scripts/fonts/web-src.

The full variable fonts carry every weight from thin to black. The site uses
a narrow part of that, so each file is cut down to the range the styles ask
for. The Japanese and Arabic display faces are cut to the characters listed
in display-glyphs.json (write that first: node scripts/fonts/display-glyphs.mjs).

Run after changing which weights the styles use, or when the display-glyph
test fails:

    node scripts/fonts/display-glyphs.mjs
    /usr/local/bin/python3 -I scripts/fonts/build-web-fonts.py

Needs fontTools and brotli. Check what the page really renders afterwards
(family and weight of every text node); a weight outside a range below would
be drawn with a faked bold or a fallback face.
"""
import io
import json
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "scripts/fonts/web-src"
OUT = ROOT / "assets/fonts"


def save(font, output, before):
    font.flavor = "woff2"
    data = io.BytesIO()
    font.save(data)
    (OUT / output).write_bytes(data.getvalue())
    print(f"{output}: {before / 1024:.0f} kB -> {len(data.getvalue()) / 1024:.0f} kB")


# (source, axis limits, output). A (min, max) pair keeps the axis variable
# within that range; a single number fixes it.
TRIMS = [
    # Display: the name and titles at 300, small headings and labels up to 500.
    ("inter-tight-latin-wght-normal.woff2", {"wght": (300, 500)}, "inter-tight-latin-trim.woff2"),
    # Text: 400 to 600; optical size kept for the larger uses.
    ("inter-latin-opsz-normal.woff2", {"wght": (400, 600)}, "inter-latin-trim.woff2"),
]
for source, limits, output in TRIMS:
    font = instancer.instantiateVariableFont(TTFont(SRC / source), limits)
    save(font, output, (SRC / source).stat().st_size)

# (source, key in display-glyphs.json, layout features, output). Arabic keeps
# every layout feature, so letters still join and marks such as the shadda
# still sit on their letter. Japanese needs none for horizontal headings; the
# vertical-writing and width variants would triple the file.
GLYPHS = json.loads((ROOT / "scripts/fonts/display-glyphs.json").read_text(encoding="utf-8"))
SUBSETS = [
    ("noto-sans-jp-light-jis.woff2", "ja", [], "noto-sans-jp-light-display.woff2"),
    ("ibm-plex-sans-arabic-light.woff2", "ar", ["*"], "ibm-plex-sans-arabic-light-display.woff2"),
]
for source, key, features, output in SUBSETS:
    font = TTFont(SRC / source)
    options = subset.Options()
    options.layout_features = features
    options.name_IDs = [1, 2, 4, 6]
    options.notdef_outline = True
    cutter = subset.Subsetter(options)
    cutter.populate(text=GLYPHS[key])
    cutter.subset(font)
    missing = [char for char in GLYPHS[key] if ord(char) not in font.getBestCmap()]
    if missing:
        print(f"  {output}: no glyph for {''.join(missing)} (drawn with the device's font)")
    save(font, output, (SRC / source).stat().st_size)
