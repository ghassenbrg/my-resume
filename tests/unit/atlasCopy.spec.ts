import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PRODUCT_STAGES, getAtlasCopy, stageOf } from '~/data/atlas'
import type { CVData } from '~/types/cv'

const LANGUAGES = ['en', 'fr', 'jp', 'ar'] as const
const load = (language: string) =>
  JSON.parse(readFileSync(resolve(process.cwd(), `public/cv-data-${language}.json`), 'utf8')) as CVData

/** Every leaf of a copy object as "path: type", so two languages can be compared. */
const shape = (value: unknown, path = ''): string[] => {
  if (Array.isArray(value)) return value.flatMap((item, index) => shape(item, `${path}[${index}]`))
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, item]) => shape(item, path ? `${path}.${key}` : key))
  }
  return [`${path}: ${typeof value}`]
}
const strings = (value: unknown): string[] =>
  typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : []

describe('Night Atlas interface strings', () => {
  it('has the same keys in every language, none of them empty', () => {
    const reference = shape(getAtlasCopy('en'))
    for (const language of LANGUAGES) {
      const copy = getAtlasCopy(language)
      expect(shape(copy), language).toEqual(reference)
      for (const text of strings(copy)) {
        expect(text.trim().length, `${language}: "${text}"`).toBeGreaterThan(0)
      }
    }
  })

  it('translates every string that is a sentence or a word (product names stay as they are)', () => {
    const english = strings(getAtlasCopy('en'))
    for (const language of ['fr', 'jp', 'ar'] as const) {
      const translated = strings(getAtlasCopy(language))
      const same = translated.filter((text, index) => text === english[index])
      // Only the certification name and its "Java SE 11" unit are the same everywhere.
      expect(same.every((text) => /Java SE 11/.test(text)), `${language}: ${same.join(' | ')}`).toBe(true)
    }
  })

  it('keeps the {company} placeholder in the line that names the employer', () => {
    for (const language of LANGUAGES) {
      expect(getAtlasCopy(language).hero.at, language).toContain('{company}')
    }
  })

  it('has one short fact for each key figure of the résumé data, in the same order', () => {
    for (const language of LANGUAGES) {
      const highlights = load(language).about.highlights ?? []
      const facts = getAtlasCopy(language).hero.facts
      expect(facts.length, language).toBe(highlights.length)
      // The figures themselves come from the data; the short wording must not repeat or change them.
      for (const fact of facts) {
        expect(fact.unit, language).not.toMatch(/^\d/)
      }
    }
    // The figures are the same in every language, so the same wording order fits all four.
    const values = LANGUAGES.map((language) => (load(language).about.highlights ?? []).map((item) => item.value))
    for (const list of values) expect(list).toEqual(values[0])
  })

  it('names only what the résumé data already states', () => {
    for (const language of LANGUAGES) {
      // The certification's own name carries the only number.
      const text = strings(getAtlasCopy(language)).join(' ').replaceAll('Java SE 11', '')
      expect(text, language).not.toMatch(/architect|\bSRE\b|\blead|manager|senior/i)
      expect(text, language).not.toMatch(/\d/)
    }
  })

  it('falls back to English for an unknown language', () => {
    expect(getAtlasCopy('xx')).toEqual(getAtlasCopy('en'))
    expect(getAtlasCopy(null)).toEqual(getAtlasCopy('en'))
  })

  it('gives a stage of its own only to products that exist, and a card to the rest', () => {
    const slugs = load('en').projects.map((project) => project.slug).filter(Boolean)
    for (const slug of Object.keys(PRODUCT_STAGES)) {
      expect(slugs, slug).toContain(slug)
    }
    expect(stageOf('pockito')).toBe('orbit')
    expect(stageOf('unknown')).toBe('card')
    expect(stageOf(undefined)).toBe('card')
  })
})
