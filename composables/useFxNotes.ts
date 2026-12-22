import { VOICE_CODE, fillVoice, getVoiceCopy } from '~/data/fx/voice'
import type { VoiceCopy } from '~/data/fx/voice'
import type { Project } from '~/types/cv'

/* Two notes, each from one of the products doing its own job on this page:
 *
 * - Downshelf (files downloads into folders by rule) speaks the first time a
 *   link to the CV PDF is pressed. The download itself is left alone.
 * - Sidefolk (leaves reminders) speaks once, after 75 seconds on the page and
 *   only when the visitor has scrolled past the products, and never after the
 *   Downshelf note.
 *
 * Each appears at most once per browser session; only sessionStorage is used. */

const SEEN_DOWNSHELF = 'fx-note-downshelf'
const SEEN_SIDEFOLK = 'fx-note-sidefolk'
const DOWNSHELF_DELAY_MS = 650
const SIDEFOLK_AFTER_MS = 75_000
const RETRY_MS = 4_000

export function useFxNotes() {
  const { cvData, cvLink, activeLanguage, uiCopy } = useCvData()
  const { show } = useFxToast()

  const voice = (): VoiceCopy => getVoiceCopy(activeLanguage.value)
  const product = (slug: string): Project | undefined =>
    (cvData.value?.projects ?? []).find((project: Project) => project.slug === slug)

  // Remembered for the session; kept in memory too where storage is blocked.
  const memory = new Set<string>()
  const seen = (key: string) => {
    if (memory.has(key)) return true
    try {
      return window.sessionStorage.getItem(key) === '1'
    } catch {
      return false
    }
  }
  const mark = (key: string) => {
    memory.add(key)
    try {
      window.sessionStorage.setItem(key, '1')
    } catch {
      /* storage unavailable: the in-memory flag still holds for this page */
    }
  }

  const showDownshelf = () => {
    show({
      id: 'downshelf',
      duration: 5_000,
      build: () => {
        const project = product('downshelf')
        if (!project) return null
        const copy = voice().toast.downshelf
        return {
          app: project.title,
          icon: project.icon,
          accent: project.accent,
          code: `${VOICE_CODE.rule} ${copy.folder}`,
          body: [{ text: copy.line, code: false }],
          actions: [{ label: copy.link, href: `#work-${project.slug}` }],
        }
      },
    })
  }

  const showSidefolk = (elapsedMs: number) => {
    const total = Math.round(elapsedMs / 1000)
    const minutes = String(Math.floor(total / 60))
    const seconds = String(total % 60)
    show({
      id: 'sidefolk',
      duration: 10_000,
      build: () => {
        const project = product('sidefolk')
        if (!project || !cvLink.value) return null
        const copy = voice().toast
        const elapsed = copy.elapsed.replace('{m}', minutes).replace('{s}', seconds)
        return {
          app: project.title,
          icon: project.icon,
          accent: project.accent,
          tag: copy.sidefolk.tag,
          body: fillVoice(copy.sidefolk.body, { elapsed }, [], ['elapsed']),
          actions: [
            { label: uiCopy.value.actions.downloadCV, href: cvLink.value, download: true, primary: true },
            { label: copy.sidefolk.dismiss },
          ],
        }
      },
    })
  }

  let cleanup = () => {}
  onBeforeUnmount(() => cleanup())

  onMounted(() => {
    const startedAt = Date.now()
    let downshelfTimer = 0
    let sidefolkTimer = 0
    let observer: IntersectionObserver | null = null
    let pastWork = false
    let due = false

    // One listener for every link to a PDF, wherever it is on the page.
    const onClick = (event: MouseEvent) => {
      if (seen(SEEN_DOWNSHELF)) return
      const link = event.target instanceof Element ? event.target.closest('a[href$=".pdf"]') : null
      if (!link || !product('downshelf')) return
      mark(SEEN_DOWNSHELF)
      stopSidefolk()
      // A beat after the browser has taken the download.
      downshelfTimer = window.setTimeout(showDownshelf, DOWNSHELF_DELAY_MS)
    }

    const stopSidefolk = () => {
      window.clearTimeout(sidefolkTimer)
      observer?.disconnect()
      observer = null
    }
    const trySidefolk = () => {
      if (!pastWork || !due) return
      if (seen(SEEN_SIDEFOLK) || seen(SEEN_DOWNSHELF)) {
        stopSidefolk()
        return
      }
      // Wait while the tab is in the background or a screenshot is open.
      if (document.hidden || document.querySelector('dialog[open]')) {
        window.clearTimeout(sidefolkTimer)
        sidefolkTimer = window.setTimeout(trySidefolk, RETRY_MS)
        return
      }
      stopSidefolk()
      if (!product('sidefolk') || !cvLink.value) return
      mark(SEEN_SIDEFOLK)
      showSidefolk(Date.now() - startedAt)
    }

    document.addEventListener('click', onClick)

    if (!seen(SEEN_SIDEFOLK) && !seen(SEEN_DOWNSHELF)) {
      sidefolkTimer = window.setTimeout(() => {
        due = true
        trySidefolk()
      }, SIDEFOLK_AFTER_MS)

      // "Past the products" is when the section after them reaches the screen.
      const after = document.getElementById('skills') ?? document.getElementById('projects')?.nextElementSibling
      if (after && 'IntersectionObserver' in window) {
        observer = new IntersectionObserver((entries: IntersectionObserverEntry[]) => {
          if (entries.some((item: IntersectionObserverEntry) => item.isIntersecting || item.boundingClientRect.top < 0)) {
            pastWork = true
            observer?.disconnect()
            observer = null
            trySidefolk()
          }
        })
        observer.observe(after)
      }
    }

    cleanup = () => {
      document.removeEventListener('click', onClick)
      window.clearTimeout(downshelfTimer)
      stopSidefolk()
    }
  })
}
