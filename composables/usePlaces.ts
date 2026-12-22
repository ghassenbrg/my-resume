import type { Experience } from '~/types/cv'

/* The three places worked in, oldest first. Each has a colour on the page
 * (see `[data-place]` in bento-experience.css) and a stop on the hero's route. */
export const PLACE_CITIES = ['tunis', 'luxembourg', 'fukuoka'] as const
export type PlaceCity = (typeof PLACE_CITIES)[number]

export interface Place {
  city: PlaceCity
  /** Location as the résumé data writes it, e.g. "Tunis, Tunisia". */
  location: string
  /** First and last year there, e.g. "2019 – 2024". */
  years: string
  employers: string[]
  /** Id of the most recent role there, for links. */
  anchor: string
  current: boolean
}

/** Id of a role's entry in the Experience section. The same in every language. */
export const jobAnchor = (experience: Pick<Experience, 'startDate'>) => `job-${experience.startDate.slice(0, 7)}`

/** Which of the three places a location string names, if any. */
export const placeOf = (location: string, names: Record<PlaceCity, string>): PlaceCity | null =>
  PLACE_CITIES.find((city: PlaceCity) => location.includes(names[city])) ?? null

/* Places, years and employers come from the experience entries, so they can
 * never disagree with the Experience section. */
export const usePlaces = () => {
  const { cvData, uiCopy } = useCvData()
  return computed((): Place[] => {
    const experience: Experience[] = cvData.value?.experience ?? []
    const names = uiCopy.value.hero.cities
    return PLACE_CITIES.flatMap((city: PlaceCity) => {
      const entries = experience.filter((entry: Experience) => placeOf(entry.location, names) === city)
      if (!entries.length) return []
      const from = entries.map((entry: Experience) => entry.startDate.slice(0, 4)).sort()[0]
      const current = entries.some((entry: Experience) => !entry.endDate)
      const to = current
        ? uiCopy.value.meta.present
        : entries.map((entry: Experience) => (entry.endDate ?? '').slice(0, 4)).sort().reverse()[0]
      return [
        {
          city,
          location: entries[0].location,
          years: `${from} – ${to}`,
          employers: [...new Set(entries.map((entry: Experience) => entry.company))],
          anchor: jobAnchor(entries[0]),
          current,
        },
      ]
    })
  })
}
