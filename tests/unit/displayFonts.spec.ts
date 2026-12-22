import { existsSync, readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { displayGlyphs } from '../../scripts/fonts/display-glyphs.mjs'
import { getAtlasCopy } from '~/data/atlas'
import { getResumeUiCopy } from '~/data/resume-ui'

const root = (path: string) => resolve(process.cwd(), path)
const read = (path: string) => readFileSync(root(path), 'utf8')
const json = (path: string) => JSON.parse(read(path))

/* The Japanese and Arabic display fonts hold only the characters the page
 * sets large. When the content or the interface strings change, the list
 * (and then the fonts) must be rebuilt: scripts/fonts/README.md says how. */
describe('display fonts for Japanese and Arabic', () => {
  it('has a committed glyph list that matches the current content and interface strings', () => {
    const computed = displayGlyphs(
      { jp: json('public/cv-data-jp.json'), ar: json('public/cv-data-ar.json') },
      {
        jp: [getResumeUiCopy('jp'), getAtlasCopy('jp')],
        ar: [getResumeUiCopy('ar'), getAtlasCopy('ar')],
      },
    )
    const committed = json('scripts/fonts/display-glyphs.json') as { ja: string; ar: string }
    expect(committed.ja, 'run: node scripts/fonts/display-glyphs.mjs, then rebuild the fonts').toBe(computed.ja)
    expect(committed.ar, 'run: node scripts/fonts/display-glyphs.mjs, then rebuild the fonts').toBe(computed.ar)
  })

  it('covers the name and the large headings in both scripts', () => {
    const committed = json('scripts/fonts/display-glyphs.json') as { ja: string; ar: string }
    const large = (language: 'jp' | 'ar') => {
      const data = json(`public/cv-data-${language}.json`)
      const ui = getResumeUiCopy(language).sections
      return [data.hero.name, ui.aboutTitle, ui.experienceTitle, ui.projectsTitle, ui.skillsTitle, ui.educationTitle, ui.contactTitlePre, ui.contactTitleAccent].join('')
    }
    for (const char of large('jp')) {
      if (/[\u3040-\u30ff\u3400-\u9fff]/.test(char)) expect(committed.ja, `ja: ${char}`).toContain(char)
    }
    for (const char of large('ar')) {
      if (/[\u0600-\u06ff]/.test(char)) expect(committed.ar, `ar: ${char}`).toContain(char)
    }
    expect(json('public/cv-data-ar.json').hero.name).toBe('غسّان برقوقي')
  })

  it('ships every font the stylesheet names, each with its licence, and nothing from another host', () => {
    const css = read('assets/css/main.css')
    const files = [...css.matchAll(/url\("\.\.\/fonts\/([^"]+)"\)/g)].map((match) => match[1])
    expect(files.sort()).toEqual([
      'ibm-plex-sans-arabic-light-display.woff2',
      'inter-latin-trim.woff2',
      'inter-tight-latin-trim.woff2',
      'noto-sans-jp-light-display.woff2',
    ])
    for (const file of files) {
      expect(existsSync(root(`assets/fonts/${file}`)), file).toBe(true)
    }
    for (const licence of ['OFL-Inter.txt', 'OFL-Inter-Tight.txt', 'OFL-Noto-Sans-JP.txt', 'OFL-IBM-Plex-Sans-Arabic.txt']) {
      expect(read(`assets/fonts/${licence}`), licence).toMatch(/SIL OPEN FONT LICENSE/i)
    }
    expect(css).not.toMatch(/https?:\/\//)
  })

  it('keeps the two extra scripts small and off pages that do not use them', () => {
    const css = read('assets/css/main.css')
    expect(statSync(root('assets/fonts/noto-sans-jp-light-display.woff2')).size).toBeLessThan(70_000)
    expect(statSync(root('assets/fonts/ibm-plex-sans-arabic-light-display.woff2')).size).toBeLessThan(30_000)
    // A unicode-range keeps each face from loading unless the page has that script.
    const faces = css.split('@font-face').slice(1).map((block) => block.slice(0, block.indexOf('}')))
    for (const name of ['Atlas JP', 'Atlas Arabic']) {
      const face = faces.find((block) => block.includes(`"${name}"`))
      expect(face, name).toBeTruthy()
      expect(face, name).toContain('unicode-range')
    }
  })
})
