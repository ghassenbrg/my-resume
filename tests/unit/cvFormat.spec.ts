import { describe, expect, it } from 'vitest'
import {
  formatDateRange,
  formatDuration,
  formatLongDate,
  formatMonthYear,
  hueOf,
  initials,
  tileGradient,
} from '~/utils/cvFormat'

describe('cvFormat helpers', () => {
  it('derives monogram initials, ignoring parenthetical qualifiers', () => {
    expect(initials('Sogeti (on mission at BGL BNP Paribas)')).toBe('SO')
    expect(initials('CBTW')).toBe('CB')
    expect(initials('VERMEG for Banking and Insurance')).toBe('VF')
    expect(initials('Rakuten Card')).toBe('RC')
  })

  it('produces a deterministic hue in the 0–359 range', () => {
    const hue = hueOf('Rakuten Card')

    expect(hue).toBe(hueOf('Rakuten Card'))
    expect(hue).toBeGreaterThanOrEqual(0)
    expect(hue).toBeLessThan(360)
  })

  it('builds an oklch tile gradient from a label', () => {
    expect(tileGradient('Orbit Ways')).toContain('oklch(')
    expect(tileGradient('Orbit Ways')).toMatch(/linear-gradient/)
  })

  it('formats an open-ended date range with the present label', () => {
    expect(formatDateRange('2025-12-01', undefined, 'Present')).toBe('Dec 2025 — Present')
    expect(formatDateRange('2024-09-01', '2025-01-31', 'Present')).toBe('Sep 2024 — Jan 2025')
  })

  it('formats French and Japanese dates with their own month names', () => {
    expect(formatDateRange('2025-12-01', undefined, 'À ce jour', 'fr')).toBe('déc. 2025 — À ce jour')
    expect(formatDateRange('2025-12-01', undefined, '現在', 'jp')).toBe('2025年12月 — 現在')
    expect(formatDateRange('2025-12-01', undefined, 'حتى الآن', 'ar')).toBe('ديسمبر 2025 — حتى الآن')
  })

  // Written from fixed month names, never by the browser: Safari and Firefox
  // word and punctuate dates differently from the server that renders the page.
  it('writes dates the same way in every browser', () => {
    expect(formatLongDate('2026-12-22', 'en')).toBe('December 22, 2026')
    expect(formatLongDate('2026-12-22', 'fr')).toBe('22 décembre 2026')
    expect(formatLongDate('2026-12-22', 'jp')).toBe('2026年12月22日')
    expect(formatLongDate('2026-12-22', 'ar')).toBe('22 ديسمبر 2026')
    expect(formatMonthYear('2025-12-01', 'en')).toBe('Dec 2025')
    expect(formatMonthYear('2025-12-01', 'jp')).toBe('2025年12月')
  })

  it('counts Arabic durations with the right noun form and no digit for one and two', () => {
    const reference = new Date('2026-12-22T00:00:00')
    const arabic = (start: string, end?: string) => formatDuration(start, end, undefined, reference, 'ar')
    expect(arabic('2025-12-01', '2026-12-01')).toBe('سنة')
    expect(arabic('2024-10-01', '2026-12-01')).toBe('سنتان وشهران')
    expect(arabic('2019-10-01', '2024-08-31')).toBe('4 سنوات و11 شهرا')
    expect(arabic('2025-02-01', '2025-11-30')).toBe('10 أشهر')
  })

  it('computes a human-readable duration', () => {
    expect(formatDuration('2024-01-01', '2025-03-01')).toBe('1 yr 2 mos')
    expect(formatDuration('2024-01-01', '2024-02-01')).toBe('1 mo')
    expect(formatDuration('2022-01-01', '2024-01-01')).toBe('2 yrs')
  })

  it('rounds a partial month up, LinkedIn-style', () => {
    // Feb 1 → Nov 30 is 9 months and 29 days, which should read as 10 mos.
    expect(formatDuration('2025-02-01', '2025-11-30')).toBe('10 mos')
    // Sep 1 → Jan 31 is 4 months and 30 days, which should read as 5 mos.
    expect(formatDuration('2024-09-01', '2025-01-31')).toBe('5 mos')
    // Oct 1 2019 → Aug 31 2024 rounds 4 yrs 10 mos 30 days up to 4 yrs 11 mos.
    expect(formatDuration('2019-10-01', '2024-08-31')).toBe('4 yrs 11 mos')
  })
})
