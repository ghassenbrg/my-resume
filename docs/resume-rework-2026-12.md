# Résumé rework (December 2026)

This is the current reference for the site's design, data and outputs. It
replaces the visual design in `design_specification.md` and the page structure
in `implementation_plan.md`; the content rules in `resume-readiness.md` and
the audit documents still apply.

## What the site is

One page per language (`/`, `/fr`, `/ja`, `/ar`), statically generated, in this order:

1. Hero: name, official title, functional headline, tagline, the globe with its three place buttons, four key facts, employers, shortcuts to the six products
2. Profile (`#about`): three paragraphs, four areas of work, and the three places worked in with an illustration each
3. Experience (`#experience`): every role with all bullets, a technology line and company projects
4. Selected work (`#projects`): six personal products with screenshots, then two smaller projects
5. Skills (`#skills`): plain-text groups, core strengths marked; in the browser a skill lists the roles and products that use it
6. Education, certification and languages (`#education`)
7. Contact (`#contact`): links only, no form

Everything is in the initial HTML. No résumé text is hidden behind a toggle,
so a reader without JavaScript (a crawler, a résumé parser, a language model)
gets the same text as a person. The interactive parts (globe, skill buttons,
pointer effects) only add ways to move around content that is already there.
There is no portrait: the globe took its place.

## Design system

- `assets/css/main.css` holds the shared system (tokens, base, shared components, top bar, right-to-left rules, print); the four `fx-*.css` files hold one area each (see "The idea" below). Printing the page gives a plain text version of about 12 pages; the PDF CV is the document meant for print.
- `[data-theme="dark"]` switches the tokens. A first visit follows the system setting (`prefers-color-scheme`); the toggle's choice is saved in `localStorage` (`cv-theme`). `theme.default` in `cv-config.json` may set `dark`. Where the browser supports view transitions, the new theme opens as a circle from the toggle.
- Type: Newsreader (display serif), Inter (text), IBM Plex Mono (labels). The files are in `assets/fonts` (SIL Open Font License) and are served by the site itself; no request goes to a font host.
- Japanese headings use the system sans face (`:lang(ja)`), since the serif has no kana or kanji.
- Colour: warm paper background, near-black ink, teal as the main accent, and four supporting hues (`--c-blue`, `--c-coral`, `--c-gold`, `--c-violet`, each with a dark-theme value). A component reads its colour from `--hue`: each section sets one, the four areas of work and the skill groups cycle through them, and the three places are fixed (`[data-place]`: Tunis blue, Luxembourg teal, Fukuoka coral, the same on the globe). Each product card takes a tint from `project.accent`.
- Breakpoints: 1200, 1080, 960, 760, 480 and 420 pixels, plus `(pointer: coarse)` for 44-pixel controls and a short-landscape rule. Checked from 320 to 1920 pixels wide.
- Motion respects `prefers-reduced-motion`: no entrance, drift, tilt or scroll-tied animation, and the globe draws still frames.

## Languages and right to left

- A language is a data file `public/cv-data-<code>.json` plus a block in `data/resume-ui.ts`. `nuxt.config.ts` finds the files and creates the routes. Codes: `en`, `fr`, `jp` (served at `/ja`), `ar`.
- Arabic sets `<html lang="ar" dir="rtl">` (`languageDirection` in `data/resume-ui.ts`). The stylesheets use logical properties (`margin-inline-start`, `inset-inline-end`, `text-align: start`), so the layout mirrors by itself; the short "Right to left" block in `main.css` lists the exceptions (bars that draw from the reading side, mirrored arrows, screenshots that stay left to right).
- Arabic text uses the device's Arabic face (`:lang(ar)` in `main.css`): no bundled Arabic web font, no letter spacing (it breaks the joins), no italics, more line height. Latin names keep Inter.
- Dates and numbers use `ar-u-nu-latn`: Western digits and the Gregorian month names used across the Arab world. Durations use the Arabic count forms (`formatDuration` in `utils/cvFormat.ts`).
- The place names in the Arabic data (تونس، لوكسمبورغ، فوكوكا) must match `hero.cities` in the Arabic interface copy: roles are mapped to the globe's three places by that text.
- `<bdi>` wraps titles, periods and dates that sit inside translated lines, so mixed Arabic and Latin text keeps its order.
- Adding a language: add the data file, the interface copy, a label in `languageNativeLabels`, a locale in `LANGUAGE_LOCALES`, the PDF labels in `scripts/generate-resume.mjs`, the sitemap entry, and the language lists in the unit tests.

- The name: `hero.name` is the name in the page's own script (`ガッセン・バルグーギ` on `/ja`, `غسّان برقوقي` on `/ar`) and `hero.latinName` keeps "Ghassen Bargougui". The page heading shows both (Latin small, under it); the page title carries both; structured data uses the Latin one as `name` and the other as `alternateName`; the PDF prints both in its heading and keeps the Latin one in the file's title, author and footer. English and French have no `latinName`.

