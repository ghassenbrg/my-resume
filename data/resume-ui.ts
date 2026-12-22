/* Interface copy for the résumé site: section order, navigation and every
 * label that is not résumé content. Résumé content lives in
 * public/cv-data-{lang}.json. */

export const SECTION_IDS = [
  'hero',
  'about',
  'experience',
  'projects',
  'skills',
  'education',
  'contact',
] as const

export type ResumeSectionId = (typeof SECTION_IDS)[number]

/* Sections that appear in the navigation (everything except the hero). */
export const NAV_SECTION_IDS = [
  'about',
  'experience',
  'projects',
  'skills',
  'education',
  'contact',
] as const

export type NavSectionId = (typeof NAV_SECTION_IDS)[number]

export interface ResumeUiCopy {
  languageLabel: string
  a11y: {
    skipToContent: string
    openMenu: string
    closeMenu: string
    toggleTheme: string
    primaryNav: string
  }
  nav: Record<NavSectionId, string>
  actions: {
    downloadCV: string
    /** Short form for tight spaces (navigation bar). */
    downloadShort: string
    github: string
    linkedin: string
    email: string
    backToTop: string
    viewProject: string
    sourceCode: string
    viewCredential: string
    available: string
    copyEmail: string
    copied: string
  }
  hero: {
    /** Lead-in before the current employer, e.g. "Currently at". */
    currentlyAt: string
    /** Label above the row of employer logos. */
    workedWith: string
    /** Label above the product shortcuts. */
    products: string
    /** Link to a role, and the spoken label before a clock time. */
    viewRole: string
    localTime: string
    /** City names: the hero's route, the clock and the career timeline. */
    cities: { tunis: string; luxembourg: string; fukuoka: string }
  }
  sections: {
    aboutTitle: string
    focusTitle: string
    placesTitle: string
    experienceTitle: string
    experienceLead: string
    companyProjects: string
    technologies: string
    projectsTitle: string
    projectsLead: string
    moreProjectsTitle: string
    skillsTitle: string
    skillsLead: string
    educationTitle: string
    educationHeading: string
    certificationsTitle: string
    languagesTitle: string
    contactTitlePre: string
    contactTitleAccent: string
    contactTitlePost: string
    contactLead: string
  }
  gallery: {
    /** "{n}" is replaced with the number of screenshots. */
    open: string
    /** "{title}" is replaced with the project name. */
    label: string
    close: string
    previous: string
    next: string
    /** "{i}" and "{n}" are replaced with the position and the total. */
    position: string
  }
  meta: {
    present: string
    highlighted: string
    /** Skills: what the buttons do, and the words before the list of places a skill was used. */
    skillsHint: string
    usedIn: string
    role: string
    platforms: string
    durationUnits: {
      year: string
      years: string
      month: string
      months: string
    }
  }
  footer: {
    rights: string
    /** Accessible name and visible lead for the plain language links. */
    languages: string
    updated: string
    /** Lead for the plain-text and JSON versions of the résumé. */
    machineReadable: string
    plainText: string
    jsonResume: string
  }
}

