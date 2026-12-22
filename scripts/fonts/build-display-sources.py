#!/usr/bin/env python3
"""Prepare the Japanese and Arabic display sources in scripts/fonts/web-src.

Usage:
    /usr/local/bin/python3 -I scripts/fonts/build-display-sources.py \
        <NotoSansJP[wght].ttf> <IBMPlexSansArabic-Light.ttf>

Sources (SIL Open Font License 1.1):
    https://github.com/google/fonts/raw/main/ofl/notosansjp/NotoSansJP%5Bwght%5D.ttf
    https://github.com/google/fonts/raw/main/ofl/ibmplexsansarabic/IBMPlexSansArabic-Light.ttf

The Noto Sans JP variable font is 9.6 MB. This keeps its Light (300) instance
with kana, punctuation and the JIS X 0208 kanji (about 1 MB), which is enough
to cut any later display subset from. IBM Plex Sans Arabic Light is kept
whole, only recompressed. Run build-web-fonts.py afterwards.
"""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

OUT = Path(__file__).resolve().parent / "web-src"
noto, plex = sys.argv[1], sys.argv[2]

chars = set()
for hi in range(0xA1, 0xFF):
    for lo in range(0xA1, 0xFF):
        try:
            chars.update(bytes([hi, lo]).decode("euc_jp"))
        except UnicodeDecodeError:
            pass
for first, last in [(0x3000, 0x30FF), (0xFF00, 0xFFEF)]:
    chars.update(chr(code) for code in range(first, last + 1))
# Radicals and compatibility ideographs share glyphs with the unified ones; leave them out.
chars = {c for c in chars if not (0x2E80 <= ord(c) <= 0x2FDF or 0xF900 <= ord(c) <= 0xFAFF)}

font = instancer.instantiateVariableFont(TTFont(noto), {"wght": 300}, updateFontNames=False)
font["OS/2"].usWeightClass = 300
options = subset.Options()
options.layout_features = ["*"]
options.name_IDs = ["*"]
options.notdef_outline = True
options.drop_tables += ["STAT"]
cutter = subset.Subsetter(options)
cutter.populate(unicodes=[ord(c) for c in chars])
cutter.subset(font)
font.flavor = "woff2"
font.save(OUT / "noto-sans-jp-light-jis.woff2")
print("noto-sans-jp-light-jis.woff2", len(font.getBestCmap()), "characters")

arabic = TTFont(plex)
arabic.flavor = "woff2"
arabic.save(OUT / "ibm-plex-sans-arabic-light.woff2")
print("ibm-plex-sans-arabic-light.woff2", len(arabic.getBestCmap()), "characters")