## The idea: day job, night desk

Scrolling the page is one day. The career travels east in daylight on paper white (Tunis, Luxembourg, Fukuoka); at "Selected work" the page turns to night and the lamp goes on over the workbench, because the products are built after hours. The humour comes from the products doing their own job on the page, and from plain backend wording (`200 OK`).

The pieces live in four stylesheets and four string files, one per area, so each can be changed alone:

| Area | Stylesheet | Strings | Components |
|---|---|---|---|
| Hero | `assets/css/fx-hero.css` | `data/fx/hero.ts` | `HeroSection.vue`, `hero/HeroGlobe.vue`, `utils/globe/scene.ts` |
| Experience and "Where I have worked" | `assets/css/fx-experience.css` | `data/fx/experience.ts` | `ExperienceSection.vue`, `ExperienceEntry.vue`, `experience/*`, `AboutSection.vue` |
| Selected work | `assets/css/fx-work.css` | `data/fx/work.ts` | `ProjectsSection.vue`, `work/*`, `utils/projectMedia.ts` |
| Skills, contact, footer, notes, subtitles | `assets/css/fx-voice.css` | `data/fx/voice.ts` | `SkillsSection.vue`, `ContactSection.vue`, `CredentialsSection.vue`, `AppFooter.vue`, `fx/*`, `composables/useFx*.ts` |

`main.css` keeps the shared system: tokens, type, top bar, menu, section heads, Profile, right-to-left rules and print. Interface strings of these pieces are in `data/fx/*.ts` in all four languages (`tests/unit/fxCopy.spec.ts` checks the keys match); résumé content stays in `public/cv-data-*.json`.

## Interactive parts

| Part | Where | Notes |
|---|---|---|
| Route replay | `hero/HeroGlobe.vue`, `utils/globe/scene.ts` (`playRoute`) | On the first view in a browser session the globe redraws the route Tunis → Luxembourg → Fukuoka (about 4 s) while the line above the name flips through the stops. A Replay button repeats it. Dragging, choosing a place or scrolling away ends it. With reduced motion there is no autoplay; the button steps through still frames. |
| Places | `composables/usePlaces.ts` | Derived from the experience entries. Used by the globe, the route strip, the stations and the role ids (`#job-YYYY-MM`). |
| Stations | `experience/StationRail.vue`, `StationChip.vue` | The city picture travels with the roles: a sticky card beside them from 1080px, a postage stamp in each role header on tablets, a small sticky pill under the top bar on phones. |
| Postmarks | `experience/RolePostmark.vue` | One SVG postmark per role, drawn from its location and years. Arabic gets a straight two-line plate (Arabic letters cannot follow a ring). |
| Project rows | `experience/MiniRail.vue`, `ProjectsSection.vue` | Company projects and "More projects" are a sideways snap row with a position counter up to 760px and on a phone held sideways; a grid above that. |
| After hours | `ProjectsSection.vue`, `fx-work.css` | The backdrop goes from paper to night `#0f1f2a` as the section scrolls in and back before Skills; the workbench picture cross-fades to its lamp-lit version. Scroll-linked where supported, otherwise switched by an observer. The top bar takes night colours while it lies over the section (`is-night`, set in `AppNav.vue`). |
| Live windows | `work/ProjectStage.vue`, `utils/projectMedia.ts` | The screenshot pane of the card nearest the middle of the screen changes every 3.5 s; only one card runs at a time. Thumbnails select a screenshot; there is a pause button; a manual choice stops that card. Off with reduced motion, Save-Data, a hidden tab or the viewer open. All screenshots stay in the page with their `alt`. |
| Screenshot viewer | `work/ScreenshotViewer.vue` | Native `<dialog>`; arrow keys, swipe, zoom button and double-tap for wide screenshots on phones. |
| Stack for… | `SkillsSection.vue` | After hydration a row of employers and products filters the skills: matching ones light up, the rest fade; nothing moves or disappears. A skill named in a role or product is also a button that lists where it was used. Server output is the plain list. |
| `200 OK` | `ContactSection.vue` | Copying the address answers `200 OK · copied in N ms` (the measured time) and a line with the current time in Fukuoka; a failed copy answers `503`. |
| Notes | `fx/AppToast.vue`, `composables/useFxNotes.ts` | The first PDF download in a session shows a Downshelf note; after 75 s and past Selected work a Sidefolk note offers the CV, once. Never both. |
| Subtitles by SubMate | `fx/SubtitleStrip.vue`, `composables/useFxSubtitles.ts` | A footer button (and one on the SubMate card) shows a caption plate with the heading and first sentence of the section in view, in another of the site's languages, read from `/cv-data-<code>.json`. |
| Top bar | `layout/AppNav.vue` | Up to 620px one button names the language and the list sits in the menu; the CV button keeps its icon. Between 621 and 1180px the menu is a small panel. On screens up to 500px tall the bar is 48px and slides away while reading down. |

