# Résumé rework (December 2026)

This is the current reference for the site's design, data and outputs. It
replaces the visual design in `design_specification.md` and the page structure
in `implementation_plan.md`; the content rules in `resume-readiness.md` and
the audit documents still apply.

## What the site is

One page per language (`/`, `/fr`, `/ja`), statically generated, in this order:

1. Hero: name, official title, functional headline, tagline, portrait, four key facts, employers
2. Profile (`#about`): three paragraphs and four areas of work
3. Experience (`#experience`): every role with all bullets, a technology line and company projects
4. Selected work (`#projects`): six personal products with screenshots, then two smaller projects
5. Skills (`#skills`): plain-text groups, core strengths marked
6. Education, certification and languages (`#education`)
7. Contact (`#contact`): links only, no form

Everything is in the initial HTML. Nothing is hidden behind a toggle, so a
reader without JavaScript (a crawler, a résumé parser, a language model)
gets the same text as a person.

## Design system

- One stylesheet: `assets/css/main.css` (tokens, base, components, responsive, print).
- Light is the default theme; `[data-theme="dark"]` switches the tokens. `theme.default` in `cv-config.json` may set `dark`.
- Type: Newsreader (display serif), Inter (text), IBM Plex Mono (labels). The files are in `assets/fonts` (SIL Open Font License) and are served by the site itself; no request goes to a font host.
- Japanese headings use the system sans face (`:lang(ja)`), since the serif has no kana or kanji.
- Colour: warm paper background, near-black ink, one teal accent. Each product card takes a tint from `project.accent`.
- Breakpoints: 1080, 960, 760 and 420 pixels. Motion respects `prefers-reduced-motion`.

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

`cv-config.json` gained `photo` (the portrait) and `meta.lastUpdated`.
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
- Skills come before the experience.
- Fonts are embedded as TrueType with a Unicode map; the run fails on a Type 3 font and on a third page.
- Which bullets print is set by each entry's `pdf` selection in the JSON, never by position.
- `npm run resume:pdf` uses Playwright's Chromium, or the local Google Chrome when that is not installed.

## Deployment notes

- `nginx.conf` no longer allows Google Fonts in the Content-Security-Policy. The production server uses the copy in the infra repository (`ghassen-io/nginx.conf`); mirror the change there. The old policy still works, it is only wider than needed.
- `llms.txt`, `llms-full.txt` and `resume.json` are plain static files and need no server rule. Adding `charset utf-8;` for `text/plain` in the infra nginx makes accented characters display correctly when a person opens the text files in a browser.
