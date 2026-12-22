/* Interface copy for the hero set piece: the route on the globe replays the
 * career (Tunis, Luxembourg, Fukuoka) and one button plays it again.
 *
 * City names, years and employers are not here: they come from the résumé
 * data through `usePlaces()` and `uiCopy.hero.cities`. */

export type HeroFxLanguage = 'en' | 'fr' | 'jp' | 'ar'

export interface HeroFxCopy {
  /** The button on the globe. */
  replay: string
  /** Its accessible name; it must contain `replay` word for word. */
  replayLabel: string
  /** The same button with reduced motion, while it steps from city to city. */
  nextStop: string
}

export const heroFxCopy: Record<HeroFxLanguage, HeroFxCopy> = {
  en: {
    replay: 'Replay',
    replayLabel: 'Replay the route',
    nextStop: 'Next stop',
  },
  fr: {
    replay: 'Rejouer',
    replayLabel: 'Rejouer le trajet',
    nextStop: 'Étape suivante',
  },
  jp: {
    replay: 'もう一度見る',
    replayLabel: 'ルートをもう一度見る',
    nextStop: '次の都市へ',
  },
  ar: {
    replay: 'إعادة العرض',
    replayLabel: 'إعادة العرض لمسار الرحلة',
    nextStop: 'المحطة التالية',
  },
}

export const getHeroFxCopy = (language: string): HeroFxCopy =>
  heroFxCopy[language as HeroFxLanguage] ?? heroFxCopy.en