const resumeUiByLanguage: Record<string, ResumeUiCopy> = {
  en: {
    languageLabel: 'Language',
    a11y: {
      skipToContent: 'Skip to main content',
      openMenu: 'Open menu',
      closeMenu: 'Close menu',
      toggleTheme: 'Toggle theme',
      primaryNav: 'Primary',
    },
    nav: {
      about: 'Profile',
      experience: 'Experience',
      projects: 'Work',
      skills: 'Skills',
      education: 'Education',
      contact: 'Contact',
    },
    actions: {
      downloadCV: 'Download CV',
      downloadShort: 'CV',
      github: 'GitHub',
      linkedin: 'LinkedIn',
      email: 'Email',
      backToTop: 'Back to top',
      viewProject: 'View project',
      sourceCode: 'Source code',
      viewCredential: 'View credential',
      available: 'Open to opportunities',
      copyEmail: 'Copy',
      copied: 'Copied',
    },
    hero: {
      currentlyAt: 'Currently at',
      workedWith: 'Experience with',
      products: 'Products I built',
      viewRole: 'See the role',
      localTime: 'Local time:',
      cities: { tunis: 'Tunis', luxembourg: 'Luxembourg', fukuoka: 'Fukuoka' },
    },
    sections: {
      aboutTitle: 'Profile',
      focusTitle: 'What I do',
      placesTitle: 'Where I have worked',
      experienceTitle: 'Experience',
      experienceLead: 'Banking, insurance, and card payments, across Tunisia, Luxembourg, and Japan.',
      companyProjects: 'Selected projects',
      technologies: 'Technologies',
      projectsTitle: 'Selected work',
      projectsLead: 'Products I design, build, and ship on my own time, from the backend to the release.',
      moreProjectsTitle: 'More projects',
      skillsTitle: 'Skills',
      skillsLead: 'Grouped by area. Core strengths are marked.',
      educationTitle: 'Education & credentials',
      educationHeading: 'Education',
      certificationsTitle: 'Certification',
      languagesTitle: 'Languages',
      contactTitlePre: "Let's build something ",
      contactTitleAccent: 'reliable',
      contactTitlePost: '.',
      contactLead: 'For a role, a project, or a conversation about systems, email is the fastest way to reach me.',
    },
    gallery: {
      open: 'View {n} screenshots',
      label: 'Screenshots of {title}',
      close: 'Close',
      previous: 'Previous screenshot',
      next: 'Next screenshot',
      position: '{i} of {n}',
    },
    meta: {
      present: 'Present',
      highlighted: 'Core strengths',
      skillsHint: 'Select a skill to see where I used it.',
      usedIn: 'used in',
      role: 'Role',
      platforms: 'Platforms',
      durationUnits: { year: 'yr', years: 'yrs', month: 'mo', months: 'mos' },
    },
    footer: {
      rights: 'All rights reserved.',
      languages: 'Read this resume in',
      updated: 'Last updated',
      machineReadable: 'For AI assistants and parsers',
      plainText: 'Plain text',
      jsonResume: 'JSON Resume',
    },
  },
  fr: {
    languageLabel: 'Langue',
    a11y: {
      skipToContent: 'Aller au contenu principal',
      openMenu: 'Ouvrir le menu',
      closeMenu: 'Fermer le menu',
      toggleTheme: 'Changer de thème',
      primaryNav: 'Principale',
    },
    nav: {
      about: 'Profil',
      experience: 'Expérience',
      projects: 'Réalisations',
      skills: 'Compétences',
      education: 'Formation',
      contact: 'Contact',
    },
    actions: {
      downloadCV: 'Télécharger le CV',
      downloadShort: 'CV',
      github: 'GitHub',
      linkedin: 'LinkedIn',
      email: 'E-mail',
      backToTop: 'Haut de page',
      viewProject: 'Voir le projet',
      sourceCode: 'Code source',
      viewCredential: 'Voir la certification',
      available: 'Je suis ouvert aux opportunités',
      copyEmail: 'Copier',
      copied: 'Copié',
    },
    hero: {
      currentlyAt: 'Actuellement chez',
      workedWith: 'Expérience chez',
      products: 'Mes produits',
      viewRole: 'Voir le poste',
      localTime: 'Heure locale :',
      cities: { tunis: 'Tunis', luxembourg: 'Luxembourg', fukuoka: 'Fukuoka' },
    },
    sections: {
      aboutTitle: 'Profil',
      focusTitle: 'Ce que je fais',
      placesTitle: 'Où j’ai travaillé',
      experienceTitle: 'Expérience',
      experienceLead: 'Banque, assurance et paiements par carte, en Tunisie, au Luxembourg et au Japon.',
      companyProjects: 'Projets sélectionnés',
      technologies: 'Technologies',
      projectsTitle: 'Réalisations',
      projectsLead: 'Des produits que je conçois, développe et publie sur mon temps libre, du backend à la mise en production.',
      moreProjectsTitle: 'Autres projets',
      skillsTitle: 'Compétences',
      skillsLead: 'Classées par domaine. Les atouts principaux sont signalés.',
      educationTitle: 'Formation & certifications',
      educationHeading: 'Formation',
      certificationsTitle: 'Certification',
      languagesTitle: 'Langues',
      contactTitlePre: 'Construisons quelque chose de ',
      contactTitleAccent: 'fiable',
      contactTitlePost: '.',
      contactLead: 'Pour un poste, un projet ou un échange sur l’architecture, l’e-mail est le moyen le plus rapide de me joindre.',
    },
    gallery: {
      open: 'Voir les {n} captures d’écran',
      label: 'Captures d’écran de {title}',
      close: 'Fermer',
      previous: 'Capture précédente',
      next: 'Capture suivante',
      position: '{i} sur {n}',
    },
    meta: {
      present: 'À ce jour',
      highlighted: 'Atouts principaux',
      skillsHint: 'Sélectionnez une compétence pour voir où je l’ai utilisée.',
      usedIn: 'utilisé dans',
      role: 'Rôle',
      platforms: 'Plateformes',
      durationUnits: { year: 'an', years: 'ans', month: 'mois', months: 'mois' },
    },
    footer: {
      rights: 'Tous droits réservés.',
      languages: 'Lire ce CV en',
      updated: 'Dernière mise à jour',
      machineReadable: 'Pour les assistants IA et les outils d’analyse',
      plainText: 'Texte brut',
      jsonResume: 'JSON Resume',
    },
  },
  jp: {
    languageLabel: '言語',
    a11y: {
      skipToContent: '本文へスキップ',
      openMenu: 'メニューを開く',
      closeMenu: 'メニューを閉じる',
      toggleTheme: 'テーマを切り替え',
      primaryNav: 'メイン',
    },
    nav: {
      about: 'プロフィール',
      experience: '職務経歴',
      projects: '制作物',
      skills: 'スキル',
      education: '学歴',
      contact: '連絡先',
    },
    actions: {
      downloadCV: '職務経歴書をダウンロード',
      downloadShort: '職務経歴書',
      github: 'GitHub',
      linkedin: 'LinkedIn',
      email: 'メール',
      backToTop: 'トップへ戻る',
      viewProject: 'プロジェクトを見る',
      sourceCode: 'ソースコード',
      viewCredential: '認定を確認',
      available: '新しい機会を歓迎',
      copyEmail: 'コピー',
      copied: 'コピーしました',
    },
    hero: {
      currentlyAt: '現在の勤務先',
      workedWith: 'これまでの勤務先',
      products: '個人開発プロダクト',
      viewRole: '職歴を見る',
      localTime: '現地時間：',
      cities: { tunis: 'チュニス', luxembourg: 'ルクセンブルク', fukuoka: '福岡' },
    },
    sections: {
      aboutTitle: 'プロフィール',
      focusTitle: '担当領域',
      placesTitle: 'これまでの勤務地',
      experienceTitle: '職務経歴',
      experienceLead: 'チュニジア、ルクセンブルク、日本で、銀行・保険・カード決済分野の開発に携わってきました。',
      companyProjects: '主なプロジェクト',
      technologies: '使用技術',
      projectsTitle: '制作物',
      projectsLead: '業務外の時間に、バックエンドからリリースまで一貫して設計・開発している製品です。',
      moreProjectsTitle: 'その他のプロジェクト',
      skillsTitle: 'スキル',
      skillsLead: '分野ごとにまとめています。主要な強みには印を付けています。',
      educationTitle: '学歴・資格',
      educationHeading: '学歴',
      certificationsTitle: '資格',
      languagesTitle: '言語',
      contactTitlePre: '',
      contactTitleAccent: '信頼できるもの',
      contactTitlePost: 'を一緒に作りましょう。',
      contactLead: '採用やプロジェクトのご相談、技術についてのお話は、メールでご連絡いただくのが確実です。',
    },
    gallery: {
      open: 'スクリーンショットを見る（{n}枚）',
      label: '{title}のスクリーンショット',
      close: '閉じる',
      previous: '前のスクリーンショット',
      next: '次のスクリーンショット',
      position: '{i} / {n}',
    },
    meta: {
      present: '現在',
      highlighted: '主要な強み',
      skillsHint: 'スキルを選ぶと、使用した職歴・プロダクトを表示します。',
      usedIn: 'の使用先：',
      role: '役割',
      platforms: '対応環境',
      durationUnits: { year: '年', years: '年', month: 'ヶ月', months: 'ヶ月' },
    },
    footer: {
      rights: '無断転載を禁じます。',
      languages: '表示言語',
      updated: '最終更新',
      machineReadable: 'AIアシスタント・解析ツール向け',
      plainText: 'テキスト版',
      jsonResume: 'JSON Resume',
    },
  },
  ar: {
    languageLabel: 'اللغة',
    a11y: {
      skipToContent: 'انتقل إلى المحتوى الرئيسي',
      openMenu: 'فتح القائمة',
      closeMenu: 'إغلاق القائمة',
      toggleTheme: 'تبديل المظهر',
      primaryNav: 'الرئيسية',
    },
    nav: {
      about: 'نبذة',
      experience: 'الخبرة',
      projects: 'الأعمال',
      skills: 'المهارات',
      education: 'التعليم',
      contact: 'التواصل',
    },
    actions: {
      downloadCV: 'تحميل السيرة الذاتية',
      downloadShort: 'السيرة',
      github: 'GitHub',
      linkedin: 'LinkedIn',
      email: 'البريد',
      backToTop: 'العودة إلى الأعلى',
      viewProject: 'عرض المشروع',
      sourceCode: 'الشيفرة المصدرية',
      viewCredential: 'عرض الشهادة',
      available: 'منفتح على فرص جديدة',
      copyEmail: 'نسخ',
      copied: 'تم النسخ',
    },
    hero: {
      currentlyAt: 'أعمل حاليا في',
      workedWith: 'خبرة لدى',
      products: 'منتجات من تطويري',
      viewRole: 'عرض الوظيفة',
      localTime: 'التوقيت المحلي:',
      cities: { tunis: 'تونس', luxembourg: 'لوكسمبورغ', fukuoka: 'فوكوكا' },
    },
    sections: {
      aboutTitle: 'نبذة',
      focusTitle: 'مجالات عملي',
      placesTitle: 'أين عملت',
      experienceTitle: 'الخبرة المهنية',
      experienceLead: 'القطاع المصرفي والتأمين والدفع بالبطاقات، بين تونس ولوكسمبورغ واليابان.',
      companyProjects: 'مشاريع مختارة',
      technologies: 'التقنيات',
      projectsTitle: 'أعمال مختارة',
      projectsLead: 'منتجات أصممها وأطورها وأنشرها في وقتي الخاص، من الواجهة الخلفية إلى الإصدار.',
      moreProjectsTitle: 'مشاريع أخرى',
      skillsTitle: 'المهارات',
      skillsLead: 'مصنفة حسب المجال، مع تمييز نقاط القوة الأساسية.',
      educationTitle: 'التعليم والشهادات',
      educationHeading: 'التعليم',
      certificationsTitle: 'الشهادات',
      languagesTitle: 'اللغات',
      contactTitlePre: 'لنبن معا شيئا ',
      contactTitleAccent: 'موثوقا',
      contactTitlePost: '.',
      contactLead: 'لوظيفة أو مشروع أو حديث عن الأنظمة، البريد الإلكتروني أسرع وسيلة للتواصل معي.',
    },
    gallery: {
      open: 'عرض لقطات الشاشة ({n})',
      label: 'لقطات شاشة من {title}',
      close: 'إغلاق',
      previous: 'اللقطة السابقة',
      next: 'اللقطة التالية',
      position: '{i} من {n}',
    },
    meta: {
      present: 'حتى الآن',
      highlighted: 'نقاط القوة الأساسية',
      skillsHint: 'اختر مهارة لترى أين استخدمتها.',
      usedIn: 'استخدمت في',
      role: 'الدور',
      platforms: 'المنصات',
      durationUnits: { year: 'سنة', years: 'سنوات', month: 'شهر', months: 'أشهر' },
    },
    footer: {
      rights: 'جميع الحقوق محفوظة.',
      languages: 'اقرأ هذه السيرة الذاتية بلغة أخرى',
      updated: 'آخر تحديث',
      machineReadable: 'للمساعدين الأذكياء وأدوات التحليل',
      plainText: 'نص عادي',
      jsonResume: 'JSON Resume',
    },
  },
}

