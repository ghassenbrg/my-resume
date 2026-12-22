import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PLACE_CITIES, jobAnchor, placeOf } from '~/composables/usePlaces'
import { getResumeUiCopy } from '~/data/resume-ui'
import type { CVData } from '~/types/cv'

const load = (language: string) =>
  JSON.parse(readFileSync(resolve(process.cwd(), `public/cv-data-${language}.json`), 'utf8')) as CVData

describe('places worked in', () => {
  it.each(['en', 'fr', 'jp', 'ar'])('maps every %s role to one of the three places', (language) => {
    const names = getResumeUiCopy(language).hero.cities
    const places = load(language).experience.map((entry) => placeOf(entry.location, names))

    expect(places).toEqual(['fukuoka', 'luxembourg', 'luxembourg', 'tunis'])
  })

  it('gives each role the same link target in every language', () => {
    const anchors = ['en', 'fr', 'jp', 'ar'].map((language) => load(language).experience.map(jobAnchor))

    expect(anchors[0]).toEqual(['job-2025-12', 'job-2025-02', 'job-2024-09', 'job-2019-10'])
    expect(anchors[1]).toEqual(anchors[0])
    expect(anchors[2]).toEqual(anchors[0])
    expect(new Set(anchors[0]).size).toBe(anchors[0].length)
  })

  it('ships a picture and a globe label for each place', () => {
    for (const city of PLACE_CITIES) {
      for (const size of [768, 1536]) {
        expect(() => readFileSync(resolve(process.cwd(), `public/art/${city}-${size}.webp`))).not.toThrow()
      }
      for (const language of ['en', 'fr', 'jp', 'ar']) {
        expect(getResumeUiCopy(language).hero.cities[city]).toBeTruthy()
      }
    }
    for (const poster of ['tall-light', 'tall-dark', 'wide-light', 'wide-dark']) {
      expect(() => readFileSync(resolve(process.cwd(), `public/globe/poster-${poster}.webp`))).not.toThrow()
    }
  })
})
