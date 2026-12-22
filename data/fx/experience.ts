/* Interface strings and small text helpers for the Experience set pieces
 * (the city "stations", the postmarks and the route under the profile).
 * Résumé content stays in public/cv-data-*.json; every number these strings
 * carry is counted from that data by the component that uses them. */
export type ExperienceFxLanguage = 'en' | 'fr' | 'jp' | 'ar'

export interface ExperienceFxCopy {
  /** Line beside "Where I have worked". "{cities}", "{employers}" and "{year}" are counted from the experience entries. */
  routeSummary: string
  /** Position inside a side-scrolling row. "{i}" and "{n}" are the position and the total. */
  position: string
}

export const experienceFxCopy: Record<ExperienceFxLanguage, ExperienceFxCopy> = {
  en: {
    routeSummary: '{cities} cities · {employers} employers · since {year}',
    position: '{i} / {n}',
  },
  fr: {
    routeSummary: '{cities} villes · {employers} employeurs · depuis {year}',
    position: '{i} / {n}',
  },
  jp: {
    routeSummary: '{cities}都市 · {employers}社 · {year}年から',
    position: '{i} / {n}',
  },
  ar: {
    routeSummary: '{cities} مدن · {employers} جهات عمل · منذ {year}',
    position: '{i} / {n}',
  },
}

export const getExperienceFxCopy = (language: string): ExperienceFxCopy =>
  experienceFxCopy[(language in experienceFxCopy ? language : 'en') as ExperienceFxLanguage]

/** Replaces "{name}" markers in an interface string. */
export const fillFx = (template: string, values: Record<string, string | number>): string =>
  template.replace(/\{(\w+)\}/g, (match: string, key: string) => (key in values ? String(values[key]) : match))

/** "2019 – 2024" stays as it is; the place still lived in is left open: "2025 –". */
export const stationYears = (years: string, current: boolean): string =>
  current ? `${years.split(' – ')[0]} –` : years

/** Two digits, as the place pictures are numbered: 1 → "01". */
export const stationNumber = (index: number): string => String(index + 1).padStart(2, '0')

/** The years a role covers, for its postmark: "2019–2024", "2025" or, when it is the current one, "2025–". */
export const postmarkYears = (startDate: string, endDate?: string): string => {
  const from = startDate.slice(0, 4)
  if (!endDate) return `${from}–`
  const to = endDate.slice(0, 4)
  return from === to ? from : `${from}–${to}`
}

/** A location as ring text: "Tunis, Tunisia" → ["TUNIS", "TUNISIA"], "福岡（日本）" → ["福岡", "日本"]. */
export const postmarkParts = (location: string): string[] =>
  location
    .split(/[,،、（(）)]/)
    .map((part: string) => part.trim().toUpperCase())
    .filter(Boolean)
