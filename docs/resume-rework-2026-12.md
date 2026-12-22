# Résumé rework (December 2026)

This is the current reference for the site's design, data and outputs. It
replaces the visual design in `design_specification.md` and the page structure
in `implementation_plan.md`; the content rules in `resume-readiness.md` and
the audit documents still apply.

## What the site is

One page per language (`/`, `/fr`, `/ja`, `/ar`), statically generated, in this order:

1. Hero: official title and employer, name, functional headline, tagline, the globe with the route and its three places, four key facts, links to the six products
2. Profile (`#about`): three paragraphs and the four areas of work
3. Experience (`#experience`): the career as a strip drawn to scale, then every role with all bullets, a technology line and company projects
4. Selected work (`#projects`): six personal products with screenshots, then two smaller projects
5. Skills (`#skills`): plain-text groups, core strengths marked; in the browser a skill lists the roles and products that use it
6. Education, certification and languages (`#education`)
7. Contact (`#contact`): links only, no form

Everything is in the initial HTML. No résumé text is hidden behind a toggle,
so a reader without JavaScript (a crawler, a résumé parser, a language model)
gets the same text as a person. The interactive parts only add ways to move
around content that is already there. There is no portrait: the globe took its place.

## The idea: Night Atlas

The page is one night flight east. A single lit route runs Tunis → Luxembourg →
Fukuoka over an engraved globe and flies into first light: the career started
in the west at night and the present is where the sun comes up. The background
is deep ink, the display type is large and light, and one warm orange is the
only accent. In the light theme it is the same flight by day: a paper-coloured
sky, the globe engraved in ink, the same orange.

The flight continues below the first screen:

| Where | How the flight shows |
|---|---|
| Top bar | A hairline under the bar is the route; it fills from moonlight blue to orange as the page is read. |
| Section heads | A ruled scale with six marks, one per section. The lit part ends at this section's mark with a small dawn light, so each heading says how far the flight has come. |
| Experience | The seven years as one strip drawn to scale: three cities above, four employers as bars below, coloured from moon blue to dawn orange, a year axis underneath. Bars and roles are linked: pointing at one lights the other. |
| Selected work | The three largest products each stand on their own horizon, lit in the product's colour (`project.accent`). |
| Skills | Each group is a constellation: one star per skill, the core ones bright orange. |
| Contact | Sunrise: the horizon and the sun rise behind the closing line when it scrolls into view. |
| Footer | The ground. |

## Design system

- Styles: `assets/css/main.css` holds the tokens, base, shared pieces, the top bar, the phone dock, the section frame, right-to-left rules and print. One file per area: `atlas-hero.css`, `atlas-experience.css` (Profile and Experience), `atlas-work.css` (Selected work and the screenshot viewer), `atlas-skills.css` (Skills, education, languages), `atlas-contact.css` (Contact and footer).
- Themes: the tokens in `:root` are the day chart; `[data-theme="dark"]` is the night chart. A first visit follows the system setting (`prefers-color-scheme`); the switch in the top bar saves the choice in `localStorage` (`cv-theme`). A small inline script sets the attribute before the first paint, so there is no flash. Where the browser supports view transitions, the new theme opens as a circle from the switch.
- Type: Inter Tight (display, weights 300 to 500) and Inter (text, 400 to 600). Japanese display text uses a Light subset of Noto Sans JP, Arabic display text a Light subset of IBM Plex Sans Arabic; long Japanese and Arabic text uses the reader's system font. All files are in `assets/fonts` under the SIL Open Font License and served by the site itself. Sources and rebuild steps: `scripts/fonts/README.md`.
- Colour: `--sky-*` (background), `--panel`, `--line`, three text greys (`--text`, `--text-2`, `--text-3`), and the accent family (`--dawn`, `--dawn-hot`, `--dawn-text` for orange text, `--dawn-soft`, `--dawn-line`). `--moon` is the cool end of the route. Product colours come from the data.
- Size: the root font size grows slowly with the screen (`clamp(100%, 70% + 0.28vw, 118.75%)`), so a 2560px screen is not a blown-up laptop. The page is at most 90rem wide.
- Motion: durations and curves are tokens (`--dur-fast`, `--dur`, `--ease-out`, `--ease-in-out`). With `prefers-reduced-motion` nothing draws itself, drifts or pulses; everything is simply there.
- Printing the page gives a plain text version; the PDF CV is the document meant for print.

## Languages and right to left