### Motion

Durations and curves are tokens in `main.css`: `--dur-fast` 160ms, `--dur-base` 420ms, `--dur-beat` 900ms, `--ease-out`, `--ease-standard`, `--ease-settle`; staggers are 45ms, six items at most. Everything checks `prefers-reduced-motion`. The pointer tilt was removed; the light that follows the pointer stays only on the contact card (`composables/usePointerFx.ts`).

### Devices

Each size has its own composition, not a narrowed desktop: phones (360 to 430), a phone held sideways (short screens, `max-height: 500px`), tablets upright and sideways, laptops (also by height: the hero facts stay above the fold at 768 to 820px tall), desktops, and very wide screens (from 2200px the page is 1680px wide, type is 12.5% larger, the hero has three columns and Experience three). Check a change at 360×740, 430×932, 844×390, 820×1180, 1180×820, 1366×768, 1920×1080 and 2560×1300, in English and Arabic.

### Globe

- The server renders a still picture (`public/globe/poster-{tall,wide}-{light,dark}.webp`); the live scene fades in over it. The picture stays without WebGL, with Save-Data, and in print.
- The three.js chunk is about 136 kB gzipped and is fetched only when the globe starts.
- Land dots come from `public/globe/land.bin` (4,884 latitude/longitude pairs, 20 kB). Rebuild it with `python3 scripts/globe/build-land.py <equirectangular earth image>`; the image used was a NASA Blue Marble picture (public domain) and is not in the repository.
- After changing `scene.ts` or `land.bin`, start the dev server and run `node scripts/globe/capture-posters.mjs` to redraw the still pictures (needs `cwebp`). The share image uses the tall light one.

### Illustrations

`public/art/{tunis,luxembourg,fukuoka,workbench,workbench-night}-{768,1536}.webp` (the three cities also at 384, for the small stamps and stations) were generated with the `codex-imagegen` skill as one family (the first image was the style reference for the rest). They are decoration (`alt=""`, lazy-loaded) and contain no text. Shared style brief: "Handmade cut-paper relief diorama, photographed in a studio. Layered matte cotton paper with crisp cut edges and shallow depth… Palette: warm off-white paper #f5f3ee and cream #efece4 dominate; deep teal #0f6a5d as the single main accent; one small muted gold #a06a10 detail… No people, no text, no logos, no flags." Subjects: a Sidi Bou Said doorway, the Luxembourg old town above the Adolphe bridge arches, a Fukuoka yatai stall by the bay with the tower, and a desk with a laptop, windows and a notebook. `workbench-night` is the same desk with the lamp on and a night backdrop close to `#0f1f2a`, generated with the day picture as the reference so the two line up when they cross-fade.

## Page weight

Measured on the built site, compressed: the first screen downloads about 690 kB on a laptop and 665 kB on a phone, of which about 135 kB is the globe's 3D engine and 38 kB the other languages' data, both fetched after the page is already shown. Scrolling through everything adds about 1.8 MB of screenshots, each loaded when it comes near.

- Fonts (about 175 kB): trimmed copies of the full files, see `scripts/fonts/README.md`. A trimmed face must keep the same `font-weight` descriptor as its latin-ext partner in `main.css`, or the browser stops using it and falls back to a system font without any error.
- Company logos are 144 px (drawn at 32 to 48 px); city pictures have a 384 px version for the stamps, stations and route strip; the certificate badge is `ocp11.webp` at 216 px. The older, larger `ocp11.png` stays in `public/` for data files that still point at it.
- To re-measure: build, serve `.output/public`, and sum the compressed size of every file the browser requests before and after scrolling.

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

Screenshots live in `public/work/<slug>/` as WebP. A card composes them by
frame (see `utils/projectMedia.ts`): a wide capture with a phone or panel over
it, three phones, or one wide capture with tiles. Clicking opens a native
`<dialog>` viewer.

## Outputs for parsers and assistants

| File | What it is | How it is made |
|---|---|---|
| `public/CV_Ghassen_Bargougui-{en,fr,jp,ar}.pdf` | Two-page CV | `npm run resume:pdf` |
| `public/og-image.png` | Share image | `npm run resume:pdf` |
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

- The globe needs no change to the Content-Security-Policy: its script, data file and pictures are served by the site itself.
- `nginx.conf` no longer allows Google Fonts in the Content-Security-Policy. The production server uses the copy in the infra repository (`ghassen-io/nginx.conf`); mirror the change there. The old policy still works, it is only wider than needed.
- `llms.txt`, `llms-full.txt` and `resume.json` are plain static files and need no server rule. Adding `charset utf-8;` for `text/plain` in the infra nginx makes accented characters display correctly when a person opens the text files in a browser.
