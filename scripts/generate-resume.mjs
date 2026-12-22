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
// - each role is one text run (title, employer, place, dates), because a
//   right-aligned date column is extracted out of order by some parsers;
// - plain text only: no icons, charts, tables, or text inside images;
// - every font is embedded with a Unicode map (the run fails on Type 3 fonts).
const config = JSON.parse(await readFile('public/cv-config.json', 'utf8'))
const MAX_PAGES = 2
const escape = (value = '') => String(value).replace(/[‐-―]/g, '-').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const labels = {
  en: { summary: 'Profile', experience: 'Professional experience', projects: 'Personal projects', skills: 'Technical skills', education: 'Education', certifications: 'Certifications', languages: 'Languages', present: 'Present', companyProjects: 'Selected company projects', technologies: 'Technologies', more: 'Other personal projects', verify: 'Oracle CertView', cv: 'CV' },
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

const styles = `${fontFaces}
  * { box-sizing: border-box; }
  body { margin: 0; color: #23272e; font: 9pt/1.34 'CV Inter', Arial, 'Liberation Sans', sans-serif; }
  h1, h2, h3, p { margin: 0; }
  a { color: #0f6a5d; text-decoration: none; }
  .nowrap { white-space: nowrap; }

  header { padding-bottom: 7px; border-bottom: 1.6px solid #15171c; }
  .doc { font-size: 8.4pt; color: #5c626e; margin-bottom: 2px; }
  h1 { font-size: 23pt; font-weight: 700; line-height: 1.08; letter-spacing: -0.5px; color: #15171c; }
  .title { margin-top: 4px; font-size: 11pt; font-weight: 600; color: #0f6a5d; }
  .contact { margin-top: 5px; font-size: 8.7pt; color: #454a54; }
  .contact a { color: #454a54; }

  h2 { margin: 8px 0 4px; padding-bottom: 2px; border-bottom: 0.6px solid #c9cdd3; font-size: 8.4pt; font-weight: 700; letter-spacing: 1.1px; text-transform: uppercase; color: #0f6a5d; break-after: avoid; }
  h3 { font-size: 9.7pt; font-weight: 700; color: #15171c; }
  h3.role { break-after: avoid; }
  .org { font-weight: 400; color: #23272e; }
  .org b { font-weight: 600; }
  h3 .dates { font-weight: 400; color: #5c626e; white-space: nowrap; }

  article { margin-bottom: 5px; }
  article:last-child { margin-bottom: 0; }
  p { margin-top: 2.5px; }
  article > h3 + p { margin-top: 2px; }
  ul { margin: 2.5px 0 0; padding-inline-start: 13px; }
  li { margin-bottom: 1px; break-inside: avoid; }
  li::marker { color: #0f6a5d; }
  .sub { margin-top: 4px; font-weight: 600; break-after: avoid; }
  .sub + ul { break-inside: avoid; }
  .small { font-size: 8.3pt; color: #454a54; }
  .small b { font-weight: 600; color: #23272e; }
  .project { break-inside: avoid; }
  .skills { break-inside: avoid; }
  .skills p { margin: 0 0 1.5px; }
  .skills b { font-weight: 600; color: #15171c; }
  .facts p { margin: 0 0 2px; }
  .facts b { font-weight: 600; color: #15171c; }

  /* French runs about a tenth longer than English. */
  body.fr { font-size: 8.5pt; }
  body.jp { font-family: 'CV Noto Sans JP', sans-serif; font-size: 8.6pt; line-height: 1.37; }
  .jp h1 { font-size: 20pt; letter-spacing: 0; }
  h1 .latin { margin-inline-start: 6pt; font-size: 11pt; font-weight: 500; letter-spacing: 0; color: #454a54; unicode-bidi: isolate; }
  .jp h2 { font-size: 9pt; letter-spacing: 0.6px; }
  .jp h3 { font-size: 9.3pt; }
  .jp .org b, .jp .sub, .jp .small b, .jp .skills b, .jp .facts b, .jp .title { font-weight: 700; }

  /* Arabic: right to left, no letter spacing (it breaks the joins), bold instead of semibold. */
  body.ar { font-family: 'CV Inter', 'CV Arabic', sans-serif; font-size: 8.9pt; line-height: 1.5; }
  .ar h2 { font-size: 9.6pt; letter-spacing: 0; }
  .ar h3 { font-size: 9.6pt; }
  .ar .org b, .ar .sub, .ar .small b, .ar .skills b, .ar .facts b, .ar .title { font-weight: 700; }
  .ar li { margin-bottom: 0.5px; }`

const render = (lang, d) => {
  const l = labels[lang]
  const content = selectPdfContent(d)
  const today = new Date()
  const asOf = lang === 'jp' ? `<div class="doc">${l.document}（${today.toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric' })}${l.asOf}）</div>` : ''
  const header = `<header>${asOf}<h1>${escape(plainName(d.hero.name))}${d.hero.latinName ? ` <span class="latin" lang="en" dir="ltr">${escape(d.hero.latinName)}</span>` : ''}</h1><div class="title">${escape(d.hero.title)}${d.hero.headline ? ` | ${escape(d.hero.headline)}` : ''}</div><div class="contact">${escape(d.hero.location)}${lang === 'ar' ? '<br>' : ' · '}${ltr(`${escape(config.contact.phone)} · <a href="mailto:${escape(config.contact.email)}">${escape(config.contact.email)}</a>`)}<br>${link(config.meta.siteUrl)} · ${link(config.social.linkedin)} · ${link(config.social.github)}</div></header>`

  const experience = content.experience.map(e => {
    // Title, employer and dates share one text run per official title: a
    // right-aligned date column is extracted out of order by some parsers.
    const org = `<span class="org"> - <b>${escape(e.company)}</b>${e.assignment ? ` · ${escape(e.assignment)}` : ''} · ${escape(e.location)}</span>`
    const roles = e.roles.map(r => `<h3 class="role">${escape(r.position)}${org}<span class="dates"> | ${when(range(r.startDate, r.endDate, lang))}</span></h3>`).join('')
    const projects = e.projects.length
      ? `<p class="sub">${l.companyProjects}</p><ul>${e.projects.map(p => `<li><b>${escape(p.title)}</b>${p.period ? paren(when(p.period), lang) : ''}${colon(lang)}${escape(lead(p.outcomes.join(lang === 'jp' ? '' : ' '), lang))}</li>`).join('')}</ul>`
      : ''
    // Keep the PDF focused on the selected project evidence. The website
    // carries the full company-project list and a technology line per role;
    // here the bullets already name those technologies.
    return `<article>${roles}<p>${escape(e.description)}</p>${bullets(e.achievements)}${projects}</article>`
  }).join('')

  const skills = content.skills.map(s => `<p><b>${escape(s.category)}${colon(lang)}</b>${escape(s.names.join(sep(lang)))}</p>`).join('')

  const projects = content.featuredProjects.map(p => {
    const links = [p.link, p.repo].filter(Boolean).map(link).join(' · ')
    const techLine = `<p class="small"><b>${l.technologies}${colon(lang)}</b>${escape(p.technologies.join(sep(lang)))}${links ? ` · ${links}` : ''}</p>`
    return `<article class="project"><h3 class="role">${escape(p.title)}<span class="org"> - ${escape([p.role, p.status].filter(Boolean).join(' · '))}</span>${p.period ? `<span class="dates"> | ${when(p.period)}</span>` : ''}</h3><p>${escape(p.summary)}</p>${bullets(p.outcomes)}${techLine}</article>`
  }).join('')
  // Other personal projects get one line: name, main tools and link. The website describes them.
  const otherProjects = content.otherProjects.length
    ? `<p class="small"><b>${l.more}${colon(lang)}</b>${content.otherProjects.map(p => `${escape(p.title)}${paren([escape((p.technologies ?? []).join(sep(lang))), ...[p.link, p.repo].filter(Boolean).map(link)].filter(Boolean).join(' · '), lang)}`).join(sep(lang))}</p>`
    : ''

  const education = d.education.map(e => `<p><b>${escape(e.degree)}</b> · ${escape(e.institution)}${proseSep(lang)}${escape(e.location)} · ${when(e.period)}</p>`).join('')
  const certifications = d.certifications.map(c => `<p><b>${escape(c.name)}</b> · ${escape(c.issuer)} · ${when(c.date)}${c.link ? ` · ${l.verify}${colon(lang)}${link(c.link)}` : ''}</p>`).join('')
  const languages = d.languages.map(x => `${escape(x.language)}${paren(escape(x.level), lang)}`).join(proseSep(lang))

  // Skills come before the experience: recruiters and keyword screens read
  // the first third of page one most closely. Education, certifications and
  // languages each get their own standard heading, which parsers look for.
  const body = keep(`${header}
    <h2>${l.summary}</h2><p>${escape(content.profile)}</p>
    <h2>${l.skills}</h2><div class="skills">${skills}</div>
    <h2>${l.experience}</h2>${experience}
    <h2>${l.projects}</h2>${projects}${otherProjects}
    <h2>${l.education}</h2><div class="facts">${education}</div>
    <h2>${l.certifications}</h2><div class="facts">${certifications}</div>
    <h2>${l.languages}</h2><div class="facts"><p>${languages}</p></div>`, lang)

  const keywords = content.skills.flatMap(s => s.names).join(', ')
  return `<!doctype html><html lang="${htmlLang(lang)}" dir="${htmlDir(lang)}"><head><meta charset="utf-8"><title>${escape(d.hero.latinName ?? d.hero.name)} - ${escape(d.hero.title)} - ${l.cv}</title><meta name="author" content="${escape(d.hero.latinName ?? d.hero.name)}"><meta name="description" content="${escape(d.meta.description)}"><meta name="keywords" content="${escape(keywords)}"><style>${styles}</style></head><body class="${lang}">${body}</body></html>`
}

// The share image uses the site's own type and colours (assets/fonts) and the
// still picture of the hero globe (scripts/globe/capture-posters.mjs).
const renderShareImage = (d) => {
  const assets = pathToFileURL(resolve('assets/fonts')).href
  const full = pathToFileURL(resolve('scripts/fonts/web-src')).href // untrimmed web fonts
  const globe = pathToFileURL(resolve('public/globe/poster-tall-light.webp')).href
  const products = d.projects.filter(p => p.featured).map(p => escape(p.title)).join(' · ')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
    @font-face { font-family: 'Newsreader'; font-weight: 200 800; src: url('${full}/newsreader-latin-opsz-normal.woff2') format('woff2-variations'); }
    @font-face { font-family: 'Newsreader'; font-style: italic; font-weight: 200 800; src: url('${full}/newsreader-latin-opsz-italic.woff2') format('woff2-variations'); }
    @font-face { font-family: 'Inter'; font-weight: 100 900; src: url('${full}/inter-latin-opsz-normal.woff2') format('woff2-variations'); }
    @font-face { font-family: 'Plex Mono'; font-weight: 500; src: url('${assets}/ibm-plex-mono-latin-500-normal.woff2') format('woff2'); }
    * { box-sizing: border-box; margin: 0; }
    body { width: 1200px; height: 630px; overflow: hidden; background: #f5f3ee; color: #15171c; font-family: 'Inter', Arial, sans-serif; }
    .glow { position: absolute; inset: 0; background: radial-gradient(60% 80% at 100% 0%, rgba(15, 106, 93, 0.22), transparent 70%), radial-gradient(40% 60% at 0% 0%, rgba(160, 106, 16, 0.14), transparent 70%), radial-gradient(40% 50% at 55% 110%, rgba(43, 95, 169, 0.13), transparent 70%), radial-gradient(30% 40% at 100% 100%, rgba(185, 69, 43, 0.12), transparent 70%); }
    .wrap { position: relative; display: grid; grid-template-columns: 1fr 380px; gap: 52px; align-items: center; height: 630px; padding: 0 70px; }
    .kicker { font-family: 'Plex Mono', monospace; font-size: 19px; letter-spacing: 2.4px; color: #454a54; }
    h1 { margin: 26px 0 16px; font-family: 'Newsreader', Georgia, serif; font-size: 96px; font-weight: 500; line-height: 0.96; letter-spacing: -2.6px; }
    h2 { width: fit-content; padding-right: 6px; font-family: 'Newsreader', Georgia, serif; font-size: 37px; font-style: italic; font-weight: 400; letter-spacing: -0.4px; background: linear-gradient(95deg, #0f6a5d 10%, #2b5fa9 62%, #6a4bb0); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .products { margin-top: 34px; padding-top: 22px; border-top: 1.5px solid #cbc7bb; font-size: 21px; line-height: 1.5; color: #454a54; }
    .products b { display: block; margin-bottom: 4px; font-family: 'Plex Mono', monospace; font-size: 15px; font-weight: 500; letter-spacing: 2px; color: #676c78; }
    .site { margin-top: 20px; font-size: 22px; font-weight: 600; }
    .globe { width: 380px; height: 403px; border-radius: 34px; overflow: hidden; background: radial-gradient(90% 70% at 80% 0%, rgba(43, 95, 169, 0.12), transparent 70%), linear-gradient(165deg, #faf9f5, #efece4); box-shadow: 0 0 0 1px rgba(21, 23, 28, 0.08), 0 40px 70px -34px rgba(21, 23, 28, 0.45); }
    .globe img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 0; }
  </style></head><body><div class="glow"></div><div class="wrap"><div>
    <p class="kicker">${escape(d.hero.title.toUpperCase())} · ${escape(d.hero.location.toUpperCase())}</p>
    <h1>${escape(d.hero.latinName ?? d.hero.name).replace(' ', '<br>')}</h1>
    <h2>${escape(d.hero.headline)}</h2>
    <p class="products"><b>PRODUCTS</b>${products}</p>
    <p class="site">${escape(displayUrl(config.meta.siteUrl))}</p>
  </div><div class="globe"><img src="${globe}" alt=""></div></div></body></html>`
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

const browser = await launch()
await mkdir('output/pdf', { recursive: true })
try {
  for (const lang of ['en', 'fr', 'jp', 'ar']) {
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
      margin: { top: '11mm', bottom: '12mm', left: '13mm', right: '13mm' },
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
  await copyFile('public/CV_Ghassen_Bargougui-en.pdf', 'public/CV_Ghassen_Bargougui.pdf')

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
