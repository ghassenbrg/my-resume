/* Tiles below the first screen settle in as they come into view: an element
 * with `.reveal` gets `.in` once. Without JavaScript, with reduced motion and
 * in print the stylesheet shows everything (see main.css and app.vue).
 * A scroll check runs beside the observer, so nothing can stay hidden. */
export const useRevealObserver = (dep?: MaybeRefOrGetter<unknown>) => {
  if (!import.meta.client) {
    return
  }

  let observer: IntersectionObserver | null = null
  let onScroll: (() => void) | null = null

  const teardown = () => {
    observer?.disconnect()
    observer = null
    if (onScroll) {
      window.removeEventListener('scroll', onScroll)
      onScroll = null
    }
  }

  const scan = () => {
    teardown()
    const reveal = (element: Element) => element.classList.add('in')
    const inView = (element: Element) => {
      const rect = element.getBoundingClientRect()
      return rect.top < window.innerHeight * 0.94 && rect.bottom > 0
    }
    const elements = Array.from(document.querySelectorAll('.reveal:not(.in)'))
    if (!elements.length) return

    // Anything already on screen, or already scrolled past, shows at once.
    elements.forEach((element: Element) => {
      if (inView(element) || element.getBoundingClientRect().bottom <= 0) reveal(element)
    })

    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        (entries: IntersectionObserverEntry[]) => {
          entries.forEach((entry: IntersectionObserverEntry) => {
            if (entry.isIntersecting) {
              reveal(entry.target)
              observer?.unobserve(entry.target)
            }
          })
        },
        { threshold: 0.06, rootMargin: '0px 0px -5% 0px' },
      )
      elements.forEach((element: Element) => {
        if (!element.classList.contains('in')) observer?.observe(element)
      })
    }

    onScroll = () => {
      let remaining = false
      document.querySelectorAll('.reveal:not(.in)').forEach((element: Element) => {
        if (inView(element) || element.getBoundingClientRect().bottom <= 0) reveal(element)
        else remaining = true
      })
      if (!remaining && onScroll) {
        window.removeEventListener('scroll', onScroll)
        onScroll = null
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
  }

  const rescan = () => nextTick(scan)
  onMounted(rescan)
  if (dep !== undefined) {
    watch(() => toValue(dep), rescan)
  }
  onBeforeUnmount(teardown)

  return { rescan }
}
