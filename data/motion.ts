/* Interface strings that only the moving parts of the page need. Résumé
 * content stays in public/cv-data-{lang}.json and the other labels in
 * data/bento.ts and data/resume-ui.ts. Every language has the same keys. */

export type MotionLanguage = 'en' | 'fr' | 'jp' | 'ar'

export interface MotionCopy {
  clock: {
    /** Short label on the clock while it shows the reader's own time. */
    you: string
    /** The same, spoken in full. */
    yours: string
    /** What a press does, for screen readers. "{city}" is Fukuoka. */
    showYours: string
    showThere: string
    /** How far Fukuoka is from the reader. "{n}" is a signed number of hours: "+8", "−3.5". */
    ahead: string
  }
}

const copy: Record<MotionLanguage, MotionCopy> = {
  en: {
    clock: {
      you: 'You',
      yours: 'Your local time',
      showYours: 'Show your local time',
      showThere: 'Show the time in {city}',
      ahead: '{city} {n} h',
    },
  },
  fr: {
    clock: {
      you: 'Vous',
      yours: 'Votre heure locale',
      showYours: 'Afficher votre heure locale',
      showThere: 'Afficher l’heure à {city}',
      ahead: '{city} {n} h',
    },
  },
  jp: {
    clock: {
      you: 'あなた',
      yours: 'あなたの現地時間',
      showYours: 'あなたの現地時間を表示',
      showThere: '{city}の時刻を表示',
      ahead: '{city} {n}時間',
    },
  },
  ar: {
    clock: {
      you: 'أنت',
      yours: 'توقيتك المحلي',
      showYours: 'عرض توقيتك المحلي',
      showThere: 'عرض الوقت في {city}',
      ahead: '{city} {n} س',
    },
  },
}

export const getMotionCopy = (language: string): MotionCopy => copy[(language in copy ? language : 'en') as MotionLanguage]
