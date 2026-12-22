/* Interface strings that belong to the Night Atlas design: the short forms of
 * the four key facts under the route, and the few labels the design adds.
 * Everything else comes from data/resume-ui.ts; résumé content stays in
 * public/cv-data-{lang}.json. tests/unit/atlasCopy.spec.ts checks that every
 * language has the same keys and that the facts line up with the data. */

export interface AtlasFact {
  /** The word after the figure, e.g. "years". */
  unit: string
  /** The rest of the sentence, short enough for one fact column. */
  text: string
}

export interface AtlasCopy {
  hero: {
    /** Between the title and the employer; "{company}" is replaced. */
    at: string
    /** One entry per `about.highlights` item of the résumé data, in the same order. */
    facts: AtlasFact[]
  }
  experience: {
    /** Spoken name of the time strip. */
    scale: string
    /** The right-hand end of the time strip. */
    today: string
  }
  work: {
    zoomIn: string
    zoomOut: string
  }
}

const atlasCopy: Record<string, AtlasCopy> = {
  en: {
    hero: {
      at: 'at {company}',
      facts: [
        { unit: 'years', text: 'of Java engineering in banking, insurance, and card payments' },
        { unit: 'countries', text: 'Tunisia, Luxembourg, Japan' },
        { unit: 'products', text: 'built end to end: App Store, npm, Chrome Web Store' },
        { unit: 'Java SE 11', text: 'Oracle Certified Professional, Java SE 11 Developer' },
      ],
    },
    experience: {
      scale: 'Career timeline, drawn to scale',
      today: 'Today',
    },
    work: {
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
    },
  },
  fr: {
    hero: {
      at: 'chez {company}',
      facts: [
        { unit: 'ans', text: 'd’ingénierie Java dans la banque, l’assurance et les paiements par carte' },
        { unit: 'pays', text: 'Tunisie, Luxembourg, Japon' },
        { unit: 'produits', text: 'développés de bout en bout : App Store, npm, Chrome Web Store' },
        { unit: 'Java SE 11', text: 'Oracle Certified Professional, Java SE 11 Developer' },
      ],
    },
    experience: {
      scale: 'Parcours professionnel, à l’échelle du temps',
      today: 'Aujourd’hui',
    },
    work: {
      zoomIn: 'Agrandir',
      zoomOut: 'Réduire',
    },
  },
  jp: {
    hero: {
      at: '{company}所属',
      facts: [
        { unit: '年', text: '銀行・保険・カード決済分野でのJava開発' },
        { unit: 'か国', text: 'チュニジア・ルクセンブルク・日本' },
        { unit: '製品', text: '設計から公開まで個人で開発（App Store・npm・Chrome Web Store）' },
        { unit: 'Java SE 11', text: 'Oracle Certified Professional, Java SE 11 Developer' },
      ],
    },
    experience: {
      scale: '職歴の年表（期間に比例）',
      today: '現在',
    },
    work: {
      zoomIn: '拡大する',
      zoomOut: '元の大きさに戻す',
    },
  },
  ar: {
    hero: {
      at: 'لدى {company}',
      facts: [
        { unit: 'سنوات', text: 'من هندسة البرمجيات بلغة Java في الخدمات المصرفية والتأمين والمدفوعات بالبطاقات' },
        { unit: 'بلدان', text: 'تونس، لوكسمبورغ، اليابان' },
        { unit: 'منتجات', text: 'بنيتها من البداية إلى النهاية: App Store و npm و Chrome Web Store' },
        { unit: 'Java SE 11', text: 'Oracle Certified Professional, Java SE 11 Developer' },
      ],
    },
    experience: {
      scale: 'المسار المهني على خط زمني بمقياس حقيقي',
      today: 'اليوم',
    },
    work: {
      zoomIn: 'تكبير',
      zoomOut: 'تصغير',
    },
  },
}

export const getAtlasCopy = (languageCode?: string | null): AtlasCopy => {
  const code = languageCode?.toLowerCase() === 'ja' ? 'jp' : (languageCode?.toLowerCase() ?? 'en')
  return atlasCopy[code] ?? atlasCopy.en
}

/* How each product is staged in Selected work. A product not listed here is
 * shown as a card. This is layout, not content, so it is keyed by slug and is
 * the same in every language. */
export type StageKind = 'orbit' | 'lineup' | 'desk' | 'card'
export const PRODUCT_STAGES: Record<string, StageKind> = {
  pockito: 'orbit',
  playtime: 'lineup',
  sidefolk: 'desk',
}
export const stageOf = (slug?: string): StageKind => PRODUCT_STAGES[slug ?? ''] ?? 'card'
