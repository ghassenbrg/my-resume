import type { VoicePart } from '~/data/fx/voice'

/* One small note at a time, docked at the bottom corner (see
 * components/fx/AppToast.vue). A note never takes focus, leaves by itself and
 * can be closed with its button or Escape. */

export interface FxToastAction {
  label: string
  /** A link when given; otherwise a button that closes the note. */
  href?: string
  download?: boolean
  primary?: boolean
}

export interface FxToastContent {
  /** Product the note speaks for, with its icon from the résumé data. */
  app: string
  icon?: string
  accent?: string
  /** Short label after the product name, e.g. "Reminder". */
  tag?: string
  /** A code-like line, always shown left to right. */
  code?: string
  body: VoicePart[]
  actions: FxToastAction[]
}

export interface FxToastEntry {
  id: string
  /** Milliseconds on screen. */
  duration: number
  /** Built when shown and again when the language changes. */
  build: () => FxToastContent | null
}

export const useFxToast = () => {
  // Only ever written in the browser; the server always renders an empty dock.
  const entry = useState<FxToastEntry | null>('fx-toast', () => null)

  const show = (next: FxToastEntry) => {
    entry.value = next
  }
  const dismiss = (id?: string) => {
    if (!id || entry.value?.id === id) entry.value = null
  }

  return { entry, show, dismiss }
}
