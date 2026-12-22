/* Interface copy for the "voice" set pieces: the copy button that answers like
 * an API, the two product notes (Downshelf, Sidefolk), the "Stack for" filter
 * on the skills and the SubMate subtitles.
 *
 * Text in {braces} is filled in at run time. Status codes, times, counts and
 * the rule line stay in Latin and are wrapped in <bdi dir="ltr"> where shown. */

export type VoiceLanguage = 'en' | 'fr' | 'jp' | 'ar'

export interface VoiceCopy {
  copy: {
    /** After "200 OK · ". "{ms}" is the measured time, e.g. "8 ms". */
    ok: string
    /** After "503 · ". */
    fail: string
    /** Second line after a failed copy. */
    failNote: string
    /** "{time}" is the clock in Fukuoka, "{city}" its name in this language. */
    when: string
    /** What that hour means for a reply: 00–06, 07–22 and 23. */
    asleep: string
    awake: string
    late: string
  }
  toast: {
    close: string
    /** "{m}" minutes and "{s}" seconds. */
    elapsed: string
    downshelf: {
      /** Folder name in the rule line, with its trailing slash. */
      folder: string
      line: string
      link: string
    }
    sidefolk: {
      tag: string
      /** "{elapsed}" is the time on the page. */
      body: string
      dismiss: string
    }
  }
  stack: {
    label: string
    all: string
    /** "{n}" matching skills of "{total}". */
    count: string
    /** Read after the count by screen readers. */
    unit: string
  }
  subs: {
    toggle: string
    by: string
    change: string
    close: string
  }
}

