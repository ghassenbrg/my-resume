# Japanese CV fonts

`NotoSansJP-Regular-JIS.woff2` and `NotoSansJP-Bold-JIS.woff2` are subsets of
[Noto Sans JP](https://github.com/google/fonts/tree/main/ofl/notosansjp)
(variable `NotoSansJP[wght].ttf`, SHA-256
`c2f3b4d463500a2ddcd3849cded1fceeb9fd6d1c32e6cbecd568453ba50fc68f`), licensed
under the SIL Open Font License 1.1 ([OFL.txt](OFL.txt)). Rebuild them with
[`build-noto-sans-jp-subset.py`](build-noto-sans-jp-subset.py).

Why `scripts/generate-resume.mjs` uses them for the Japanese PDF instead of a
system font:

- Chromium embeds the macOS Japanese system fonts (Hiragino, YuGothic, Toppan
  Bunkyu) as Type 3 fonts. These subsets embed as CID TrueType.
- Those fonts map Kangxi radicals (U+2F00–U+2FDF) and the ideographs to the
  same glyphs. The PDF text layer then records e.g. `⽇` (U+2F47) instead of
  `日` (U+65E5), which some extractors return unnormalized. The subsets contain
  no radical or compatibility-ideograph mappings.
- One font for Latin digits and kanji keeps date rows such as `2025年12月`
  on a single text run.

Coverage is Latin, Japanese punctuation, kana, full-width forms and the JIS X
0208 kanji. The generator fails if a Japanese PDF still contains a Type 3
font, which would indicate text outside this coverage.

# English and French CV fonts

`Inter-Regular-Latin.woff2`, `Inter-SemiBold-Latin.woff2` and
`Inter-Bold-Latin.woff2` are static instances (weights 400, 600 and 700,
optical size 14) of the variable [Inter](https://rsms.me/inter/) files the
website serves from `assets/fonts`, licensed under the SIL Open Font License
1.1 ([OFL-Inter.txt](OFL-Inter.txt)). Rebuild them with
[`build-inter-static.py`](build-inter-static.py).

Why the PDF does not use the variable files directly: Chromium embeds a
variable font as Type 3 glyph procedures. The static instances embed as CID
TrueType with a Unicode map, which text extractors read reliably. The
generator fails if any CV contains a Type 3 font, and it checks that all three
faces loaded before printing.

# Arabic CV font

No Arabic face is bundled. `scripts/generate-resume.mjs` takes the Arabic
letters from a font installed on the machine that runs it, named through
`local()` in this order: Geeza Pro (ships with macOS), then Noto Sans Arabic.
Latin names and digits in the Arabic CV stay in the bundled Inter. The PDF
embeds only the subset of glyphs it uses; the font file itself is not in the
repository.

- On macOS nothing needs installing. On Linux, install Noto Sans Arabic
  (`fonts-noto-core` on Debian and Ubuntu) before running `npm run resume:pdf`.
  The run fails if neither face loads.
- Geeza Pro embeds as CID TrueType with a Unicode map (checked with
  `pdffonts`), so the same Type 3 guard applies.
- Text extraction: Apple PDFKit and `pdftotext` both return the Arabic CV in
  reading order. `pdftotext` (Poppler) swaps the two letters of the lam-alef
  ligature ("لا" comes out as "ال"); that is a Poppler limit with every Arabic
  font, not a fault in the file.
- Lists of tool names use Latin commas and stay one left-to-right run, and the
  phone number sits on a line without Arabic words: with direction marks or
  mixed lines, extractors split the lists and reverse the digit groups.
- The name in the Arabic CV is printed without its shadda (`غسان برقوقي`; the site shows `غسّان برقوقي`). With the mark, every font tried (Geeza Pro, Arial, Tahoma, Damascus, Al Nile) gave a broken word when the text was read back from the PDF.

## Web fonts

The site serves four files from `assets/fonts`, all under the SIL Open Font
License 1.1 (the licence texts are beside them). No request goes to a font host.

| Served file | Used for | Cut from (`web-src/`) |
| --- | --- | --- |
| `inter-tight-latin-trim.woff2` | Display type: the name, headings, figures (weights 300 to 500) | `inter-tight-latin-wght-normal.woff2` |
| `inter-latin-trim.woff2` | Text and interface (weights 400 to 600) | `inter-latin-opsz-normal.woff2` |
| `noto-sans-jp-light-display.woff2` | Japanese name, headings and labels (Light) | `noto-sans-jp-light-jis.woff2` |
| `ibm-plex-sans-arabic-light-display.woff2` | Arabic name, headings and labels (Light) | `ibm-plex-sans-arabic-light.woff2` |

Long Japanese and Arabic text uses the reader's own system font; only what the
page sets large comes from the two display files. Each of those two has a
`unicode-range`, so an English or French page never downloads them.

Where the sources came from:

- Inter Tight: the npm package `@fontsource-variable/inter-tight` 5.3.1 (Latin
  variable file), copied to `web-src/`. Upstream: https://github.com/rsms/inter-tight
- Inter: the variable file already used by the site (https://rsms.me/inter/).
- Noto Sans JP: `NotoSansJP[wght].ttf` from
  https://github.com/google/fonts/tree/main/ofl/notosansjp (SHA-256
  `c2f3b4d463500a2ddcd3849cded1fceeb9fd6d1c32e6cbecd568453ba50fc68f`, the same
  file as the PDF subsets above).
- IBM Plex Sans Arabic: `IBMPlexSansArabic-Light.ttf` from
  https://github.com/google/fonts/tree/main/ofl/ibmplexsansarabic (SHA-256
  `0af9d1effbb36ff74d13c64f752c771ecb9162a451cf151c5425f4d00d4daa7c`).

The two downloaded `.ttf` files are not in the repository.
`build-display-sources.py` turns them into the `web-src/` files (the Light
instance of Noto Sans JP with kana and the JIS X 0208 kanji; Plex Arabic Light
recompressed).

Rebuilding the served files:

```
node scripts/fonts/display-glyphs.mjs                      # Node 23.6 or newer
/usr/local/bin/python3 -I scripts/fonts/build-web-fonts.py  # needs fontTools and brotli
```

`display-glyphs.mjs` lists the Japanese and Arabic characters the page sets in
the display faces (from the résumé data and the interface strings) and writes
`display-glyphs.json`. `tests/unit/displayFonts.spec.ts` fails while that list
is out of date, so a content change that needs a new character cannot ship
with a fallback face: run the two commands above and commit the result.

In Chrome, faces of one family that are joined by `unicode-range` must have the
same `font-style` and `font-weight` descriptors, or the second face is never
used. After a change, check what the page really renders in all four languages
(DevTools, Computed, "Rendered fonts").

The share image (`og-image.png`) and the static Inter for the PDF read the full
files in `web-src/`. `node scripts/generate-resume.mjs --share-image` redraws
only the share image.
