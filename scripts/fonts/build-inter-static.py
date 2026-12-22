"""Rebuild the static Inter faces used by the English and French CVs.

Usage: python3 scripts/fonts/build-inter-static.py assets/fonts scripts/fonts
Requires: pip install fonttools brotli

Source: the variable Inter files the website serves (assets/fonts, from
@fontsource-variable/inter, SIL Open Font License 1.1, see OFL-Inter.txt).
Chromium embeds a variable font in a PDF as Type 3 glyph procedures, which
some text extractors read badly. These static instances embed as TrueType
with a Unicode map (see README.md).
"""
import sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.merge import Merger

src, out = sys.argv[1], sys.argv[2]
for wght, name in [(400, 'Regular'), (600, 'SemiBold'), (700, 'Bold')]:
    parts = []
    for subset in ('latin', 'latin-ext'):
        # The full Latin file lives in web-src (the site serves a trimmed copy).
        path = Path(src) / f'inter-{subset}-opsz-normal.woff2'
        if not path.exists():
            path = Path(__file__).resolve().parent / 'web-src' / path.name
        font = TTFont(path)
        # Text size on the optical-size axis; the CV body is 9pt.
        inst = instancer.instantiateVariableFont(font, {'wght': wght, 'opsz': 14})
        inst.flavor = None
        path = f'{out}/.inter-{subset}-{wght}.ttf'
        inst.save(path)
        parts.append(path)
    merged = Merger().merge(parts)
    for record in merged['name'].names:
        if record.nameID in (1, 4, 6, 16):
            record.string = {1: 'CV Inter', 4: f'CV Inter {name}', 6: f'CVInter-{name}', 16: 'CV Inter'}[record.nameID]
    merged.flavor = 'woff2'
    target = f'{out}/Inter-{name}-Latin.woff2'
    merged.save(target)
    print(target, len(merged.getBestCmap()), 'code points')
