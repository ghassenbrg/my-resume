import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8')
const stylesheets = readdirSync(resolve(process.cwd(), 'assets/css')).filter((name) => name.endsWith('.css'))

/* Arabic is laid out right to left. The layout mirrors only while spacing,
 * borders and alignment are written with start/end instead of left/right. */
describe('right-to-left layout', () => {
  it('sets the page direction from the language', () => {
    const app = read('app.vue')
    expect(app).toContain('languageDirection(activeLanguage.value)')
    expect(app).toMatch(/dir:\s*htmlDir\.value/)
  })

  it.each(stylesheets)('%s spaces and aligns with start/end, not left/right', (name) => {
    const css = read(`assets/css/${name}`).replace(/\/\*[\s\S]*?\*\//g, '')
    const physical = css.match(/\b(?:margin|padding|border)-(?:left|right)(?:-[a-z]+)?\s*:|text-align:\s*right|float:\s*(?:left|right)/g) ?? []
    expect(physical, `${name}: use margin-inline-start, padding-inline-end, border-inline-start, text-align: start/end`).toEqual([])
  })

  it('gives Arabic its own type rules: no letter spacing, no italics', () => {
    const css = read('assets/css/main.css')
    expect(css).toMatch(/:lang\(ar\) \*[\s\S]{0,120}letter-spacing: 0 !important/)
    expect(css).toMatch(/font-style: normal !important/)
    expect(css).toContain('[dir="rtl"]')
  })

  it('serves an Arabic page, PDF and sitemap entry', () => {
    const config = JSON.parse(read('public/cv-config.json')) as { cvLinks: Record<string, string> }
    expect(config.cvLinks.ar).toBe('/CV_Ghassen_Bargougui-ar.pdf')
    expect(() => read(`public${config.cvLinks.ar}`)).not.toThrow()
    expect(read('public/sitemap.xml')).toContain('hreflang="ar" href="https://ghassen.io/ar"')
    expect(read('public/llms.txt')).toContain('/ar)')
  })
})
