/* Pure formatting helpers for CV rendering (timeline, monograms).
 * Ported from the design's lib.jsx so components stay declarative & testable. */

/* Initials for monogram placeholders (company / project tiles). */
export const initials = (name: string): string => {
  const clean = name.replace(/\(.*?\)/g, '').trim()
  const words = clean.split(/[\s&]+/).filter(Boolean)

  if (words.length === 0) {
    return '?'
  }

  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase()
  }

  return (words[0][0] + words[1][0]).toUpperCase()
}

/* Deterministic hue per string -> tints monogram tiles for variety. */
export const hueOf = (value: string): number => {
  let hash = 0

  for (let index = 0; index < value.length; index += 1) {
    hash = value.charCodeAt(index) + ((hash << 5) - hash)
  }

  return Math.abs(hash) % 360
}

/* Tile gradient background derived from a string (oklch keeps tints tasteful). */
export const tileGradient = (
  value: string,
  light = 0.32,
  dark = 0.2,
  lightChroma = 0.07,
  darkChroma = 0.05,
): string => {
  const hue = hueOf(value)

  return `linear-gradient(140deg, oklch(${light} ${lightChroma} ${hue}), oklch(${dark} ${darkChroma} ${hue}))`
}

/* Dates are written from these tables, not by the browser's own date
 * formatter: Safari, Firefox and the server that prepares the pages do not
 * agree on every language (Safari writes "22 ديسمبر، 2026" where the server
 * writes "22 ديسمبر 2026"), and a page whose text differs from its prepared
 * HTML is repaired on load. ('jp' is our alias for Japanese.) */
const MONTHS: Record<'en' | 'fr' | 'ar', { short: string[]; long: string[] }> = {
  en: {
    short: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    long: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  },
  fr: {
    short: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
    long: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  },
  ar: {
    short: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
    long: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
  },
}
const monthsOf = (language: string) => MONTHS[language as 'en' | 'fr' | 'ar'] ?? MONTHS.en
const isJapanese = (language: string) => language === 'jp' || language === 'ja'
/* Year, month (1 to 12) and day, read from the ISO text itself so no time zone is involved. */
const datePartsOf = (iso: string): [number, number, number] => {
  const [year = 0, month = 1, day = 1] = iso.slice(0, 10).split('-').map(Number)
  return [year, Math.min(12, Math.max(1, month || 1)), day || 1]
}

/** "Dec 2025", "déc. 2025", "2025年12月", "ديسمبر 2025". */
export const formatMonthYear = (iso: string, language = 'en'): string => {
  const [year, month] = datePartsOf(iso)
  if (isJapanese(language)) return `${year}年${month}月`
  return `${monthsOf(language).short[month - 1]} ${year}`
}

/** "December 22, 2026", "22 décembre 2026", "2026年12月22日", "22 ديسمبر 2026". */
export const formatLongDate = (iso: string, language = 'en'): string => {
  const [year, month, day] = datePartsOf(iso)
  if (isJapanese(language)) return `${year}年${month}月${day}日`
  const name = monthsOf(language).long[month - 1]
  return language === 'fr' || language === 'ar' ? `${day} ${name} ${year}` : `${name} ${day}, ${year}`
}

/* Date range formatting from ISO startDate / endDate. */
export const formatDateRange = (
  start: string,
  end: string | undefined,
  presentLabel: string,
  language = 'en',
): string => {
  const formattedStart = formatMonthYear(start, language)
  const formattedEnd = end ? formatMonthYear(end, language) : presentLabel

  return `${formattedStart} — ${formattedEnd}`
}

export interface DurationUnits {
  year: string
  years: string
  month: string
  months: string
}

const DEFAULT_DURATION_UNITS: DurationUnits = {
  year: 'yr',
  years: 'yrs',
  month: 'mo',
  months: 'mos',
}

/* Human duration between two ISO dates (open-ended = until reference date).
 * Unit labels are localizable so fr/ja cards don't show English "yrs/mos". */
/* Arabic counts take a different noun form for 1, 2, 3–10 and 11+, and the
 * forms for 1 and 2 carry no digit. "{n}" is the number. */
const ARABIC_DURATION = {
  years: { one: 'سنة', two: 'سنتان', few: '{n} سنوات', other: '{n} سنة' },
  months: { one: 'شهر', two: 'شهران', few: '{n} أشهر', other: '{n} شهرا' },
} as const

const arabicCount = (count: number, forms: { one: string; two: string; few: string; other: string }) => {
  const form = count === 1 ? forms.one : count === 2 ? forms.two : count <= 10 ? forms.few : forms.other

  return form.replace('{n}', String(count))
}

export const formatDuration = (
  start: string,
  end: string | undefined,
  units: DurationUnits = DEFAULT_DURATION_UNITS,
  referenceDate = new Date(),
  language = 'en',
): string => {
  const startDate = new Date(`${start}T00:00:00`)
  const endDate = end ? new Date(`${end}T00:00:00`) : referenceDate

  let months =
    (endDate.getFullYear() - startDate.getFullYear()) * 12 +
    (endDate.getMonth() - startDate.getMonth())
  // LinkedIn-style: round a partial month up, so "9 months and a few days" reads as 10 months.
  if (endDate.getDate() > startDate.getDate()) {
    months += 1
  }
  months = Math.max(1, months)

  const years = Math.floor(months / 12)
  const remainingMonths = months % 12
  const parts: string[] = []

  if (language === 'ar') {
    return [
      years ? arabicCount(years, ARABIC_DURATION.years) : '',
      remainingMonths ? arabicCount(remainingMonths, ARABIC_DURATION.months) : '',
    ].filter(Boolean).join(' و')
  }

  if (years) {
    parts.push(`${years} ${years > 1 ? units.years : units.year}`)
  }

  if (remainingMonths) {
    parts.push(`${remainingMonths} ${remainingMonths > 1 ? units.months : units.month}`)
  }

  return parts.join(' ')
}
