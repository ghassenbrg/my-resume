import { describe, expect, it } from 'vitest'
import { fillFx, getExperienceFxCopy, postmarkYears, stationNumber } from '~/data/fx/experience'
import { getHeroFxCopy } from '~/data/fx/hero'
import { getVoiceCopy } from '~/data/fx/voice'
import { getWorkFxCopy } from '~/data/fx/work'

const languages = ['en', 'fr', 'jp', 'ar']

/* Every leaf of a strings object, as "path = text". */
const leaves = (value: unknown, path = ''): string[] => {
  if (typeof value === 'string') return [`${path} = ${value}`]
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, child]: [string, unknown]) => leaves(child, path ? `${path}.${key}` : key))
  }
  return []
}
const keys = (value: unknown) => leaves(value).map((line: string) => line.split(' = ')[0]).sort()

const sets: [string, (language: string) => unknown][] = [
  ['hero', getHeroFxCopy],
  ['experience', getExperienceFxCopy],
  ['work', getWorkFxCopy],
  ['voice', getVoiceCopy],
]

describe('interface strings of the interactive pieces', () => {
  it.each(sets)('%s strings exist in every language, with the same keys and no empty text', (_name, get) => {
    const reference = keys(get('en'))
    expect(reference.length).toBeGreaterThan(0)
    for (const language of languages) {
      expect(keys(get(language)), language).toEqual(reference)
      for (const line of leaves(get(language))) {
        expect(line.split(' = ')[1]?.trim(), `${language}: ${line}`).toBeTruthy()
      }
    }
  })

  it.each(sets)('%s strings are translated, not left in English', (_name, get) => {
    const english = leaves(get('en'))
    for (const language of ['fr', 'jp', 'ar']) {
      const same = leaves(get(language)).filter((line: string) => english.includes(line) && /[a-z]{4,}/i.test(line.split(' = ')[1] ?? ''))
      // Product names, code and place-holders may match; whole sentences may not.
      expect(same.filter((line: string) => (line.split(' = ')[1] ?? '').split(' ').length > 3), language).toEqual([])
    }
  })

  it('keeps the same place-holders in every language', () => {
    const holders = (text: string) => (text.match(/\{[a-z]+\}/gi) ?? []).sort()
    for (const [, get] of sets) {
      const english = leaves(get('en'))
      for (const language of ['fr', 'jp', 'ar']) {
        leaves(get(language)).forEach((line: string, index: number) => {
          expect(holders(line), `${language}: ${line}`).toEqual(holders(english[index] ?? ''))
        })
      }
    }
  })

  it('falls back to English for an unknown language', () => {
    expect(getHeroFxCopy('xx')).toEqual(getHeroFxCopy('en'))
    expect(getWorkFxCopy(null)).toEqual(getWorkFxCopy('en'))
  })

  it('formats positions, station numbers and postmark years', () => {
    expect(fillFx('{i} / {n}', { i: 2, n: 5 })).toBe('2 / 5')
    expect(stationNumber(0)).toBe('01')
    expect(postmarkYears('2019-10-01', '2024-08-31')).toMatch(/2019.+2024/)
    expect(postmarkYears('2025-12-01')).toMatch(/^2025/)
  })
})
