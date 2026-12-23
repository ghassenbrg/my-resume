import { SECTION_IDS } from '~/data/resume-ui'

/* Which section is under the reader's eye. One scroll listener (started by
 * the layout) feeds the top bar's links and the tab bar, and reports each
 * section to analytics the first time it is reached. */
export const useActiveSection = () => {
  const active = useState<string>('active-section', () => SECTION_IDS[0])
  // True once the reader is well below the first screen and has not yet reached
  // the footer (which has its own link back up): when the "to top" button shows.
  const farDown = useState<boolean>('far-down', () => false)
  return { active, farDown }
}

export const useActiveSectionWatcher = () => {
  const { active, farDown } = useActiveSection()
  const { trackSectionView } = useAnalytics()
  const tracked = new Set<string>()
  let frame = 0

  const read = () => {
    frame = 0
    // A section becomes current once its top passes a third of the screen.
    const line = window.scrollY + window.innerHeight * 0.34
    let current: string = SECTION_IDS[0]
    for (const id of SECTION_IDS) {
      const element = document.getElementById(id)
      if (element && element.getBoundingClientRect().top + window.scrollY <= line) current = id
    }
    // The last section is short: at the end of the page it is the current one.
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      current = SECTION_IDS[SECTION_IDS.length - 1]
    }
    active.value = current
    const footLink = document.querySelector('.foot a[href="#hero"]')
    const footLinkInView = !!footLink && footLink.getBoundingClientRect().bottom <= window.innerHeight
    farDown.value = window.scrollY > window.innerHeight * 0.75 && !footLinkInView
    if (!tracked.has(current) && trackSectionView(current)) tracked.add(current)
  }
  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(read)
  }

  onMounted(() => {
    read()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
  })
  onBeforeUnmount(() => {
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('resize', onScroll)
    cancelAnimationFrame(frame)
  })
}