const voiceByLanguage: Record<VoiceLanguage, VoiceCopy> = {
  en: {
    copy: {
      ok: 'copied in {ms}',
      fail: 'clipboard unavailable',
      failNote: 'The address is right there.',
      when: '{time} in {city}',
      asleep: 'asleep, with luck. I’ll reply in the morning.',
      awake: 'a reasonable hour. I’ll probably see it soon.',
      late: 'late, but the lamp is on.',
    },
    toast: {
      close: 'Close',
      elapsed: '{m} min {s} s',
      downshelf: {
        folder: 'Résumés/',
        line: 'That’s how Downshelf files mine. Yours is in Downloads, unfiled.',
        link: 'See Downshelf',
      },
      sidefolk: {
        tag: 'Reminder',
        body: 'You’ve been here {elapsed}. The CV is one click away.',
        dismiss: 'Dismiss',
      },
    },
    stack: {
      label: 'Stack for',
      all: 'All',
      count: '{n} of {total}',
      unit: 'skills',
    },
    subs: {
      toggle: 'Subtitle this page',
      by: 'Subtitles by SubMate',
      change: 'Change subtitle language',
      close: 'Turn subtitles off',
    },
  },
  fr: {
    copy: {
      ok: 'copié en {ms}',
      fail: 'presse-papiers indisponible',
      failNote: 'L’adresse est juste là.',
      when: '{time} à {city}',
      asleep: 'je dors, avec un peu de chance. Réponse au matin.',
      awake: 'une heure raisonnable. Je le verrai sans doute vite.',
      late: 'il est tard, mais la lampe est allumée.',
    },
    toast: {
      close: 'Fermer',
      elapsed: '{m} min {s} s',
      downshelf: {
        folder: 'CV/',
        line: 'C’est ainsi que Downshelf range les miens. Le vôtre est dans Téléchargements, en vrac.',
        link: 'Voir Downshelf',
      },
      sidefolk: {
        tag: 'Rappel',
        body: 'Vous êtes ici depuis {elapsed}. Le CV est à un clic.',
        dismiss: 'Ignorer',
      },
    },
    stack: {
      label: 'Stack pour',
      all: 'Tout',
      count: '{n} sur {total}',
      unit: 'compétences',
    },
    subs: {
      toggle: 'Sous-titrer cette page',
      by: 'Sous-titres par SubMate',
      change: 'Changer la langue des sous-titres',
      close: 'Désactiver les sous-titres',
    },
  },
  jp: {
    copy: {
      ok: '{ms} でコピー',
      fail: 'コピーできません',
      failNote: 'アドレスはすぐそこにあります。',
      when: '{city}は {time}',
      asleep: 'たぶん寝ています。返信は朝になります。',
      awake: '常識的な時間です。そのうち気づくはずです。',
      late: '遅い時間ですが、机の明かりはついています。',
    },
    toast: {
      close: '閉じる',
      elapsed: '{m}分{s}秒',
      downshelf: {
        folder: '履歴書/',
        line: '私の分は Downshelf がこう整理します。あなたの分は「ダウンロード」に、未整理のまま入っています。',
        link: 'Downshelf を見る',
      },
      sidefolk: {
        tag: 'リマインダー',
        body: 'このページを開いて {elapsed} です。履歴書はワンクリックで手に入ります。',
        dismiss: '閉じる',
      },
    },
    stack: {
      label: '使用スタック',
      all: 'すべて',
      count: '{total} 件中 {n} 件',
      unit: 'のスキル',
    },
    subs: {
      toggle: 'このページに字幕を付ける',
      by: '字幕：SubMate',
      change: '字幕の言語を切り替える',
      close: '字幕をオフにする',
    },
  },
  ar: {
    copy: {
      ok: 'نُسخ في {ms}',
      fail: 'الحافظة غير متاحة',
      failNote: 'العنوان أمامك مباشرة.',
      when: 'الساعة {time} في {city}',
      asleep: 'نائم إن حالفني الحظ. سأردّ في الصباح.',
      awake: 'وقت معقول. سأراها قريبًا على الأرجح.',
      late: 'الوقت متأخر، لكن المصباح مضاء.',
    },
    toast: {
      close: 'إغلاق',
      elapsed: '{m} د {s} ث',
      downshelf: {
        folder: 'السيرة-الذاتية/',
        line: 'هكذا يرتّب Downshelf ملفاتي. أما ملفك ففي مجلد التنزيلات، بلا ترتيب.',
        link: 'شاهد Downshelf',
      },
      sidefolk: {
        tag: 'تذكير',
        body: 'أنت هنا منذ {elapsed}. السيرة الذاتية على بُعد نقرة واحدة.',
        dismiss: 'تجاهل',
      },
    },
    stack: {
      label: 'التقنيات المستخدمة في',
      all: 'الكل',
      count: '{n} من {total}',
      unit: 'مهارة',
    },
    subs: {
      toggle: 'أضف ترجمة لهذه الصفحة',
      by: 'الترجمة من SubMate',
      change: 'تغيير لغة الترجمة',
      close: 'إيقاف الترجمة',
    },
  },
}

export const getVoiceCopy = (activeLanguage?: string | null): VoiceCopy =>
  voiceByLanguage[(activeLanguage ?? 'en') as VoiceLanguage] ?? voiceByLanguage.en

/** Code-like text that is the same in every language. */
export const VOICE_CODE = {
  ok: '200 OK',
  fail: '503',
  rule: 'Rule matched: *.pdf →',
} as const

/** A piece of a sentence. `code` pieces use the mono face and their own
 * direction: left to right, or `auto` when the piece itself is translated. */
export interface VoicePart {
  text: string
  code: boolean
  dir?: 'ltr' | 'auto'
}

/** Splits "{time} in {city}" into pieces, replacing each {name} with its value.
 * Names in `plain` are ordinary words; names in `auto` take their own direction. */
export const fillVoice = (
  template: string,
  values: Record<string, string>,
  plain: string[] = [],
  auto: string[] = [],
): VoicePart[] =>
  template
    .split(/(\{[a-z]+\})/)
    .filter(Boolean)
    .map((piece: string): VoicePart => {
      const name = /^\{([a-z]+)\}$/.exec(piece)?.[1]
      if (!name || !(name in values)) return { text: piece, code: false }
      if (plain.includes(name)) return { text: values[name], code: false }
      return { text: values[name], code: true, dir: auto.includes(name) ? 'auto' : 'ltr' }
    })

/** The same sentence as one string, for screen readers. */
export const joinVoice = (parts: VoicePart[]) => parts.map((part: VoicePart) => part.text).join('')
