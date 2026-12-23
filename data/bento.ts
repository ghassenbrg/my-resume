/* Interface strings of the Bento Studio design: the short labels on the fact
 * tiles, the clock, the timeline, the product tiles and the skills stack.
 * Résumé content stays in public/cv-data-{lang}.json; the older shared labels
 * stay in data/resume-ui.ts. Every language has the same keys
 * (tests/unit/bentoCopy.spec.ts). */

export type BentoLanguage = 'en' | 'fr' | 'jp' | 'ar'

export interface BentoCopy {
  bar: {
    /** Name of the tab that goes back to the first screen. */
    home: string
    /** Button that opens the language list on phones. "{language}" is the current one. */
    languageButton: string
    toDark: string
    toLight: string
  }
  facts: {
    /** Label beside the number of years, countries and products. */
    years: string
    countries: string
    products: string
    productsWhere: string
    seeWork: string
  }
  now: {
    /** "{date}" is the month the current role started. */
    since: string
    /** Spoken name of the clock. "{city}" is Fukuoka. */
    clock: string
    day: string
    night: string
  }
  experience: {
    timeline: string
    /** How to use the timeline, read by screen readers. */
    timelineHint: string
    /** Right end of the time axis. */
    now: string
    /** "{role}" at "{company}": name of a timeline segment. */
    segment: string
    titles: string
  }
  work: {
    /** Heading of the list of outcomes inside a product tile. */
    built: string
    /** "{caption}" is the screenshot's own caption. */
    openShot: string
    /** Viewer: enlarge a wide capture to the full height of the screen, and back. */
    zoomIn: string
    zoomOut: string
    stats: { games: string; languages: string; together: string }
  }
  skills: {
    /** Lead of the row that lights up the skills of one role or product. */
    stackFor: string
    all: string
    /** "{n}" matching skills of "{total}". */
    count: string
    layers: { clients: string; services: string; data: string; platform: string; across: string }
  }
  contact: {
    /** Under the CV file name. "{language}" is the language of that PDF. */
    cvFile: string
    emailCopied: string
    copyFailed: string
    timezone: string
  }
}

/** Japan keeps one time all year; the abbreviation is not translated. */
export const FUKUOKA_ZONE = 'Asia/Tokyo'
export const FUKUOKA_ZONE_LABEL = 'JST · UTC+9'

