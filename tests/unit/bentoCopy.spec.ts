import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  PLAYTIME_STATS,
  PRODUCT_LAYOUTS,
  PRODUCT_ORDER,
  PRODUCT_SHOTS,
  PRODUCT_SIZES,
  SKILL_GROUPS_EN,
  SKILL_SLOTS,
  fill,
  getBentoCopy,
} from '~/data/bento'
import type { CVData } from '~/types/cv'

const languages = ['en', 'fr', 'jp', 'ar']
const load = (language: string) =>
  JSON.parse(readFileSync(resolve(process.cwd(), `public/cv-data-${language}.json`), 'utf8')) as CVData

/* Every leaf of a strings object, as "path = text". */
const leaves = (value: unknown, path = ''): string[] => {
  if (typeof value === 'string') return [`${path} = ${value}`]
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, child]: [string, unknown]) => leaves(child, path ? `${path}.${key}` : key))
  }
  return []
}
const keys = (value: unknown) => leaves(value).map((line: string) => line.split(' = ')[0]).sort()

describe('interface strings of the Bento Studio design', () => {
  it('exist in every language, with the same keys and no empty text', () => {
    const reference = keys(getBentoCopy('en'))
    expect(reference.length).toBeGreaterThan(0)
    for (const language of languages) {
      expect(keys(getBentoCopy(language)), language).toEqual(reference)
      for (const line of leaves(getBentoCopy(language))) {
        expect(line.split(' = ')[1]?.trim(), `${language}: ${line}`).toBeTruthy()
      }
    }
  })

  it('are translated, not left in English', () => {
    const english = leaves(getBentoCopy('en'))
    for (const language of ['fr', 'jp', 'ar']) {
      const same = leaves(getBentoCopy(language)).filter(
        (line: string) => english.includes(line) && /[a-z]{4,}/i.test(line.split(' = ')[1] ?? ''),
      )
      // Product names, code and place-holders may match; whole sentences may not.
      expect(same.filter((line: string) => (line.split(' = ')[1] ?? '').split(' ').length > 3), language).toEqual([])
    }
  })

  it('keep the same place-holders in every language', () => {
    const holders = (text: string) => (text.match(/\{[a-z]+\}/gi) ?? []).sort()
    const english = leaves(getBentoCopy('en'))
    for (const language of ['fr', 'jp', 'ar']) {
      leaves(getBentoCopy(language)).forEach((line: string, index: number) => {
        expect(holders(line), `${language}: ${line}`).toEqual(holders(english[index] ?? ''))
      })
    }
  })

  it('write Japanese and Arabic in their own script, with Western digits in Arabic', () => {
    const text = (language: string) => leaves(getBentoCopy(language)).map((line: string) => line.split(' = ')[1] ?? '')
    for (const line of text('jp')) {
      if (/^[\s{}a-z·+:.\d/-]*$/i.test(line)) continue
      expect(line, line).toMatch(/[\u3040-\u30ff\u4e00-\u9fff]/)
    }
    for (const line of text('ar')) {
      expect(line, line).not.toMatch(/[\u0660-\u0669\u06f0-\u06f9\u0640]/)
      if (/^[\s{}a-z·+:.\d/-]*$/i.test(line)) continue
      expect(line, line).toMatch(/[\u0600-\u06ff]/)
    }
  })

  it('fall back to English for an unknown language, and read "ja" as Japanese', () => {
    expect(getBentoCopy('xx')).toEqual(getBentoCopy('en'))
    expect(getBentoCopy(null)).toEqual(getBentoCopy('en'))
    expect(getBentoCopy('ja')).toEqual(getBentoCopy('jp'))
  })

  it('fill place-holders and leave unknown ones as written', () => {
    expect(fill('{n} of {total} skills', { n: 2, total: 5 })).toBe('2 of 5 skills')
    expect(fill('since {date}', {})).toBe('since {date}')
  })

  /* Content rules reach the interface strings too: they sit beside the
   * Rakuten role and the first screen. */
  it('add no title, tool or claim the résumé rules keep out of the first screen', () => {
    for (const language of languages) {
      const all = leaves(getBentoCopy(language)).join('\n')
      expect(all, language).not.toMatch(/architect|\bSRE\b|\blead\b|manager|senior|アーキテクト|مهندس معماري/i)
      expect(all, language).not.toMatch(/Helidon|JDK|e-Navi|Kubernetes|GCP|LLM|agent|エージェント|وكيل/i)
      expect(all, language).not.toMatch(/JLPT|N[1-5]\b/)
      // No figure of its own: numbers come from the résumé data.
      expect(all.replace(/UTC\+9/g, ''), language).not.toMatch(/\d/)
    }
  })
})

describe('what the product tiles and the skills stack take from the résumé', () => {
  it('has a composed tile, a size and a place for each of the six featured products', () => {
    const featured = load('en').projects.filter((project) => project.featured).map((project) => project.slug)
    expect([...PRODUCT_LAYOUTS].sort()).toEqual([...featured].sort())
    expect([...PRODUCT_ORDER].sort()).toEqual([...featured].sort())
    expect(Object.keys(PRODUCT_SIZES).every((slug: string) => featured.includes(slug))).toBe(true)
  })

  it('draws only screenshots the product really has', () => {
    const projects = load('en').projects
    for (const [slug, names] of Object.entries(PRODUCT_SHOTS)) {
      const project = projects.find((entry) => entry.slug === slug)
      expect(project, slug).toBeTruthy()
      expect(names.length, slug).toBeGreaterThan(0)
      for (const name of names) {
        const image = project?.images?.find((entry) => entry.src.endsWith(`/${name}.webp`))
        expect(image, `${slug}: ${name}`).toBeTruthy()
        expect(existsSync(resolve(process.cwd(), `public${image?.src}`)), image?.src).toBe(true)
      }
    }
  })

  it.each(languages)('states each Playtime counter in the %s résumé text', (language) => {
    const playtime = load(language).projects.find((project) => project.slug === 'playtime')
    const text = [playtime?.summary, ...(playtime?.outcomes ?? [])].join(' ')
    expect(PLAYTIME_STATS.map((stat) => stat.value)).toEqual([36, 10, 19])
    for (const stat of PLAYTIME_STATS) {
      expect(text, `${language}: ${stat.value}`).toMatch(new RegExp(`(^|\\D)${stat.value}(\\D|$)`))
    }
  })

  it('places the skill groups by position, so the English order is pinned', () => {
    expect(Object.keys(load('en').skills)).toEqual([...SKILL_GROUPS_EN])
    expect(SKILL_SLOTS.length).toBe(SKILL_GROUPS_EN.length)
    expect(new Set(SKILL_SLOTS.map((slot) => slot.area)).size).toBe(SKILL_SLOTS.length)
    for (const language of ['fr', 'jp', 'ar']) {
      expect(Object.keys(load(language).skills).length, language).toBe(SKILL_SLOTS.length)
    }
  })
})
