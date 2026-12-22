import { describe, expect, it } from 'vitest'
import {
  NAV_SECTION_IDS,
  SECTION_IDS,
  getResumeUiCopy,
  languageDirection,
  languageLocale,
  languageNativeLabels,
  languagePath,
  languageTag,
  languageVisuals,
  normalizeUiLanguageCode,
  type ResumeUiCopy,
} from '~/data/resume-ui'

const collectKeyPaths = (value: unknown, prefix = ''): string[] => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return [prefix]
  }

  return Object.entries(value as Record<string, unknown>)
    .flatMap(([key, child]) => collectKeyPaths(child, prefix ? `${prefix}.${key}` : key))
    .sort()
}

describe('resume UI registry', () => {
  it('keeps the public sections in the design contract order', () => {
    expect([...SECTION_IDS]).toEqual([
      'hero',
      'about',
      'experience',
      'projects',
      'skills',
      'education',
      'contact',
    ])
  })

  it('navigates every section except the hero', () => {
    expect([...NAV_SECTION_IDS]).toEqual([
      'about',
      'experience',
      'projects',
      'skills',
      'education',
      'contact',
    ])
    expect(new Set(SECTION_IDS).size).toBe(SECTION_IDS.length)
  })

  it('exposes identical copy shapes across every supported language', () => {
    const reference = collectKeyPaths(getResumeUiCopy('en') as unknown as ResumeUiCopy)

    for (const language of ['fr', 'jp', 'ar']) {
      expect(collectKeyPaths(getResumeUiCopy(language))).toEqual(reference)
    }
  })

  it('provides the design-specified action and section labels in English', () => {
    const copy = getResumeUiCopy('en')

    expect(copy.actions.downloadCV).toBe('Download CV')
    expect(copy.actions.available).toBe('Open to opportunities')
    expect(copy.actions.downloadShort).toBe('CV')
    expect(copy.sections.projectsTitle).toBe('Selected work')
    expect(copy.gallery.open).toContain('{n}')
    expect(copy.meta.highlighted).toBe('Core strengths')
    expect(copy.sections.contactTitleAccent).toBe('reliable')
  })

  it('maps language visuals and the Japanese alias', () => {
    expect(languageVisuals.jp.shortLabel).toBe('JA')
    expect(languageNativeLabels.jp).toBe('日本語')
    expect(normalizeUiLanguageCode('ja')).toBe('jp')
    expect(getResumeUiCopy('ja')).toBe(getResumeUiCopy('jp'))
    expect(languageNativeLabels.ar).toBe('العربية')
    expect(languageTag('jp')).toBe('ja')
    expect(languagePath('ar')).toBe('/ar')
  })

  it('lays Arabic out right to left and every other language left to right', () => {
    expect(languageDirection('ar')).toBe('rtl')
    for (const code of ['en', 'fr', 'jp']) {
      expect(languageDirection(code)).toBe('ltr')
    }
    // Western digits: dates must read the same as in the other editions.
    expect(languageLocale('ar')).toBe('ar-u-nu-latn')
    expect(new Date('2025-12-01T00:00:00Z').toLocaleDateString(languageLocale('ar'), { month: 'long', year: 'numeric', timeZone: 'UTC' })).toBe('ديسمبر 2025')
  })
})