const copy: Record<BentoLanguage, BentoCopy> = {
  en: {
    bar: {
      home: 'Profile',
      languageButton: 'Language: {language}. Change language',
      toDark: 'Switch to the dark theme',
      toLight: 'Switch to the light theme',
    },
    facts: {
      years: 'years of Java engineering',
      countries: 'countries worked in',
      products: 'personal products built end to end',
      productsWhere: 'on the App Store, npm, and the Chrome Web Store',
      seeWork: 'See the selected work',
    },
    now: {
      since: 'since {date}',
      clock: 'Local time in {city}',
      day: 'daytime',
      night: 'night',
    },
    experience: {
      timeline: 'Career timeline',
      timelineHint: 'Each segment is one role, drawn to scale by month. Select one to go to it.',
      now: 'now',
      segment: '{role} at {company}',
      titles: 'Titles held',
    },
    work: {
      built: 'What I built',
      openShot: 'Open screenshot: {caption}',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      stats: { games: 'games and puzzles', languages: 'languages', together: 'for two on one phone' },
    },
    skills: {
      stackFor: 'Light up the stack of',
      all: 'All',
      count: '{n} of {total} skills',
      layers: {
        clients: 'Clients',
        services: 'Services',
        data: 'Data',
        platform: 'Platform',
        across: 'Across every layer',
      },
    },
    contact: {
      cvFile: 'PDF · {language}',
      emailCopied: 'Email address copied',
      copyFailed: 'Copy did not work: select the address instead',
      timezone: 'Time zone',
    },
  },
  fr: {
    bar: {
      home: 'Profil',
      languageButton: 'Langue : {language}. Changer de langue',
      toDark: 'Passer au thème sombre',
      toLight: 'Passer au thème clair',
    },
    facts: {
      years: 'ans d’ingénierie Java',
      countries: 'pays d’exercice',
      products: 'produits personnels développés de bout en bout',
      productsWhere: 'sur l’App Store, npm et le Chrome Web Store',
      seeWork: 'Voir les réalisations',
    },
    now: {
      since: 'depuis {date}',
      clock: 'Heure locale à {city}',
      day: 'jour',
      night: 'nuit',
    },
    experience: {
      timeline: 'Chronologie du parcours',
      timelineHint: 'Chaque segment est un poste, à l’échelle des mois. Sélectionnez-en un pour y accéder.',
      now: 'aujourd’hui',
      segment: '{role} chez {company}',
      titles: 'Postes occupés',
    },
    work: {
      built: 'Ce que j’ai réalisé',
      openShot: 'Ouvrir la capture : {caption}',
      zoomIn: 'Agrandir',
      zoomOut: 'Réduire',
      stats: { games: 'jeux et casse-têtes', languages: 'langues', together: 'à deux sur un téléphone' },
    },
    skills: {
      stackFor: 'Éclairer la stack de',
      all: 'Tout',
      count: '{n} compétences sur {total}',
      layers: {
        clients: 'Côté client',
        services: 'Services',
        data: 'Données',
        platform: 'Plateforme',
        across: 'Sur toutes les couches',
      },
    },
    contact: {
      cvFile: 'PDF · {language}',
      emailCopied: 'Adresse e-mail copiée',
      copyFailed: 'La copie a échoué : sélectionnez l’adresse',
      timezone: 'Fuseau horaire',
    },
  },
  jp: {
    bar: {
      home: 'プロフィール',
      languageButton: '言語：{language}。言語を変更',
      toDark: 'ダークテーマに切り替え',
      toLight: 'ライトテーマに切り替え',
    },
    facts: {
      years: 'Java開発の経験年数',
      countries: '勤務した国の数',
      products: '個人で一貫して開発した製品',
      productsWhere: 'App Store・npm・Chrome Web Storeで公開',
      seeWork: '制作物を見る',
    },
    now: {
      since: '{date}から',
      clock: '{city}の現地時間',
      day: '昼',
      night: '夜',
    },
    experience: {
      timeline: '経歴の年表',
      timelineHint: '各区間が一つの職務で、月単位の長さで描いています。選ぶとその職務へ移動します。',
      now: '現在',
      segment: '{company}・{role}',
      titles: '経験した職位',
    },
    work: {
      built: '開発内容',
      openShot: 'スクリーンショットを開く：{caption}',
      zoomIn: '拡大する',
      zoomOut: '元の大きさに戻す',
      stats: { games: 'ゲーム・パズル', languages: '対応言語', together: '同じ端末で二人プレイ' },
    },
    skills: {
      stackFor: '使用スタックを表示',
      all: 'すべて',
      count: '{total}件中{n}件のスキル',
      layers: {
        clients: 'クライアント',
        services: 'サービス',
        data: 'データ',
        platform: '基盤',
        across: '全レイヤー共通',
      },
    },
    contact: {
      cvFile: 'PDF・{language}',
      emailCopied: 'メールアドレスをコピーしました',
      copyFailed: 'コピーできませんでした。アドレスを選択してください',
      timezone: 'タイムゾーン',
    },
  },
  ar: {
    bar: {
      home: 'نبذة',
      languageButton: 'اللغة: {language}. تغيير اللغة',
      toDark: 'التبديل إلى المظهر الداكن',
      toLight: 'التبديل إلى المظهر الفاتح',
    },
    facts: {
      years: 'سنوات في هندسة Java',
      countries: 'بلدان عملت فيها',
      products: 'منتجات شخصية بنيتها من البداية إلى النهاية',
      productsWhere: 'على App Store و npm و Chrome Web Store',
      seeWork: 'عرض الأعمال المختارة',
    },
    now: {
      since: 'منذ {date}',
      clock: 'التوقيت المحلي في {city}',
      day: 'نهار',
      night: 'ليل',
    },
    experience: {
      timeline: 'الخط الزمني للمسيرة المهنية',
      timelineHint: 'كل جزء يمثل وظيفة، وطوله بحسب عدد الأشهر. اختر جزءا للانتقال إليه.',
      now: 'الآن',
      segment: '{role} لدى {company}',
      titles: 'المسميات الوظيفية',
    },
    work: {
      built: 'ما أنجزته',
      openShot: 'فتح لقطة الشاشة: {caption}',
      zoomIn: 'تكبير',
      zoomOut: 'تصغير',
      stats: { games: 'لعبة وأحجية', languages: 'لغات', together: 'للعب الثنائي على هاتف واحد' },
    },
    skills: {
      stackFor: 'أبرز تقنيات',
      all: 'الكل',
      count: '{n} من {total} مهارة',
      layers: {
        clients: 'جهة العميل',
        services: 'الخدمات',
        data: 'البيانات',
        platform: 'المنصة',
        across: 'عبر كل الطبقات',
      },
    },
    contact: {
      cvFile: 'PDF · {language}',
      emailCopied: 'تم نسخ عنوان البريد الإلكتروني',
      copyFailed: 'تعذر النسخ: حدد العنوان يدويا',
      timezone: 'المنطقة الزمنية',
    },
  },
}

