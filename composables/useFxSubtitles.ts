/* "Subtitles by SubMate": state for the caption plate that subtitles the
 * résumé in another of its own languages (components/fx/SubtitleStrip.vue).
 *
 * Any component can offer the switch:
 *   const { enabled, toggle } = useFxSubtitles()
 *   <button type="button" :aria-pressed="enabled" @click="toggle()">…</button>
 *
 * The choice lasts for the browser session (sessionStorage only). */

const STORAGE_KEY = 'fx-subs'
/* Japanese first for readers of the other three languages, English first for
 * readers of Japanese; then the rest in the site's own order. */
const PREFERENCE: Record<string, string[]> = {
  en: ['jp', 'fr', 'ar'],
  fr: ['jp', 'en', 'ar'],
  ar: ['jp', 'en', 'fr'],
  jp: ['en', 'fr', 'ar'],
}

export const useFxSubtitles = () => {
  const { activeLanguage, availableLanguages } = useCvData()
  const enabled = useState<boolean>('fx-subs-on', () => false)
  const chosen = useState<string>('fx-subs-language', () => '')

  /** The other languages of the site, in the order the plate cycles through. */
  const choices = computed((): string[] => {
    const published = availableLanguages.value.map((item: { code: string }) => item.code)
    const order = PREFERENCE[activeLanguage.value] ?? PREFERENCE.en
    return order.filter((code: string) => code !== activeLanguage.value && (!published.length || published.includes(code)))
  })
  /** Language of the subtitles right now. */
  const language = computed((): string =>
    choices.value.includes(chosen.value) ? chosen.value : (choices.value[0] ?? ''),
  )

  const persist = () => {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ on: enabled.value, language: chosen.value }))
    } catch {
      /* storage unavailable: the choice lasts until the page is closed */
    }
  }

  const toggle = (on?: boolean) => {
    enabled.value = typeof on === 'boolean' ? on : !enabled.value
    persist()
  }
  const cycle = () => {
    const list = choices.value
    if (list.length < 2) return
    chosen.value = list[(list.indexOf(language.value) + 1) % list.length]
    persist()
  }
  /** Reads the saved choice; called once, in the browser, by the plate. */
  const restore = () => {
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? 'null') as
        | { on?: unknown; language?: unknown }
        | null
      if (typeof saved?.language === 'string') chosen.value = saved.language
      if (saved?.on === true) enabled.value = true
    } catch {
      /* nothing saved, or storage unavailable */
    }
  }

  return { enabled, language, choices, toggle, cycle, restore }
}