export const languageNativeLabels: Record<string, string> = {
  en: 'English',
  fr: 'Français',
  jp: '日本語',
  ar: 'العربية',
}

export const languageVisuals: Record<string, { flag: string; shortLabel: string }> = {
  en: { flag: '🇬🇧', shortLabel: 'EN' },
  fr: { flag: '🇫🇷', shortLabel: 'FR' },
  jp: { flag: '🇯🇵', shortLabel: 'JA' },
  ar: { flag: '🇹🇳', shortLabel: 'AR' },
}

export const normalizeUiLanguageCode = (languageCode?: string | null) => {
  const normalized = languageCode?.toLowerCase() ?? 'en'

  if (normalized === 'ja') {
    return 'jp'
  }

  return normalized
}

export const getResumeUiCopy = (languageCode?: string | null) => {
  const normalized = normalizeUiLanguageCode(languageCode)

  return resumeUiByLanguage[normalized] ?? resumeUiByLanguage.en
}

/* BCP 47 tag of a résumé language: Japanese uses the standard "ja" tag even
 * though its data file is cv-data-jp.json. */
export const languageTag = (code: string) => (code === 'jp' ? 'ja' : code)

/* Site path for a résumé language: English is the root. */
export const languagePath = (code: string) => (code === 'en' ? '/' : `/${languageTag(code)}`)

/* Languages written right to left. The page sets `dir` on <html> from this. */
const RTL_LANGUAGES = new Set(['ar'])
export const languageDirection = (code: string): 'ltr' | 'rtl' => (RTL_LANGUAGES.has(code) ? 'rtl' : 'ltr')

/* Locale for dates, times and numbers. Arabic keeps Western digits and the
 * Gregorian month names used across the Arab world (يناير، فبراير…). */
const LANGUAGE_LOCALES: Record<string, string> = { en: 'en-US', fr: 'fr-FR', jp: 'ja-JP', ar: 'ar-u-nu-latn' }
export const languageLocale = (code: string) => LANGUAGE_LOCALES[code] ?? 'en-US'
