# Résumé rework (December 2026)

This is the current reference for the site's design, data and outputs. It
replaces the visual design in `design_specification.md` and the page structure
in `implementation_plan.md`; the content rules in `resume-readiness.md` and
the audit documents still apply.

## What the site is

The design is "Bento Studio": the résumé as a home screen of widgets. Every
fact is a tile with one job, sized by how much it matters. The day job is set
in ink and white with strict type; each of the six personal products is a tile
in its own colour, built from that product's screenshots and icon.

One page per language (`/`, `/fr`, `/ja`, `/ar`), statically generated, in this order:

1. Hero (`#hero`): the identity tile (official title, name, functional headline, tagline, CV and contact links), the current employer with the time in Fukuoka, the three countries as a route, the years of experience, the certification, and a dock of the six product icons
2. Profile (`#about`): three paragraphs and the four areas of work
3. Experience (`#experience`): a timeline of the roles drawn to scale, then every role with all bullets, a technology line and company projects (each with its role, period, one-line summary, outcomes and tools)
4. Selected work (`#projects`): six product tiles (one wide, two medium, three small), then two smaller projects
5. Skills (`#skills`): the skills as a stack of layers (clients, services, data, platform, and two groups that run across), every skill as text, core strengths marked
6. Education, certification and languages (`#education`)
7. Contact (`#contact`): links only, no form

Everything is in the initial HTML. No résumé text is hidden behind a toggle,
so a reader without JavaScript (a crawler, a résumé parser, a language model)
gets the same text as a person: every outcome of every product is printed in
its tile. The interactive parts (timeline, skill filter, screenshot viewer,
clock) only add ways to move around content that is already there. There is
no portrait and no 3D scene; three.js is no longer a dependency.

## Design system

- Stylesheets: `assets/css/main.css` (tokens, base, tile, buttons, chips, top bar, tab bar, viewer, footer, right-to-left rules, large-screen scale, print) and one file per area: `bento-hero.css` (hero and Profile), `bento-experience.css`, `bento-work.css`, `bento-skills.css` (Skills, Education, Contact). Only logical properties are used, so Arabic mirrors by itself.
- Interface strings added by this design are in `data/bento.ts`, in all four languages with the same keys (`tests/unit/bentoCopy.spec.ts`); the older ones stay in `data/resume-ui.ts`; résumé content stays in `public/cv-data-*.json`. `data/bento.ts` also holds the layout choices that are not content: the order and size of the product tiles, which screenshots a tile draws, and which layer each skill group sits on.
- Tile: `.tile`, radius 34 px (22 px inside), 16 px gaps on a 12-column grid, page width 1288 px. `.tile--c` is a colour tile whose text never changes with the theme; `.tile--contrast` is the opposite of the room (ink by day, paper by night) and holds the current role.
- Colour: canvas `#eeeef3` and white tiles by day, deep ink `#0c0b15` by night with the same colour tiles glowing on it. Identity cobalt `#2447e6`, yellow `#ffd24a` (countries, backend layer), orange `#ff7a45` (years, AI tooling), mint (education). Products: Pockito violet, Playtime peach, Sidefolk mint, Slide Agent blush, SubMate near-black with subtitle yellow, Downshelf indigo. The three places keep one colour each (`[data-place]`: Tunis yellow, Luxembourg orange, Fukuoka cobalt) on the route and the timeline.
- `[data-theme="dark"]` switches the tokens. A first visit follows the system setting; the switch's choice is saved in `localStorage` (`cv-theme`) and applied by a small inline script before the first paint, so there is no flash. Where the browser supports view transitions the new theme opens as a circle from the switch. The switch is in the top bar on every device.
- Type: Open Runde (display, Semibold and Bold) for names, headings, numerals, buttons and chips; Inter for text. Japanese display text uses M PLUS Rounded 1c Bold and Arabic display text Rubik Bold, each cut down to the characters the page uses. All files are in `assets/fonts` under the SIL Open Font License and served by the site itself (see `scripts/fonts/README.md`). Run `scripts/fonts/build-web-fonts.py` again after changing résumé data or interface strings.
- Contrast: measured on the painted page (text hidden, the pixels under each line box compared with the text colour) in both themes at phone, tablet and laptop sizes. Body text is at least 4.5:1 and large text 3:1 everywhere; on the generated site (four languages, 390, 768 and 1440 px wide, both themes) the lowest body-size text measured 4.72:1, the layer label of a skills tile at night. The only exception is deliberate: skills dimmed by the reader's own filter.
- Controls are at least 44 px in both directions on every device.
- Motion: tiles rise once as they enter the screen (`composables/useReveal.ts`), buttons and icons spring on press and hover, the theme opens as a circle, the tab bar's marker glides. Curves and durations are tokens (`--spring`, `--settle`, `--fast`). With `prefers-reduced-motion` nothing waits to be revealed and no animation runs.
- Printing the page gives a plain text version; the PDF CV is the document meant for print.

### Devices

Each size has its own composition, not a narrowed desktop.