export const getBentoCopy = (language: string | null | undefined): BentoCopy => {
  const code = language === 'ja' ? 'jp' : language ?? 'en'
  return copy[code as BentoLanguage] ?? copy.en
}

/** Replaces "{key}" marks in an interface string. */
export const fill = (template: string, values: Record<string, string | number>): string =>
  template.replace(/\{([a-z]+)\}/gi, (mark: string, key: string) => (key in values ? String(values[key]) : mark))

/* ---------- Product tiles ----------
 * Each featured product has a tile composed for it. The slug picks the
 * composition; a product without one gets the plain tile. */
export type ProductLayout = 'pockito' | 'playtime' | 'sidefolk' | 'slide-agent' | 'submate' | 'downshelf'
export const PRODUCT_LAYOUTS: readonly ProductLayout[] = ['pockito', 'playtime', 'sidefolk', 'slide-agent', 'submate', 'downshelf']

/* The order the tiles are laid out in: one wide, two medium, three small.
 * The data keeps its own order (the PDF and the dock follow that). */
export const PRODUCT_ORDER: readonly string[] = ['pockito', 'playtime', 'sidefolk', 'slide-agent', 'submate', 'downshelf']

/* How much room a product's tile takes: one wide, two medium, the rest small. */
export type ProductSize = 'wide' | 'medium' | 'small'
export const PRODUCT_SIZES: Record<string, ProductSize> = { pockito: 'wide', playtime: 'medium', sidefolk: 'medium' }

/* The pictures a tile shows, by file name, in the order they are drawn. The
 * viewer always holds every screenshot of the product. */
export const PRODUCT_SHOTS: Record<string, readonly string[]> = {
  pockito: ['web-today', 'phone-today', 'phone-ask'],
  playtime: ['phone-chkobba', 'phone-home', 'phone-daily-word'],
  sidefolk: ['today'],
  'slide-agent': ['slide-data-story', 'slide-dashboard'],
  submate: ['settings-light'],
  downshelf: ['rules'],
}

/* The same screen captured in the product's dark theme. While the page is
 * dark the tile shows this one in its place, and the viewer opens on it. */
export const PRODUCT_SHOTS_DARK: Record<string, Readonly<Record<string, string>>> = {
  sidefolk: { today: 'today-dark' },
  submate: { 'settings-light': 'settings-dark' },
  downshelf: { rules: 'rules-dark' },
}

/* A tile whose pictures are a hand of cards: three are fanned out, the rest
 * wait behind them, and dragging the front one (or the arrow keys) turns the
 * hand. The list is the whole ring, in the order the cards come forward; it
 * begins with the three of PRODUCT_SHOTS (left, front, right). */
export const PRODUCT_HANDS: Record<string, readonly string[]> = {
  playtime: ['phone-chkobba', 'phone-home', 'phone-daily-word', 'phone-kakuro', 'phone-games', 'phone-mahjong'],
}

/* Playtime's three counters. The figures are the ones its summary and first
 * outcome state in every language; tests/unit/bentoCopy.spec.ts fails when
 * the résumé text stops containing one of them. */
export const PLAYTIME_STATS: readonly { value: number; key: keyof BentoCopy['work']['stats'] }[] = [
  { value: 36, key: 'games' },
  { value: 10, key: 'languages' },
  { value: 19, key: 'together' },
]

/* ---------- Skills stack ----------
 * The skill groups are drawn as the layers of a system: clients on top, the
 * services they call, the data under those, the platform everything runs on,
 * and two groups that cut across all of them. Groups are matched by position
 * (their names are translated), so the test pins the English order. */
export type SkillLayer = keyof BentoCopy['skills']['layers']
export interface SkillSlot {
  /** Grid area and colour of the group's tile. */
  area: 'backend' | 'cloud' | 'perf' | 'data' | 'apps' | 'ai' | 'quality'
  layer: SkillLayer
}
export const SKILL_SLOTS: readonly SkillSlot[] = [
  { area: 'backend', layer: 'services' },
  { area: 'cloud', layer: 'platform' },
  { area: 'perf', layer: 'across' },
  { area: 'data', layer: 'data' },
  { area: 'apps', layer: 'clients' },
  { area: 'ai', layer: 'clients' },
  { area: 'quality', layer: 'across' },
]
export const SKILL_GROUPS_EN: readonly string[] = [
  'Java & Backend Engineering',
  'Cloud Delivery & CI/CD',
  'Performance & Observability',
  'Data & Messaging',
  'Web, Mobile & Desktop Apps',
  'AI & Agent Tooling',
  'Quality & Security',
]
