/* Dark / light theme state. A first-time visitor gets the system's setting
 * (dark if the device asks for dark, otherwise light); a choice made with the
 * toggle is remembered in localStorage. The value is reflected on
 * <html data-theme>. A pre-paint inline script (see app.vue) applies it before
 * hydration to avoid a flash; this composable keeps Vue state in sync. */

export type ThemeName = 'dark' | 'light'

const STORAGE_KEY = 'cv-theme'

// The theme change that is on screen now: only it may take its mark off <html>.
let runningChange: unknown = null

export const useTheme = () => {
  const theme = useState<ThemeName>('cv-theme', () => 'light')

  // Whether the visitor has an explicit saved preference (vs. a default).
  const hasStoredPreference = useState<boolean>('cv-theme-stored', () => false)

  const applyDataTheme = (value: ThemeName) => {
    if (import.meta.client) {
      document.documentElement.setAttribute('data-theme', value)
    }
  }

  const persist = (value: ThemeName) => {
    if (import.meta.client) {
      try {
        localStorage.setItem(STORAGE_KEY, value)
        hasStoredPreference.value = true
      } catch {
        /* storage unavailable — ignore */
      }
    }
  }

  // Explicit user choice (or an applied config default): update + remember it.
  const setTheme = (value: ThemeName) => {
    theme.value = value
    persist(value)
  }

  /* Switches theme. Where the browser supports it, the dark theme opens as a
   * circle from the control that was pressed, and closes back into it when
   * the light theme returns. */
  const toggleTheme = (event?: Event) => {
    const next: ThemeName = theme.value === 'dark' ? 'light' : 'dark'
    const root = document.documentElement
    const start = (document as Document & { startViewTransition?: (update: () => void) => { finished: Promise<unknown>; ready?: Promise<unknown> } }).startViewTransition
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!start || reduced) {
      setTheme(next)
      return
    }
    const origin = event?.currentTarget instanceof HTMLElement ? event.currentTarget.getBoundingClientRect() : null
    const x = origin ? origin.left + origin.width / 2 : window.innerWidth
    const y = origin ? origin.top + origin.height / 2 : 0
    root.style.setProperty('--vt-x', `${x}px`)
    root.style.setProperty('--vt-y', `${y}px`)
    // As far as the farthest corner: the circle that just covers the screen.
    const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
    root.style.setProperty('--vt-r', `${Math.ceil(reach)}px`)
    // The circle's rules apply only while this mark is on (see main.css):
    // "theme" opens the dark page, "theme-close" shrinks it away again.
    root.setAttribute('data-vt', next === 'dark' ? 'theme' : 'theme-close')
    const transition = start.call(document, () => {
      setTheme(next)
      applyDataTheme(next)
    })
    runningChange = transition
    // A second press while the circle moves starts a new change: the first
    // one ends early and must leave the new one's mark alone.
    const done = () => {
      if (runningChange === transition) {
        runningChange = null
        root.removeAttribute('data-vt')
      }
    }
    transition.finished.then(done, done)
    // Cut short by a second press, the first change reports it here: expected, not an error.
    transition.ready?.catch(() => {})
  }

  onMounted(() => {
    let stored: ThemeName | null = null

    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      stored = raw === 'light' || raw === 'dark' ? raw : null
    } catch {
      stored = null
    }

    if (stored) {
      hasStoredPreference.value = true

      if (stored !== theme.value) {
        theme.value = stored
      }
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      // No saved choice: follow the system, without recording it as a choice.
      theme.value = 'dark'
    }

    // Reflect the resolved theme without persisting a non-choice.
    applyDataTheme(theme.value)
  })

  watch(theme, applyDataTheme)

  return { theme, setTheme, toggleTheme, hasStoredPreference }
}
