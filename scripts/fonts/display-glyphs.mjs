/* Lists the Japanese and Arabic characters the page sets in its display
 * faces, so those faces can be cut down to exactly what is drawn.
 *
 *   node scripts/fonts/display-glyphs.mjs      (Node 23.6 or newer: it reads the .ts copy files)
 *
 * writes scripts/fonts/display-glyphs.json, which build-web-fonts.py reads.
 * tests/unit/displayFonts.spec.ts fails while that file is out of date, so a
 * content change that needs a new glyph cannot ship with a fallback face.
 *
 * Japanese: headings and labels only (long text uses the device's font), plus
 * all kana and punctuation. Arabic: every Arabic letter and mark in the data
 * and interface copy, because a word must come from one face to stay joined.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const strings = (value) =>
  typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : []

/** Text of the résumé data that the design sets as a heading or a label. */
const labelsOf = (data) => [
  data.hero.name, data.hero.headline, data.hero.title, data.hero.location,
  ...(data.about.focus ?? []).map((item) => item.title),
  ...Object.keys(data.skills),
  ...data.experience.flatMap((entry) => [
    entry.company, entry.position, entry.location, entry.assignment,
    ...(entry.roles ?? []).map((role) => role.position),
    ...(entry.projects ?? []).map((project) => project.title),
  ]),
  ...data.projects.flatMap((project) => [project.title, project.status, project.platforms, project.role]),
  ...data.education.flatMap((entry) => [entry.degree, entry.institution]),
  ...data.certifications.map((entry) => entry.name),
  ...data.languages.flatMap((entry) => [entry.language, entry.level]),
].filter(Boolean)

// Hiragana and katakana, without the two unassigned code points.
const KANA = Array.from({ length: 0x30ff - 0x3041 + 1 }, (_, i) => 0x3041 + i)
  .filter((code) => code !== 0x3097 && code !== 0x3098)
  .map((code) => String.fromCodePoint(code))
  .join('')
const JA_PUNCTUATION = '、。・「」（）ー〜：！？｜／　'
const isJapanese = (char) => /[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/.test(char)
const isArabic = (char) => /[\u0600-\u06ff]/.test(char)
const unique = (text, keep) => [...new Set([...text].filter(keep))].sort().join('')

/**
 * @param {{ jp: object, ar: object }} data résumé data per language
 * @param {{ jp: object, ar: object }} copy interface strings per language (any nesting)
 */
export const displayGlyphs = (data, copy) => ({
  ja: unique(KANA + JA_PUNCTUATION + labelsOf(data.jp).join('') + strings(copy.jp).join(''), isJapanese),
  ar: unique(strings(data.ar).join('') + strings(copy.ar).join('') + '،؛؟ًٌٍَُِّْ', isArabic),
})

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = new URL('../../', import.meta.url)
  const load = (code) => JSON.parse(readFileSync(new URL(`public/cv-data-${code}.json`, root), 'utf8'))
  const { getResumeUiCopy } = await import(/* @vite-ignore */ new URL('data/resume-ui.ts', root).href)
  const { getAtlasCopy } = await import(/* @vite-ignore */ new URL('data/atlas.ts', root).href)
  const glyphs = displayGlyphs(
    { jp: load('jp'), ar: load('ar') },
    { jp: [getResumeUiCopy('jp'), getAtlasCopy('jp')], ar: [getResumeUiCopy('ar'), getAtlasCopy('ar')] },
  )
  writeFileSync(new URL('scripts/fonts/display-glyphs.json', root), `${JSON.stringify(glyphs, null, 2)}\n`)
  console.log(`ja: ${[...glyphs.ja].length} characters, ar: ${[...glyphs.ar].length} characters`)
}