- Phones (up to 720 px): a widget grid of two columns, a floating tab bar with five tabs at the bottom, the language list behind one button, hero actions in two rows, the timeline as one row per role, company projects as a sideways row.
- A phone held sideways (up to 520 px tall): a thinner top bar and the tab bar as a row of icons in the corner.
- Tablets (721 to 1023 px): six columns; the tab bar stays; the route runs across.
- Small laptops and tablets sideways (1024 to 1239 px): twelve columns; the top bar's section links appear from 1140 px.
- Laptops and desktops: the hero's five tiles fit the first screen from 1366×768 (`max-height: 839px` tightens them), with the dock of products showing at its lower edge.
- Very large screens: the whole page is scaled (`--z`, 1.12 to 1.6 from 1700 px wide and tall enough), so a 2560×1440 monitor gets the laptop composition at a comfortable size, not a narrow column.

Check a change at 360×780, 390×844, 430×932, 844×390, 768×1024, 1024×768, 1180×820, 1366×768, 1440×900, 1920×1080 and 2560×1440, in all four languages.

## Languages and right to left

- A language is a data file `public/cv-data-<code>.json` plus a block in `data/resume-ui.ts`. `nuxt.config.ts` finds the files and creates the routes. Codes: `en`, `fr`, `jp` (served at `/ja`), `ar`.
- Arabic sets `<html lang="ar" dir="rtl">` (`languageDirection` in `data/resume-ui.ts`). The stylesheets use logical properties (`margin-inline-start`, `inset-inline-end`, `text-align: start`), so the layout mirrors by itself; the short "Right to left" block in `main.css` lists the exceptions (bars that draw from the reading side, mirrored arrows, screenshots that stay left to right).
- Arabic running text uses the device's Arabic face; names, headings and buttons use the bundled Rubik Bold. `:lang(ar)` in `main.css` removes letter spacing (it breaks the joins) and italics and gives more line height. Latin names keep Inter or Open Runde.
- Dates and numbers use `ar-u-nu-latn`: Western digits and the Gregorian month names used across the Arab world. Durations use the Arabic count forms (`formatDuration` in `utils/cvFormat.ts`).
- The place names in the Arabic data (تونس، لوكسمبورغ، فوكوكا) must match `hero.cities` in the Arabic interface copy: roles are mapped to the three places by that text.
- `<bdi>` wraps titles, periods and dates that sit inside translated lines, so mixed Arabic and Latin text keeps its order.
- Adding a language: add the data file, the interface copy, a label in `languageNativeLabels`, a locale in `LANGUAGE_LOCALES`, the PDF labels in `scripts/generate-resume.mjs`, the sitemap entry, and the language lists in the unit tests.

- The name: `hero.name` is the name in the page's own script (`ガッセン・バルグーギ` on `/ja`, `غسّان برقوقي` on `/ar`) and `hero.latinName` keeps "Ghassen Bargougui". The page heading shows both (Latin small, under it); the page title carries both; structured data uses the Latin one as `name` and the other as `alternateName`; the PDF prints both in its heading and keeps the Latin one in the file's title, author and footer. English and French have no `latinName`.

## Interactive parts

| Part | Where | Notes |
|---|---|---|
| Top bar | `layout/AppBar.vue` | Brand mark, section links with a gliding marker (from 1140 px), the four languages (a segmented switch from 721 px, one button with a menu on phones), the theme switch and the CV. |
| Tab bar | `layout/TabBar.vue` | Up to 1139 px: Profile, Experience, Work, Skills, Contact. Profile also covers the hero; Education belongs to Skills. |
| Section in view | `composables/useActiveSection.ts` | One scroll listener feeds both bars and reports each section to analytics the first time it is reached. |
| Clock | `hero/FukuokaClock.vue` | The time in Fukuoka (`Asia/Tokyo`), with a day or night sky. The server renders a neutral placeholder and the time is filled in after hydration, so the HTML never disagrees with the browser. |
| Places | `composables/usePlaces.ts` | Derived from the experience entries. Used by the hero's route, the timeline's colours and the role ids (`#job-YYYY-MM`). |
| Career timeline | `experience/CareerTimeline.vue` | Every role as a segment whose width is its length in months, coloured by country, on a year axis; hovering or focusing a segment shows it in the readout and a click goes to the role. Up to 900 px it is drawn as one row per role (company, title, dates, and a bar at its place on a shared rail), which needs no legend. It mirrors in Arabic. |
| Product tiles | `work/ProductTile.vue` | Icon, name, platforms, status, a composition of screenshots, summary, the role and period beside the “What I built” heading, every outcome, tools and links. Playtime also shows three counts taken from its own text. The three small tiles share their rows (CSS subgrid), so their parts line up. |
| Screenshot viewer | `work/ScreenshotViewer.vue` | Native `<dialog>`; arrow keys, swipe, a zoom button and double tap for wide captures on phones; Escape closes and focus returns to the button. |
| Light up the stack of… | `SkillsSection.vue` | A row of employers and products filters the skills: matching ones light up, the rest fade; nothing moves or disappears, and the count is announced. Server output is the plain list. |
| Copy address | `ContactSection.vue` | Copies the email address and confirms it; a failed copy says so. |