- A language is a data file `public/cv-data-<code>.json` plus a block in `data/resume-ui.ts`. `nuxt.config.ts` finds the files and creates the routes. Codes: `en`, `fr`, `jp` (served at `/ja`), `ar`.
- Strings that belong to this design only (the short wording of the four hero facts, "at {company}", the label of the time strip, "Today", the viewer's zoom buttons) are in `data/atlas.ts` in all four languages. `tests/unit/atlasCopy.spec.ts` checks that every language has the same keys and one fact per key figure in the data.
- Arabic sets `<html lang="ar" dir="rtl">`. The stylesheets use logical properties, so the layout mirrors by itself (`tests/unit/rtl.spec.ts` forbids physical ones). The time strip mirrors too (the oldest role is on the right) and the product stages swap sides. The globe does not mirror: it is a map.
- Arabic text gets no letter spacing (it breaks the joins), no italics and more line height. Latin names keep Inter. The stand-in faces used while Inter loads (`Inter Fallback`, `Inter Tight Fallback`) are limited to Latin with a `unicode-range`: they are Arial, which also has Arabic letters and would otherwise draw them before the Arabic faces get a turn.
- Japanese headings and leads use `word-break: auto-phrase`, so a line breaks between phrases where the browser supports it.
- Dates and numbers use `ar-u-nu-latn`: Western digits and the Gregorian month names used across the Arab world. Durations use the Arabic count forms (`formatDuration` in `utils/cvFormat.ts`).
- The place names in the Arabic data (تونس، لوكسمبورغ، فوكوكا) must match `hero.cities` in the Arabic interface copy: roles are mapped to the globe's three places by that text.
- `<bdi>` wraps titles, periods and dates that sit inside translated lines, so mixed Arabic and Latin text keeps its order.
- Adding a language: add the data file, the interface copy in `data/resume-ui.ts` and `data/atlas.ts`, a label in `languageNativeLabels`, a locale in `LANGUAGE_LOCALES`, the PDF labels in `scripts/generate-resume.mjs`, the sitemap entry, and the language lists in the unit tests.
- The name: `hero.name` is the name in the page's own script (`ガッセン・バルグーギ` on `/ja`, `غسّان برقوقي` on `/ar`) and `hero.latinName` keeps "Ghassen Bargougui". The page heading shows both (Latin small, under it); the page title carries both; structured data uses the Latin one as `name` and the other as `alternateName`; the PDF prints both in its heading and keeps the Latin one in the file's title, author and footer. English and French have no `latinName`.

## Parts and where they live

| Part | Where | Notes |
|---|---|---|
| Globe | `components/hero/HeroGlobe.vue`, `plugins/globe.server.ts`, `data/globe/*.generated.ts` | SVG drawn by the server: planet, graticule, hatched land, coastlines, route, three stops. No canvas and no 3D library. Two views are rendered and CSS shows one: "wide" (an arch under the name) and "tall" (a quarter globe for phones and upright tablets). The line work is in the HTML only, not in the script bundle: a server-only plugin provides it, and the browser reads it back from the page. |
| Globe motion | `assets/css/atlas-hero.css` | The route draws itself leg by leg, the stops appear as it reaches them, a light flies the route now and then, Fukuoka pulses, the sun breathes. The light on the land is a CSS mask; with a mouse a soft torch follows the pointer. All CSS. |
| Places | `composables/usePlaces.ts` | Derived from the experience entries. Used by the globe labels (links to the latest role in each place), the time strip and the role ids (`#job-YYYY-MM`). |
| Facts | `components/sections/HeroSection.vue`, `data/atlas.ts` | The figures come from `about.highlights` in the data; the short wording under them from `data/atlas.ts`. Beside "6 products" are six small lights in the products' colours, each a link to that product (mouse only; the same links are in Selected work). |
| Top bar and dock | `components/layout/AppNav.vue`, `AppDock.vue`, `composables/useFlight.ts` | Section links, languages, theme switch and CV download. Under 1000px the section links move to a dock at the bottom of the screen and the languages into one button. The route line under the bar shows reading progress. Under 1000px the top bar steps aside while reading down and returns on the way up; the dock stays put, except on a phone held sideways, where it steps aside too (hidden, it takes no keyboard focus). |
| Time strip | `components/sections/ExperienceSection.vue` | Widths are months of each role (`flex: <months>`), so the strip is to scale. Under 900px the labels become a short list above the bars. |
| Roles | `components/sections/ExperienceEntry.vue` | The current role is a lit card; earlier roles hang on a rail. Company projects are small cards, in a row that scrolls sideways under 1100px. |
| Product stages | `components/work/ProjectCard.vue`, `ProjectStage.vue`, `ScreenshotFrame.vue`, `data/atlas.ts` (`PRODUCT_STAGES`) | Three compositions: "orbit" (Pockito: the dashboard with one phone in front), "lineup" (Playtime: six phones in an arc), "desk" (Sidefolk: the window with a panel). The other three products are cards with one screenshot. Every screenshot is a button that opens the viewer. |
| Screenshot viewer | `components/work/ScreenshotViewer.vue`, `composables/useScreenshotViewer.ts` | Native `<dialog>`; arrow keys, swipe, zoom for wide screenshots on phones. |
| Skills | `components/sections/SkillsSection.vue` | Server output is the plain list. After hydration a skill named in a role or product becomes a button that lists where it was used, as links. The constellation above each group has one star per skill in the same order; pointing at a star lights its skill and the other way round. |
| Contact | `components/sections/ContactSection.vue` | E-mail link with a copy button, CV, LinkedIn, GitHub, location and the local time in Fukuoka. |
| Sideways rows | `composables/useScrollers.ts` | On phones the areas of work, company projects, product outcomes, the three smaller products and "More projects" are rows that scroll sideways with snap points (`data-scroller`). A row gets `tabindex="0"` only when it really overflows. All their content is in the HTML. |
| Reveal on scroll | `composables/useReveal.ts` | `.reveal` fades up once in view; a `<noscript>` rule shows everything without scripts. |

### Devices

Each size has its own composition, not a narrowed desktop:

- Phones (360 to 430 wide): the name on two lines, a full-width CV button, the quarter globe with the four facts on its night side, a dock for the sections.
- A phone held sideways (up to 520px tall): name and buttons on the left, a small globe on the right.
- Upright tablets: the phone composition with larger type and two columns where the text allows.
- Wide screens (from 900px, wider than tall): the name centred over the arch. Sizes follow one unit, `--u: min(1vw, 1.6svh, 1.4375rem)`, so the whole first screen fits a short laptop (1366×768) and does not swell on a 2560px monitor. Under 1200px wide or 700px tall the long wording under the facts is left to screen readers.

Check a change at 360×780, 390×844, 430×932, 844×390, 768×1024, 1024×768, 1180×820, 1366×768, 1440×900, 1920×1080 and 2560×1440, in all four languages and both themes.

### Globe data

- Coastlines are Natural Earth 1:50m land (public domain). `scripts/globe/build-land.mjs <ne_50m_land.geojson>` cuts the visible half of the world into `scripts/globe/land-50m.bin`; the GeoJSON itself is not in the repository (source: https://github.com/nvkelso/natural-earth-vector, `geojson/ne_50m_land.geojson`).
- `node scripts/globe/build-globe.mjs` projects the land for both views (orthographic, centred near 70°E), simplifies it, draws the hatching and the route, and writes `data/globe/lines.generated.ts` and `data/globe/geometry.generated.ts`. Run it after changing the view, the cities or the level of detail. It prints the compressed size of each view; `tests/unit/places.spec.ts` keeps both together under 35 kB.

## Page weight

Measured on the built site (22 December 2026), compressed, before any scrolling:

| Page | Laptop 1440×900 | Phone 390×844 |
|---|---|---|
| `/` and `/fr` | about 310 kB | about 316 kB |
| `/ja` | about 360 kB | about 366 kB |
| `/ar` | about 330 kB | about 335 kB |

Of that: the page itself 75 to 80 kB (it carries the styles, both globe views and all the text), script 107 kB, the two Latin fonts 89 kB, the other languages' data 38 kB (fetched after the page is shown). Japanese adds a 45 kB display font and Arabic a 16 kB one; English and French never download them. There is no 3D engine any more (the previous design fetched about 135 kB for it). Scrolling through everything adds the screenshots, each loaded when it comes near.

- Fonts: trimmed copies of the full files, see `scripts/fonts/README.md`. The two Latin fonts are preloaded; they are fetched once as long as the server sends cache headers for `/_nuxt/` (the nginx configuration does).
- Company logos are 144 px (drawn at 32 to 48 px); the certificate badge is `ocp11.webp` at 216 px. The older, larger `ocp11.png` stays in `public/` for data files that still point at it.
- To re-measure: build, serve `.output/public` with cache headers, and sum the compressed size of every file the browser requests.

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

Screenshots live in `public/work/<slug>/` as WebP. A stage composes them by
frame (see `components/work/ProjectStage.vue`). Clicking opens a native
`<dialog>` viewer.

## Outputs for parsers and assistants

| File | What it is | How it is made |
|---|---|---|
| `public/CV_Ghassen_Bargougui-{en,fr,jp,ar}.pdf` | Two-page CV | `npm run resume:pdf` |
| `public/og-image.png` | Share image: the name over the night globe | `npm run resume:pdf`, or `node scripts/generate-resume.mjs --share-image` for the image alone |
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

- The globe needs no change to the Content-Security-Policy: it is inline SVG in the page.
- `nginx.conf` no longer allows Google Fonts in the Content-Security-Policy. The production server uses the copy in the infra repository (`ghassen-io/nginx.conf`); mirror the change there. The old policy still works, it is only wider than needed.
- `llms.txt`, `llms-full.txt` and `resume.json` are plain static files and need no server rule. Adding `charset utf-8;` for `text/plain` in the infra nginx makes accented characters display correctly when a person opens the text files in a browser.
