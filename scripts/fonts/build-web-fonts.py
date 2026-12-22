#!/usr/bin/env python3
"""Build the trimmed web fonts in assets/fonts from the full files in
scripts/fonts/web-src.

    /usr/local/bin/python3 scripts/fonts/build-web-fonts.py

Needs fontTools and brotli. Run it again after changing the résumé data or
the interface strings: the Japanese and Arabic display faces hold only the
characters those texts use (see DISPLAY CHARACTERS below). A character that
is missing is not an error on the page, it is drawn by the device's own font,
which looks out of place inside a heading; this script prints what it kept.

Faces
  Inter (text)                 weights 400 to 700, optical size fixed
  Open Runde (display, Latin)  Semibold and Bold, Latin and French only
  M PLUS Rounded 1c (display)  Bold, kana plus the kanji of the display strings
  Rubik (display, Arabic)      Bold, the Arabic letters and their joining forms
"""
import io
import json
import re
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "scripts/fonts/web-src"
OUT = ROOT / "assets/fonts"


def save(font: TTFont, name: str, before: int) -> None:
    font.flavor = "woff2"
    data = io.BytesIO()
    font.save(data)
    (OUT / name).write_bytes(data.getvalue())
    print(f"{name}: {before / 1024:.0f} kB -> {len(data.getvalue()) / 1024:.1f} kB")


def cut(font: TTFont, text: str, features: list[str]) -> TTFont:
    """Keep only the glyphs `text` needs and the listed layout features."""
    options = subset.Options()
    options.layout_features = features
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    options.notdef_outline = True
    options.glyph_names = False
    options.hinting = False
    options.desubroutinize = True
    subsetter = subset.Subsetter(options)
    subsetter.populate(text=text)
    subsetter.subset(font)
    return font


# ---------- Inter: text ----------
# Weights 400 to 700. The optical-size axis is fixed at the text size: the
# display sizes are set in Open Runde, so the large cuts of Inter are unused.
source = SRC / "inter-latin-opsz-normal.woff2"
inter = instancer.instantiateVariableFont(TTFont(source), {"wght": (400, 700), "opsz": 16})
save(inter, "inter-latin-trim-normal.woff2", source.stat().st_size)

# ---------- Open Runde: display, Latin ----------
# Basic Latin, Latin-1 (French accents), œ, the dashes, quotes and bullets the
# page uses. Tabular figures stay for the clock and the dates.
LATIN = (
    "".join(chr(code) for code in range(0x20, 0x7F))
    + "".join(chr(code) for code in range(0xA0, 0x100))
    + "ŒœŸ–—‘’‚“”„•…‹›€™←→↑↓−×·\u00a0\u202f\u2009"
)
LATIN_FEATURES = ["kern", "ccmp", "locl", "mark", "mkmk", "tnum", "case", "calt", "frac"]
for weight in ("Semibold", "Bold"):
    source = SRC / f"OpenRunde-{weight}.woff2"
    save(cut(TTFont(source), LATIN, LATIN_FEATURES), f"open-runde-latin-{weight.lower()}.woff2", source.stat().st_size)


# ---------- DISPLAY CHARACTERS ----------
# The display faces are used for names, headings, labels, buttons and chips,
# never for running text. These are the résumé fields shown that way.
def display_strings(data: dict) -> list[str]:
    out: list[str] = []

    def take(*values: object) -> None:
        out.extend(value for value in values if isinstance(value, str))

    hero = data["hero"]
    take(hero.get("name"), hero.get("latinName"), hero.get("title"), hero.get("headline"), hero.get("location"))
    # The first paragraph of the Profile is set large, in the display face.
    take(*data["about"].get("paragraphs", [])[:1])
    for focus in data["about"].get("focus", []):
        take(focus.get("title"), *focus.get("keywords", []))
    for group, skills in data["skills"].items():
        take(group, *(skill["name"] for skill in skills))

    def project(entry: dict) -> None:
        take(entry.get("title"), entry.get("role"), entry.get("status"), entry.get("platforms"), entry.get("period"))
        take(entry.get("linkLabel"), entry.get("company"), *entry.get("technologies", []))
        take(*(link.get("label") for link in entry.get("extraLinks", [])))
        take(*(image.get("caption") for image in entry.get("images", [])))

    for role in data["experience"]:
        take(role.get("company"), role.get("assignment"), role.get("position"), role.get("location"))
        take(*role.get("technologies", []), *(item.get("position") for item in role.get("roles", [])))
        for entry in role.get("projects", []):
            project(entry)
    for entry in data["projects"]:
        project(entry)
    for entry in data["education"]:
        take(entry.get("degree"), entry.get("institution"), entry.get("location"), entry.get("period"))
    for entry in data["certifications"]:
        take(entry.get("name"), entry.get("issuer"), entry.get("date"))
    for entry in data["languages"]:
        take(entry.get("language"), entry.get("level"))
    return out


# Interface strings live in TypeScript; every character of those files counts.
INTERFACE = "".join(path.read_text(encoding="utf-8") for path in sorted((ROOT / "data").glob("*.ts")))


def chars_in(text: str, pattern: str) -> str:
    return "".join(sorted(set(re.findall(pattern, text))))


# ---------- M PLUS Rounded 1c: display, Japanese ----------
japanese = json.loads((ROOT / "public/cv-data-jp.json").read_text(encoding="utf-8"))
KANA = "".join(chr(code) for code in [*range(0x3041, 0x3097), *range(0x30A1, 0x30FB), 0x30FC, 0x30FB])
# Dates (2025年12月), punctuation and the full-width forms the texts use.
JAPANESE_EXTRA = "年月日現在　、。・：；！？「」『』（）［］〜ー／＆％＋"
kanji = chars_in("".join(display_strings(japanese)) + INTERFACE, r"[\u4e00-\u9fff\u3005]")
source = SRC / "MPLUSRounded1c-Bold.ttf"
save(
    cut(TTFont(source), KANA + JAPANESE_EXTRA + kanji, ["kern", "ccmp", "locl", "mark", "mkmk", "palt"]),
    "mplus-rounded-1c-ja-bold.woff2",
    source.stat().st_size,
)
print(f"  kana, punctuation and {len(kanji)} kanji: {kanji}")

# ---------- Rubik: display, Arabic ----------
arabic = json.loads((ROOT / "public/cv-data-ar.json").read_text(encoding="utf-8"))
# The whole basic alphabet with its marks (the shadda of غسّان is U+0651), so
# a new heading never falls outside the face; then whatever else the texts use.
ARABIC_BASE = "".join(chr(code) for code in [*range(0x0621, 0x063B), *range(0x0640, 0x0653), 0x060C, 0x061B, 0x061F, 0x0670])
arabic_used = chars_in("".join(display_strings(arabic)) + INTERFACE, r"[\u0600-\u06ff\u0750-\u077f]")
source = SRC / "Rubik-wght.ttf"
rubik = instancer.instantiateVariableFont(TTFont(source), {"wght": 700})
save(
    cut(
        rubik,
        ARABIC_BASE + arabic_used + " ",
        ["init", "medi", "fina", "isol", "rlig", "liga", "calt", "ccmp", "locl", "mark", "mkmk", "kern", "curs"],
    ),
    "rubik-arabic-bold.woff2",
    source.stat().st_size,
)
print(f"  Arabic letters kept: {len(set(ARABIC_BASE + arabic_used))}")