## Page weight

Measured on the generated site, served with gzip, loaded cold and left at the top of the page (headless Chrome, 2026-12-23). The budget is about 700 kB.

| Page | Laptop 1440 × 900 | Phone 390 × 844 |
|---|---|---|
| `/` | 323 kB | 323 kB |
| `/fr` | 324 kB | 324 kB |
| `/ja` | 385 kB | 385 kB |
| `/ar` | 337 kB | 337 kB |

Of the English page: scripts 103 kB, fonts 72 kB, images 51 kB (product icons and the employer logo), the HTML 46 kB, and 41 kB for the four résumé data files that `useCvData` fetches so a language switch is instant. Layout shift measured 0 on all eight loads. The first screen has no large picture; three.js is gone.

- Fonts: trimmed copies of the full files, see `scripts/fonts/README.md`. The two Open Runde files and Inter are preloaded; a Japanese or Arabic page also loads its own display file.
- Screenshots below the first screen are lazy-loaded with their size reserved, so nothing shifts.
- Company logos are 144 px (drawn at 32 to 64 px); the certificate badge is `ocp11.webp` at 216 px. The older, larger `ocp11.png` stays in `public/` for data files that still point at it.
- `app.vue` preloads the three font files of the first screen. Their addresses are written as paths: in the browser an imported asset is a full address, and a tag that differs from the server's would be added a second time and the font fetched twice.
- To re-measure: build, serve `.output/public` with gzip, and sum the size on the wire of every file the browser requests before scrolling.

## Data added to `cv-data-{lang}.json`

| Field | Meaning |
|---|---|
| `about.focus[]` | The four areas of work: `title`, `text`, `keywords[]` |
| `experience[].technologies[]` | Tools of the role, only ones its text already names |
| `projects[].slug` | Anchor of the card (`#work-<slug>`) |
| `projects[].icon`, `accent` | App icon under `/work/…` and the card tint |
| `projects[].platforms` | Where the product runs, one line |
| `projects[].images[]` | Screenshots: `src` (under `/work/`), `frame` (`browser`, `phone`, `window`, `panel`, `plain`), `width`, `height`, `alt`, `caption` |
| `projects[].extraLinks[]` | Further links: `url` (https), `label` |

`cv-config.json` gained `meta.lastUpdated` (the earlier `photo` field and the portrait file were removed).
`validateCvData` checks the new fields; the unit tests check that every
language holds the same facts, files and links.

Screenshots live in `public/work/<slug>/` as WebP. A tile draws the ones
named for it in `PRODUCT_SHOTS` (`data/bento.ts`), each in its frame: a wide
capture with phones over it, three phones, a window with the companions, or
one capture. Clicking opens a native `<dialog>` viewer with all of them.

## Outputs for parsers and assistants

| File | What it is | How it is made |
|---|---|---|
| `public/CV_Ghassen_Bargougui-{en,fr,jp,ar}.pdf` | Two-page CV | `npm run resume:pdf` |
| `public/og-image.png` | Share image, in the site's look | `npm run resume:pdf`, or alone with `node scripts/generate-resume.mjs --share-image` |
| `public/llms.txt` | Index for language models (llmstxt.org layout) | `npm run resume:data` |
| `public/llms-full.txt` | The whole résumé as Markdown | `npm run resume:data` |
| `public/resume.json` | JSON Resume schema | `npm run resume:data` |

Run both commands after editing `cv-data-en.json` or `cv-config.json`. A unit
test fails while the three text files are out of date. The page head links
the text and JSON files, and its JSON-LD lists the person and the six products.

The phone number is printed on the PDF only. The text and JSON files leave it
out, and they contain no instructions aimed at a model.

### PDF rules

- One column in reading order, real headings, tagged PDF with an outline.
- Title, employer, place and dates of a role are one text run.
- Skills come before the experience. Education, Certifications and Languages each have their own standard heading.
- Other personal projects get one line with their tools and link.
- Fonts are embedded as TrueType with a Unicode map; the run fails on a Type 3 font and on a third page.
- Which bullets print is set by each entry's `pdf` selection in the JSON, never by position.
- The Arabic CV is right to left and takes its Arabic letters from a font installed on the machine (see `scripts/fonts/README.md`).
- `npm run resume:pdf` uses Playwright's Chromium, or the local Google Chrome when that is not installed.

## Deployment notes

- The design needs no change to the Content-Security-Policy: scripts, fonts and pictures are served by the site itself, and the only other host is the analytics one already allowed.
- `nginx.conf` no longer allows Google Fonts in the Content-Security-Policy. The production server uses the copy in the infra repository (`ghassen-io/nginx.conf`); mirror the change there. The old policy still works, it is only wider than needed.
- `llms.txt`, `llms-full.txt` and `resume.json` are plain static files and need no server rule. Adding `charset utf-8;` for `text/plain` in the infra nginx makes accented characters display correctly when a person opens the text files in a browser.
