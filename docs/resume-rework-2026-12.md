# Résumé rework (December 2026)

This is the current reference for the site's design, data and outputs. It
replaces the visual design in `design_specification.md` and the page structure
in `implementation_plan.md`; the content rules in `resume-readiness.md` and
the audit documents still apply.

## What the site is

One page per language (`/`, `/fr`, `/ja`), statically generated, in this order:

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

- One stylesheet: `assets/css/main.css` (tokens, base, components, responsive, print).
- `[data-theme="dark"]` switches the tokens. A first visit follows the system setting (`prefers-color-scheme`); the toggle's choice is saved in `localStorage` (`cv-theme`). `theme.default` in `cv-config.json` may set `dark`. Where the browser supports view transitions, the new theme opens as a circle from the toggle.
- Type: Newsreader (display serif), Inter (text), IBM Plex Mono (labels). The files are in `assets/fonts` (SIL Open Font License) and are served by the site itself; no request goes to a font host.
- Japanese headings use the system sans face (`:lang(ja)`), since the serif has no kana or kanji.
- Colour: warm paper background, near-black ink, teal as the main accent, and four supporting hues (`--c-blue`, `--c-coral`, `--c-gold`, `--c-violet`, each with a dark-theme value). A component reads its colour from `--hue`: each section sets one, the four areas of work and the skill groups cycle through them, and the three places are fixed (`[data-place]`: Tunis blue, Luxembourg teal, Fukuoka coral, the same on the globe). Each product card takes a tint from `project.accent`.
- Breakpoints: 1200, 1080, 960, 760, 480 and 420 pixels, plus `(pointer: coarse)` for 44-pixel controls and a short-landscape rule. Checked from 320 to 1920 pixels wide.
- Motion respects `prefers-reduced-motion`: no entrance, drift, tilt or scroll-tied animation, and the globe draws still frames.

## Interactive parts

| Part | Where | Notes |
|---|---|---|
| Globe | `components/hero/HeroGlobe.vue`, `utils/globe/scene.ts` | three.js, loaded on demand after the page has loaded and the card is on screen. Drag turns it; a place button or a city label turns it to that city and shows years, employers and local time. |
| Places | `composables/usePlaces.ts` | Derived from the experience entries. Used by the globe, the place pictures and the role ids (`#job-YYYY-MM`). |
| Skill buttons | `components/sections/SkillsSection.vue` | After hydration, a skill that a role or product names in `technologies` becomes a button listing them as links. Server output is plain text. |
| Pointer effects | `composables/usePointerFx.ts` | `data-fx="spot"` (light follows the pointer) and `data-fx="tilt"`. Mouse only. |
| Timeline, reading bar, screenshot drift | `main.css` | CSS scroll-driven animations inside `@supports (animation-timeline: …)`; other browsers get the static version. |
| Screenshot viewer | `components/work/ScreenshotViewer.vue` | Native `<dialog>`; arrow keys, swipe, page scroll locked while open. |
| Navigation highlight, copy-email button, back-to-top on scroll-up | `AppNav.vue`, `ContactSection.vue`, `AppBackToTop.vue` | |

### Globe

- The server renders a still picture (`public/globe/poster-{tall,wide}-{light,dark}.webp`); the live scene fades in over it. The picture stays without WebGL, with Save-Data, and in print.
- The three.js chunk is about 136 kB gzipped and is fetched only when the globe starts.
- Land dots come from `public/globe/land.bin` (4,884 latitude/longitude pairs, 20 kB). Rebuild it with `python3 scripts/globe/build-land.py <equirectangular earth image>`; the image used was a NASA Blue Marble picture (public domain) and is not in the repository.
- After changing `scene.ts` or `land.bin`, start the dev server and run `node scripts/globe/capture-posters.mjs` to redraw the still pictures (needs `cwebp`). The share image uses the tall light one.

### Illustrations

`public/art/{tunis,luxembourg,fukuoka,workbench}-{768,1536}.webp` were generated with the `codex-imagegen` skill as one family (the first image was the style reference for the rest). They are decoration (`alt=""`, lazy-loaded) and contain no text. Shared style brief: "Handmade cut-paper relief diorama, photographed in a studio. Layered matte cotton paper with crisp cut edges and shallow depth… Palette: warm off-white paper #f5f3ee and cream #efece4 dominate; deep teal #0f6a5d as the single main accent; one small muted gold #a06a10 detail… No people, no text, no logos, no flags." Subjects: a Sidi Bou Said doorway, the Luxembourg old town above the Adolphe bridge arches, a Fukuoka yatai stall by the bay with the tower, and a desk with a laptop, windows and a notebook.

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
| `public/CV_Ghassen_Bargougui-{en,fr,jp}.pdf` | Two-page CV | `npm run resume:pdf` |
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
- `npm run resume:pdf` uses Playwright's Chromium, or the local Google Chrome when that is not installed.

## Deployment notes

- The globe needs no change to the Content-Security-Policy: its script, data file and pictures are served by the site itself.
- `nginx.conf` no longer allows Google Fonts in the Content-Security-Policy. The production server uses the copy in the infra repository (`ghassen-io/nginx.conf`); mirror the change there. The old policy still works, it is only wider than needed.
- `llms.txt`, `llms-full.txt` and `resume.json` are plain static files and need no server rule. Adding `charset utf-8;` for `text/plain` in the infra nginx makes accented characters display correctly when a person opens the text files in a browser.
