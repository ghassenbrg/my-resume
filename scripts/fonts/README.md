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

The site (the "Bento Studio" design) serves these files from `assets/fonts`,
all self-hosted and all under the SIL Open Font License 1.1. No font is
requested from another host.

| Served file | Face and use | Cut from (`web-src/`) | Licence text |
| --- | --- | --- | --- |
| `inter-latin-trim-normal.woff2` | Inter, weights 400 to 700, optical size fixed at 16: all running text | `inter-latin-opsz-normal.woff2` | `OFL-Inter.txt` |
| `inter-latin-ext-opsz-normal.woff2` | Inter, Latin Extended: loaded only if a page uses those letters | (served whole) | `OFL-Inter.txt` |
| `open-runde-latin-semibold.woff2`, `open-runde-latin-bold.woff2` | Open Runde: names, headings, numerals, buttons and chips in Latin script | `OpenRunde-Semibold.woff2`, `OpenRunde-Bold.woff2` | `OFL-Open-Runde.txt` |
| `mplus-rounded-1c-ja-bold.woff2` | M PLUS Rounded 1c Bold: the same display role in Japanese | `MPLUSRounded1c-Bold.ttf` | `OFL-M-PLUS-Rounded-1c.txt` |
| `rubik-arabic-bold.woff2` | Rubik Bold: the same display role in Arabic | `Rubik-wght.ttf` | `OFL-Rubik.txt` |

Rebuild every trimmed file with
`/usr/local/bin/python3 scripts/fonts/build-web-fonts.py` (needs fontTools and
brotli). Run it again after changing the résumé data or the interface
strings: the Japanese and Arabic display files hold only the characters those
texts use, and a character that is missing is drawn by the device's own font.
The script prints what it kept.

The display stack (`--round` in `assets/css/main.css`) is Open Runde, followed
on the Japanese page by M PLUS Rounded 1c and on the Arabic page by Rubik. The
stack is chosen by the page's language (`html[lang]`), so a page downloads
only its own display file next to the Latin one: the names of the other
languages in the language switch are drawn by the device's font. `app.vue`
preloads the three files of the first screen. If two files are ever declared
as one family, Chrome
joins them only when their `font-style` and `font-weight` descriptors are
identical.

### Where the source files came from

Fetched in December 2026 with plain unauthenticated requests; nothing about
the site's owner was sent. SHA-256 of each file kept in `web-src/`:

| File | Source | Licence | SHA-256 |
| --- | --- | --- | --- |
| `OpenRunde-Semibold.woff2` | `https://raw.githubusercontent.com/lauridskern/open-runde/main/src/web/OpenRunde-Semibold.woff2` | OFL 1.1 | `51bb1591ab0b4b4c423165ce00b424293e0d87839a3b22027077b03323c097ae` |
| `OpenRunde-Bold.woff2` | `https://raw.githubusercontent.com/lauridskern/open-runde/main/src/web/OpenRunde-Bold.woff2` | OFL 1.1 | `9a64eabe53890050c4606ca2def75c0f7b78e5bfb1e45b1ee59951f30ceae79a` |
| `MPLUSRounded1c-Bold.ttf` | `https://raw.githubusercontent.com/google/fonts/main/ofl/mplusrounded1c/MPLUSRounded1c-Bold.ttf` | OFL 1.1 | `c698330e24aadd0da80cab1f321eee9c052d41b66ef84e7e5379e81fb084a890` |
| `Rubik-wght.ttf` | `https://raw.githubusercontent.com/google/fonts/main/ofl/rubik/Rubik%5Bwght%5D.ttf` | OFL 1.1 | `1b3a7437ba2af80e465e773ed60c5036d1ba6ace492d89046dbcf18fb31e4e88` |
| `inter-latin-opsz-normal.woff2` | already in the repository (Inter, rsms.me/inter) | OFL 1.1 | `2c295d99e26dcf357d4d01bcf270fd6924b600c9a13dd8c363ef114f4c6976fa` |

Licence texts: Open Runde's is its repository's `LICENSE.txt`; Rubik's is
`ofl/rubik/OFL.txt` from google/fonts. The google/fonts folder for M PLUS
Rounded 1c carries no `OFL.txt`, so `OFL-M-PLUS-Rounded-1c.txt` is the
standard OFL 1.1 text under the copyright line from the font's own name table
and `METADATA.pb` (which states `license: "OFL"`).

The share image (`og-image.png`) reads the untrimmed Open Runde and Inter
files in `web-src/`; redraw it alone with
`node scripts/generate-resume.mjs --share-image`.
