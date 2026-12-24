import { readFile, writeFile, copyFile, mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { displayUrl, selectPdfContent } from './resume-content.mjs'

// The web resume JSON is also the source for every downloadable CV. Which
// bullets each CV prints is decided by the `pdf` selections in that JSON.
//
// Layout rules that keep the PDF readable by applicant tracking systems and
// language models, not only by people:
// - one column, in reading order, with real headings (tagged PDF + outline);
// - each title is followed by its dates on the same line, and the employer
//   comes on the next line: there is no separate (right-aligned) date column,
//   which position-based extractors return out of order;
// - plain text only: no icons, charts, tables, or text inside images;
// - every font is embedded with a Unicode map (the run fails on Type 3 fonts).
const config = JSON.parse(await readFile('public/cv-config.json', 'utf8'))
const MAX_PAGES = 2
const escape = (value = '') => String(value).replace(/[‐-―]/g, '-').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const labels = {
  en: { summary: 'Professional summary', experience: 'Professional experience', projects: 'Personal projects', skills: 'Technical skills', education: 'Education', certifications: 'Certifications', languages: 'Languages', present: 'Present', companyProjects: 'Selected company projects', technologies: 'Technologies', more: 'Other personal projects', verify: 'Oracle CertView', cv: 'CV' },
  fr: { summary: 'Profil', experience: 'Expérience professionnelle', projects: 'Projets personnels', skills: 'Compétences techniques', education: 'Formation', certifications: 'Certifications', languages: 'Langues', present: 'À ce jour', companyProjects: 'Projets d’entreprise sélectionnés', technologies: 'Technologies', more: 'Autres projets personnels', verify: 'Oracle CertView', cv: 'CV' },
  jp: { summary: '職務要約', experience: '職務経歴', projects: '個人プロジェクト', skills: '技術スキル', education: '学歴', certifications: '資格', languages: '語学', present: '現在', companyProjects: '主な業務プロジェクト', technologies: '使用技術', more: 'その他の個人プロジェクト', verify: 'Oracle CertView', cv: '職務経歴書', document: '職務経歴書', asOf: '現在' },
  ar: { summary: 'الملخص المهني', experience: 'الخبرة المهنية', projects: 'المشاريع الشخصية', skills: 'المهارات التقنية', education: 'التعليم', certifications: 'الشهادات', languages: 'اللغات', present: 'حتى الآن', companyProjects: 'مشاريع مختارة داخل الشركة', technologies: 'التقنيات', more: 'مشاريع شخصية أخرى', verify: 'Oracle CertView', cv: 'السيرة الذاتية' },
}
// Arabic keeps Western digits and the Gregorian month names used across the Arab world.
const locale = { en: 'en-US', fr: 'fr-FR', jp: 'ja-JP', ar: 'ar-u-nu-latn' }
const htmlLang = lang => lang === 'jp' ? 'ja' : lang
const htmlDir = lang => lang === 'ar' ? 'rtl' : 'ltr'
const month = (iso, lang) => new Date(iso + 'T00:00:00Z').toLocaleDateString(locale[lang], { month: 'short', year: 'numeric', timeZone: 'UTC' })
const range = (start, end, lang) => `${month(start, lang)} - ${end ? month(end, lang) : labels[lang].present}`
const link = (url) => `<a href="${escape(url)}">${escape(displayUrl(url))}</a>`
const bullets = items => items.length ? `<ul>${items.map(x => `<li>${escape(x)}</li>`).join('')}</ul>` : ''
// Lists of tool names. In Arabic they stay one left-to-right run with Latin
// commas: a direction mark between the names makes text extractors split and
// reorder the list, which is the line keyword screens read.
const sep = lang => lang === 'jp' ? '、' : ', '
// Lists inside a sentence (languages, institution and place).
const proseSep = lang => ({ jp: '、', ar: '، ' })[lang] ?? ', '
// Phone and e-mail form one left-to-right run. In the Arabic CV they also get a
// line of their own: on a line that holds Arabic words, some extractors read
// the digit groups of the phone number in reverse order.
// Arabic vowel and doubling marks (the shadda of غسّان) are left out of the PDF:
// fonts draw letter and mark as one glyph, and text extraction then returns the
// word broken ("غ ّ ان"). The site keeps the marks.
const plainName = name => name.replace(/[\u064B-\u0652]/g, '')
const ltr = html => `<span dir="ltr">${html}</span>`
// Label punctuation: French takes a (non-breaking) space before the colon.
const colon = lang => ({ fr: '\u00a0: ', jp: '：' })[lang] ?? ': '
const paren = (value, lang) => lang === 'jp' ? `（${value}）` : ` (${value})`
// Keep a date range on one line: a line-end hyphen is dropped by dehyphenating extractors.
const when = value => `<span class="nowrap">${escape(value)}</span>`
// The dates of a title: a chip right after it, on the same line.
const dates = value => ` <span class="dates">${escape(value)}</span>`
// French: no capital after a label colon ("SalesFlow : pilotage…").
const lead = (text, lang) => lang === 'fr' ? text.charAt(0).toLocaleLowerCase('fr') + text.slice(1) : text
// Japanese lines break between any two characters; keep multi-word product
// names whole without altering the extracted text (no NBSP substitution).
const JP_KEEP = /\b(?:Spring Boot|Spring Batch|Slide Agent|Prime Video|Cloud Logging|GitHub Actions|Artifact Registry|Angular Material|Translator API|Technology Incubation Team|Rakuten Card|Manifest V3|Redis Streams|Apache POI|Google Cloud Platform|Google Kubernetes Engine|Chrome Extensions|Chrome Web Store|App Store|Jetpack Compose|Model Context Protocol|Claude API|Camunda BPM|REST API|Node\.js|Vue\.js)\b/g
const keep = (html, lang) => lang === 'jp' ? html.replace(JP_KEEP, name => `<span class="nowrap">${name}</span>`) : html

// Fonts are loaded from the repository, never from the network.
// English and French: static Inter (scripts/fonts). Japanese: one bundled
// font for kana, kanji and Latin text. See scripts/fonts/README.md.
const fontsDir = pathToFileURL(resolve('scripts/fonts')).href
const fontFaces = `
  @font-face { font-family: 'CV Inter'; font-weight: 400; src: url('${fontsDir}/Inter-Regular-Latin.woff2') format('woff2'); }
  @font-face { font-family: 'CV Inter'; font-weight: 600; src: url('${fontsDir}/Inter-SemiBold-Latin.woff2') format('woff2'); }
  @font-face { font-family: 'CV Inter'; font-weight: 700; src: url('${fontsDir}/Inter-Bold-Latin.woff2') format('woff2'); }
  @font-face { font-family: 'CV Noto Sans JP'; font-weight: 400; src: url('${fontsDir}/NotoSansJP-Regular-JIS.woff2') format('woff2'); }
  @font-face { font-family: 'CV Noto Sans JP'; font-weight: 700; src: url('${fontsDir}/NotoSansJP-Bold-JIS.woff2') format('woff2'); }
  @font-face { font-family: 'CV Arabic'; font-weight: 400; src: local('Geeza Pro'), local('GeezaPro'), local('Noto Sans Arabic'), local('NotoSansArabic-Regular'); }
  @font-face { font-family: 'CV Arabic'; font-weight: 700; src: local('Geeza Pro Bold'), local('GeezaPro-Bold'), local('Noto Sans Arabic Bold'), local('NotoSansArabic-Bold'); }`
// Arabic: no Arabic face is bundled; the letters come from one installed on
// this machine (see scripts/fonts/README.md) and Latin names stay in Inter.
const requiredFonts = { en: [['CV Inter', 3]], fr: [['CV Inter', 3]], jp: [['CV Noto Sans JP', 2]], ar: [['CV Inter', 2], ['CV Arabic', 2]] }

// The look: the site's cobalt as the one accent, a tinted name block, section
// headings with a rule, and every role as a block a reader can spot from its
// title, employer and dates. All of it is drawn with borders and backgrounds;
// the text stays one column of ordinary runs in reading order.
const styles = `${fontFaces}
  * { box-sizing: border-box; }
  body { margin: 0; color: #262a33; font: 8.8pt/1.32 'CV Inter', Arial, 'Liberation Sans', sans-serif; }
  h1, h2, h3, p { margin: 0; }
  a { color: #2140d8; text-decoration: none; }
  .nowrap { white-space: nowrap; }

  /* The bar, the rail and its dots are backgrounds, never positioned boxes:
     a positioned element is painted after the rest of the page, and its text
     then comes last in the PDF, where order-of-drawing extractors read it. */
  header { padding: 8px 16px 8px 20px; border-radius: 9px; background: linear-gradient(to right, #2447e6 5px, #eff2ff 5px); }
  [dir="rtl"] header { padding: 8px 20px 8px 16px; background: linear-gradient(to left, #2447e6 5px, #eff2ff 5px); }
  .doc { font-size: 8.4pt; color: #5a6070; margin-bottom: 2px; }
  h1 { font-size: 23pt; font-weight: 700; line-height: 1.08; letter-spacing: -0.5px; color: #15171c; }
  .title { margin-top: 4px; font-size: 10.8pt; font-weight: 600; color: #2140d8; }
  .contact { margin-top: 5px; padding-top: 5px; border-top: 0.7px solid #cdd5f3; font-size: 8.7pt; color: #3d4352; }
  .contact a { color: #3d4352; }

  /* A square, the heading, then a rule to the edge: the rule is the heading's
     background and the words sit on white over its start. */
  h2 { margin: 7px 0 3.5px; background: linear-gradient(#cdd3e4, #cdd3e4) 0 52% / 100% 0.7px no-repeat; font-size: 8.7pt; font-weight: 700; letter-spacing: 1.1px; text-transform: uppercase; color: #2140d8; break-after: avoid; }
  h2 span { padding-inline-end: 8px; background: #fff; }
  h2 span::before { content: ''; display: inline-block; width: 7px; height: 7px; margin-inline-end: 8px; border-radius: 2px; background: #2447e6; }

  /* The dates follow their title on the same line, as a tinted chip. They are
     not set at the right edge: text extractors that rebuild the reading order
     from positions (Poppler) take a far-right date for a column of its own
     and return it lines later, away from its title. The gap before the chip
     stays under one letter height for the same reason: wider, and the same
     extractors put the dates on a line of their own. */
  h3.role { font-size: 9.8pt; font-weight: 700; color: #15171c; break-after: avoid; }
  h3 .what { font-weight: 400; color: #3d4352; }
  h3 .dates { display: inline-block; margin-inline-start: 5px; padding: 0 4px; border-radius: 4px; background: #e9edff; font-size: 0.96em; font-weight: 600; line-height: 1.32; color: #1d37b8; white-space: nowrap; }
  .org { margin-top: 0.5px; font-size: 9.2pt; color: #3d4352; break-after: avoid; }
  .org b { font-weight: 600; color: #2140d8; }

  article { margin-bottom: 5px; }
  article:last-child { margin-bottom: 0; }
  p { margin-top: 2.5px; }
  h3 + p.org { margin-top: 0.5px; }
  /* A rail down the career: one dot per employer. Decoration only. The dot
     is an empty inline box at the start of the first title, pulled back onto
     the rail; it holds no text. */
  .job { padding-inline-start: 14px; background: linear-gradient(#dde2f2, #dde2f2) 3.4px 0 / 1.3px 100% no-repeat; }
  [dir="rtl"] .job { background-position: calc(100% - 3.4px) 0; }
  .job > h3:first-child::before { content: ''; display: inline-block; width: 7px; height: 7px; margin-inline: -13.4px 6.4px; border-radius: 50%; background: #2447e6; box-shadow: 0 0 0 1.6px #fff; }
  ul { margin: 2.5px 0 0; padding-inline-start: 11px; }
  li { margin-bottom: 1px; padding-inline-start: 1px; break-inside: avoid; }
  /* A real bullet character, so list items are marked in the text layer too. */
  li::marker { content: '\\2022\\00a0'; color: #2447e6; }
  .sub { margin-top: 4px; font-weight: 600; color: #15171c; break-after: avoid; }
  .sub + ul { break-inside: avoid; }
  .small { font-size: 8.3pt; color: #3d4352; }
  .small b { font-weight: 600; color: #262a33; }
  .project { break-inside: avoid; }
  .skills { break-inside: avoid; }
  .skills p { margin: 0 0 2px; }
  .skills b { font-weight: 600; color: #15171c; }
  .fact { margin-bottom: 3px; break-inside: avoid; }
  .fact h3.role { font-size: 9.4pt; }
  .facts p { margin: 0 0 2px; }
  .facts b { font-weight: 600; color: #15171c; }

  /* French runs about a tenth longer than English. */
  body.fr { font-size: 8.4pt; line-height: 1.3; }
  body.jp { font-family: 'CV Noto Sans JP', sans-serif; font-size: 8.6pt; line-height: 1.37; }
  .jp h1 { font-size: 20pt; letter-spacing: 0; }
  h1 .latin { margin-inline-start: 6pt; font-size: 11pt; font-weight: 500; letter-spacing: 0; color: #3d4352; unicode-bidi: isolate; }
  .jp h2 { font-size: 9pt; letter-spacing: 0.6px; }
  .jp h3.role { font-size: 9.5pt; }
  .jp .org b, .jp .sub, .jp .small b, .jp .skills b, .jp .facts b, .jp .title, .jp h3 .dates { font-weight: 700; }
  .jp h3 .what, .jp h3 .dates { font-weight: 400; }

  /* Arabic: right to left, no letter spacing (it breaks the joins), bold instead of semibold. */
  body.ar { font-family: 'CV Inter', 'CV Arabic', sans-serif; font-size: 8.8pt; line-height: 1.45; }
  .ar h2 { font-size: 9.6pt; letter-spacing: 0; }
  .ar h3.role { font-size: 9.8pt; }
  .ar .org b, .ar .sub, .ar .small b, .ar .skills b, .ar .facts b, .ar .title { font-weight: 700; }
  .ar h3 .dates { font-weight: 400; }
  .ar li { margin-bottom: 0.5px; }`

const render = (lang, d) => {
  const l = labels[lang]
  const content = selectPdfContent(d)
  const today = new Date()
  const asOf = lang === 'jp' ? `<div class="doc">${l.document}（${today.toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric' })}${l.asOf}）</div>` : ''
  const header = `<header>${asOf}<h1>${escape(plainName(d.hero.name))}${d.hero.latinName ? ` <span class="latin" lang="en" dir="ltr">${escape(d.hero.latinName)}</span>` : ''}</h1><div class="title">${escape(d.hero.title)}${d.hero.headline ? ` | ${escape(d.hero.headline)}` : ''}</div><div class="contact">${escape(d.hero.location)}${lang === 'ar' ? '<br>' : ' · '}${ltr(`${escape(config.contact.phone)} · <a href="mailto:${escape(config.contact.email)}">${escape(config.contact.email)}</a>`)}<br>${ltr(`${link(config.meta.siteUrl)} · ${link(config.social.linkedin)} · ${link(config.social.github)}`)}</div></header>`

  const experience = content.experience.map(e => {
    // One line per official title with its dates, then the employer and place
    // on a line of their own: the two lines parsers and people both look for.
    const org = `<p class="org"><b>${escape(e.company)}</b>${e.assignment ? ` · ${escape(e.assignment)}` : ''} · ${escape(e.location)}</p>`
    const roles = e.roles.map(r => `<h3 class="role"><span>${escape(r.position)}</span>${dates(range(r.startDate, r.endDate, lang))}</h3>`).join('')
    const projects = e.projects.length
      ? `<p class="sub">${l.companyProjects}</p><ul>${e.projects.map(p => `<li><b>${escape(p.title)}</b>${p.period ? paren(when(p.period), lang) : ''}${colon(lang)}${escape(lead(p.outcomes.join(lang === 'jp' ? '' : ' '), lang))}</li>`).join('')}</ul>`
      : ''
    // Keep the PDF focused on the selected project evidence. The website
    // carries the full company-project list and a technology line per role;
    // here the bullets already name those technologies.
    return `<article class="job">${roles}${org}<p>${escape(e.description)}</p>${bullets(e.achievements)}${projects}</article>`
  }).join('')

  const skills = content.skills.map(s => `<p><b>${escape(s.category)}${colon(lang)}</b>${escape(s.names.join(sep(lang)))}</p>`).join('')

  const projects = content.featuredProjects.map(p => {
    const links = [p.link, p.repo].filter(Boolean).map(link).join(' · ')
    const techLine = `<p class="small"><b>${l.technologies}${colon(lang)}</b>${escape(p.technologies.join(sep(lang)))}${links ? ` · ${links}` : ''}</p>`
    return `<article class="project"><h3 class="role"><span>${escape(p.title)}<span class="what"> - ${escape([p.role, p.status].filter(Boolean).join(' · '))}</span></span>${p.period ? dates(p.period) : ''}</h3><p>${escape(p.summary)}</p>${bullets(p.outcomes)}${techLine}</article>`
  }).join('')
  // Other personal projects get one line: name, main tools and link. The website describes them.
  const otherProjects = content.otherProjects.length
    ? `<p class="small"><b>${l.more}${colon(lang)}</b>${content.otherProjects.map(p => `${escape(p.title)}${paren([escape((p.technologies ?? []).join(sep(lang))), ...[p.link, p.repo].filter(Boolean).map(link)].filter(Boolean).join(' · '), lang)}`).join(sep(lang))}</p>`
    : ''

  const education = d.education.map(e => `<article class="fact"><h3 class="role"><span>${escape(e.degree)}</span>${dates(e.period)}</h3><p class="org">${escape(e.institution)}${proseSep(lang)}${escape(e.location)}</p></article>`).join('')
  const certifications = d.certifications.map(c => `<article class="fact"><h3 class="role"><span>${escape(c.name)}<span class="what"> · ${escape(c.issuer)}${c.link ? ` · ${l.verify}${colon(lang)}${c.printLink ? `<a href="${escape(c.link)}">${escape(displayUrl(c.printLink))}</a>` : link(c.link)}` : ''}</span></span>${dates(c.date)}</h3></article>`).join('')
  const languages = d.languages.map(x => `${escape(x.language)}${paren(escape(x.level), lang)}`).join(proseSep(lang))

  // Skills come before the experience: recruiters and keyword screens read
  // the first third of page one most closely. Education, certifications and
  // languages each get their own standard heading, which parsers look for.
  const body = keep(`${header}
    <h2><span>${l.summary}</span></h2><p>${escape(content.profile)}</p>
    <h2><span>${l.skills}</span></h2><div class="skills">${skills}</div>
    <h2><span>${l.experience}</span></h2>${experience}
    <h2><span>${l.projects}</span></h2>${projects}${otherProjects}
    <h2><span>${l.education}</span></h2>${education}
    <h2><span>${l.certifications}</span></h2>${certifications}
    <h2><span>${l.languages}</span></h2><div class="facts"><p>${languages}</p></div>`, lang)

  const keywords = content.skills.flatMap(s => s.names).join(', ')
  return `<!doctype html><html lang="${htmlLang(lang)}" dir="${htmlDir(lang)}"><head><meta charset="utf-8"><title>${escape(d.hero.latinName ?? d.hero.name)} - ${escape(d.hero.title)} - ${l.cv}</title><meta name="author" content="${escape(d.hero.latinName ?? d.hero.name)}"><meta name="description" content="${escape(d.meta.description)}"><meta name="keywords" content="${escape(keywords)}"><style>${styles}</style></head><body class="${lang}">${body}</body></html>`
}

// The share image is the site's first screen in small: the identity tile in
// the site's cobalt and display face, and the dock of the six product icons.
const renderShareImage = (d) => {
  const full = pathToFileURL(resolve('scripts/fonts/web-src')).href // untrimmed web fonts
  const file = path => pathToFileURL(resolve(`public${path}`)).href
  const products = d.projects.filter(p => p.featured)
  const dock = products.map(p => `<li><img src="${file(p.icon)}" alt=""><span>${escape(p.title)}</span></li>`).join('')
  const [first, ...rest] = (d.hero.latinName ?? d.hero.name).split(' ')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
    @font-face { font-family: 'Open Runde'; font-weight: 600; src: url('${full}/OpenRunde-Semibold.woff2') format('woff2'); }
    @font-face { font-family: 'Open Runde'; font-weight: 700; src: url('${full}/OpenRunde-Bold.woff2') format('woff2'); }
    @font-face { font-family: 'Inter'; font-weight: 100 900; src: url('${full}/inter-latin-opsz-normal.woff2') format('woff2-variations'); }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { width: 1200px; height: 630px; overflow: hidden; background: #eeeef3; color: #17152b; font-family: 'Inter', Arial, sans-serif; }
    .grid { display: grid; grid-template-columns: 716px 1fr; grid-template-rows: 1fr 150px; gap: 18px; height: 630px; padding: 28px; }
    .tile { position: relative; overflow: hidden; border-radius: 44px; }
    .id { grid-row: 1 / 3; display: flex; flex-direction: column; padding: 44px 48px; color: #fff; background: radial-gradient(110% 80% at 100% 0%, #5079ff 0%, transparent 60%), linear-gradient(160deg, #2447e6 0%, #1a35c2 100%); box-shadow: 0 30px 50px -30px rgba(36, 71, 230, 0.7); }
    .id i { position: absolute; top: -150px; right: -150px; width: 420px; height: 420px; border: 2px solid rgba(255, 255, 255, 0.2); border-radius: 50%; }
    .id i + i { top: -90px; right: -90px; width: 300px; height: 300px; }
    .id i + i + i { top: -36px; right: -36px; width: 190px; height: 190px; }
    .pill { position: relative; align-self: flex-start; display: flex; align-items: center; gap: 12px; height: 46px; padding: 0 20px 0 16px; border-radius: 23px; background: rgba(10, 22, 120, 0.34); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.14); font: 600 19px/1 'Open Runde', sans-serif; }
    .pill b { width: 11px; height: 11px; border-radius: 50%; background: #34d27b; }
    .pill em { width: 5px; height: 5px; border-radius: 50%; background: rgba(255, 255, 255, 0.6); }
    h1 { position: relative; margin-top: 34px; font: 700 124px/0.92 'Open Runde', sans-serif; letter-spacing: -0.045em; }
    h1 span { display: block; }
    h2 { position: relative; margin-top: 26px; color: #ffd24a; font: 700 35px/1.12 'Open Runde', sans-serif; letter-spacing: -0.02em; }
    .site { position: relative; margin-top: auto; font: 600 23px/1 'Open Runde', sans-serif; color: rgba(255, 255, 255, 0.94); }
    .work { padding: 30px 30px 26px; background: #fff; box-shadow: 0 20px 40px -28px rgba(23, 21, 43, 0.35); }
    .work p { display: flex; align-items: center; gap: 14px; font: 700 23px/1.1 'Open Runde', sans-serif; letter-spacing: -0.02em; }
    .work p b { color: #2447e6; font-size: 74px; line-height: 0.8; letter-spacing: -0.05em; }
    .work ul { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px 10px; margin-top: 26px; list-style: none; }
    .work li { display: grid; justify-items: center; gap: 9px; font: 600 16px/1 'Open Runde', sans-serif; color: #3d3b57; }
    .work img { width: 82px; height: 82px; border-radius: 20px; box-shadow: 0 10px 18px -10px rgba(23, 21, 43, 0.5); }
    .now { display: flex; flex-direction: column; justify-content: center; gap: 10px; padding: 0 32px; background: #ffd24a; font: 600 19px/1.2 'Open Runde', sans-serif; }
    .now strong { font: 700 37px/1 'Open Runde', sans-serif; letter-spacing: -0.035em; }
  </style></head><body><div class="grid">
    <div class="tile id"><i></i><i></i><i></i>
      <p class="pill"><b></b>${escape(d.hero.title)}<em></em>${escape(d.hero.location)}</p>
      <h1><span>${escape(first)}</span><span>${escape(rest.join(' '))}</span></h1>
      <h2>${escape(d.hero.headline)}</h2>
      <p class="site">${escape(displayUrl(config.meta.siteUrl))}</p>
    </div>
    <div class="tile work"><p><b>${products.length}</b><span>personal products<br>built end to end</span></p><ul>${dock}</ul></div>
    <div class="tile now"><span>Résumé in four languages</span><strong>EN · FR · JA · AR</strong></div>
  </div></body></html>`
}


// Playwright's own Chromium when it is installed, otherwise the local Chrome.
const launch = async () => {
  try {
    return await chromium.launch({ headless: true })
  } catch (error) {
    if (!/Executable doesn't exist/.test(String(error))) throw error
    return chromium.launch({ headless: true, channel: 'chrome' })
  }
}

// `--share-image` redraws only og-image.png and leaves the PDFs as they are.
const shareOnly = process.argv.includes('--share-image')
const browser = await launch()
await mkdir('output/pdf', { recursive: true })
try {
  for (const lang of shareOnly ? [] : ['en', 'fr', 'jp', 'ar']) {
    const d = JSON.parse(await readFile(`public/cv-data-${lang}.json`, 'utf8'))
    const html = render(lang, d)
    // Load from a file URL so the bundled font files resolve.
    const htmlPath = resolve(`output/pdf/${lang}.html`)
    await writeFile(htmlPath, html)
    const page = await browser.newPage()
    await page.goto(pathToFileURL(htmlPath).href)
    await page.evaluate(() => document.fonts.ready)
    for (const [family, expected] of requiredFonts[lang]) {
      const loaded = await page.evaluate(name => [...document.fonts].filter(f => f.family.includes(name) && f.status === 'loaded').length, family)
      if (loaded < expected) throw new Error(`${lang} CV fonts did not load (scripts/fonts): ${loaded} of ${expected} ${family} faces.`)
    }
    const filename = `CV_Ghassen_Bargougui-${lang}.pdf`
    const pdf = await page.pdf({
      path: `public/${filename}`,
      format: 'A4',
      printBackground: true,
      // Tagged PDF and outline give the text layer a semantic structure.
      tagged: true,
      outline: true,
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate: `<div style="width:100%;font-family:Arial,sans-serif;font-size:7.5px;color:#676c78;text-align:center">${escape(d.hero.latinName ?? d.hero.name)} · ${escape(displayUrl(config.meta.siteUrl))} · <span class="pageNumber"></span> / <span class="totalPages"></span></div>`,
      margin: { top: '8.5mm', bottom: '10.5mm', left: '11.5mm', right: '11.5mm' },
    })
    const text = pdf.toString('latin1')
    const pages = (text.match(/\/Type\s*\/Page[^s]/g) ?? []).length
    if (pages > MAX_PAGES) throw new Error(`${lang} CV has ${pages} pages; the limit is ${MAX_PAGES}.`)
    // A Type 3 font has no reliable text layer: it means a face fell back to a
    // system font or a variable font was used (see scripts/fonts/README.md).
    if (/\/Subtype\s*\/Type3/.test(text)) throw new Error(`${lang} CV contains a Type 3 font; some text is outside the bundled font coverage.`)
    await copyFile(`public/${filename}`, `output/pdf/${filename}`)
    await page.close()
    console.log(`Generated ${filename} (${pages} pages, ${pdf.length} bytes)`)
  }
  if (!shareOnly) await copyFile('public/CV_Ghassen_Bargougui-en.pdf', 'public/CV_Ghassen_Bargougui.pdf')

  // A deterministic share image with current positioning, no availability claims.
  const en = JSON.parse(await readFile('public/cv-data-en.json', 'utf8'))
  const sharePath = resolve('output/pdf/og-image.html')
  await writeFile(sharePath, renderShareImage(en))
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await page.goto(pathToFileURL(sharePath).href)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'public/og-image.png' })
  await page.close()
  console.log('Generated og-image.png')
} finally { await browser.close() }
