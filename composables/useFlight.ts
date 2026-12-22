import { SECTION_IDS } from '~/data/resume-ui'

/* Shared scroll state for the top bar and the phone dock: which section is
 * in view, whether the page has left the top, whether the reader is moving
 * down (the bars step aside), and how far through the page they are. The
 * progress is written straight to a CSS variable so the route line under the
 * bar moves without re-rendering anything. */
export const useFlight = () => {
  const activeSection = useState<string>('flight-section', () => 'hero')
  const scrolled = useState<boolean>('flight-scrolled', () => false)
  const away = useState<boolean>('flight-away', () => false)
  return { activeSection, scrolled, away }
}

export const useFlightTracker = () => {
  const { activeSection, scrolled, away } = useFlight()
  const { trackSectionView } = useAnalytics()
  const seen = new Set<string>()
  let frame = 0
  let lastY = 0

  const evaluate = () => {
    frame = 0
    const y = window.scrollY
    const probe = y + window.innerHeight * 0.34
    let current: string = SECTION_IDS[0]
    for (const id of SECTION_IDS) {
      const element = document.getElementById(id)
      if (element && element.getBoundingClientRect().top + y <= probe) current = id
    }
    // At the very end the last section is in view even when it is short.
    const max = document.documentElement.scrollHeight - window.innerHeight
    if (max > 0 && y >= max - 4) current = SECTION_IDS[SECTION_IDS.length - 1]
    activeSection.value = current
    if (!seen.has(current) && trackSectionView(current)) seen.add(current)

    // Hysteresis keeps the bar from flickering around one threshold.
    if (!scrolled.value && y > 48) scrolled.value = true
    else if (scrolled.value && y < 12) scrolled.value = false

    if (Math.abs(y - lastY) > 6) {
      away.value = y > lastY && y > 220 && y < max - 40
      lastY = y
    }
    document.documentElement.style.setProperty('--progress', max > 0 ? Math.min(1, Math.max(0, y / max)).toFixed(4) : '0')
  }
  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(evaluate)
  }

  onMounted(() => {
    evaluate()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
  })
  onBeforeUnmount(() => {
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('resize', onScroll)
    cancelAnimationFrame(frame)
  })
}
