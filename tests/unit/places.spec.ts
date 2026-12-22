import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PLACE_CITIES, jobAnchor, placeOf } from '~/composables/usePlaces'
import { GLOBE_GEOMETRY } from '~/data/globe/geometry.generated'
import { GLOBE_LINES } from '~/data/globe/lines.generated'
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

  it('gives each place a point on both globe views and a label in every language', () => {
    for (const view of ['wide', 'tall'] as const) {
      const geometry = GLOBE_GEOMETRY[view]
      for (const city of PLACE_CITIES) {
        const [x, y] = geometry.cities[city]
        expect(x, `${view} ${city}`).toBeGreaterThan(0)
        expect(x, `${view} ${city}`).toBeLessThan(geometry.width)
        expect(y, `${view} ${city}`).toBeGreaterThan(0)
        expect(y, `${view} ${city}`).toBeLessThan(geometry.height)
      }
      // The route is drawn Tunis to Luxembourg, then on to Fukuoka.
      expect(geometry.legs.first.startsWith('M')).toBe(true)
      expect(geometry.legs.second.startsWith('M')).toBe(true)
    }
    for (const city of PLACE_CITIES) {
      for (const language of ['en', 'fr', 'jp', 'ar']) {
        expect(getResumeUiCopy(language).hero.cities[city]).toBeTruthy()
      }
    }
  })

  it('ships the engraved line work for both globe views, within the weight budget', () => {
    for (const view of ['wide', 'tall'] as const) {
      const lines = GLOBE_LINES[view]
      for (const layer of ['graticule', 'hatch', 'coast'] as const) {
        expect(lines[layer].length, `${view} ${layer}`).toBeGreaterThan(500)
        expect(lines[layer], `${view} ${layer}`).toMatch(/^[Mm][\d\s.,MmLlHhVvZz-]+$/)
      }
    }
    // Both views together stay under 35 kB once compressed (the page inlines them).
    const both = gzipSync(JSON.stringify(GLOBE_LINES)).length
    expect(both).toBeLessThan(35_000)
  })
})
