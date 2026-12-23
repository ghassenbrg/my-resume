/* Tiles below the first screen settle in as they come into view: an element
 * with `.reveal` gets a `data-in` attribute once. Without JavaScript, with
 * reduced motion and in print the stylesheet shows everything (see main.css
 * and app.vue).
 *
 * The mark is an attribute of its own, not a class: Vue rewrites the whole
 * class of an element whenever a bound class changes (a role tile lit from the
 * timeline, say), which would drop a class added here and hide the tile again.
 *
 * The page is also rendered again when the language changes, and the new tiles
 * arrive unmarked. So the page is watched for as long as it is open: tiles that
 * are added are checked at once, before the browser paints. What is on screen,
 * or already scrolled past, shows straight away; the rest waits for the reader
 * to arrive. A scroll check runs beside the observer, so nothing can stay hidden. */
export const useRevealObserver = (dep?: MaybeRefOrGetter<unknown>) => {
  if (!import.meta.client) {
    return
  }

  let arrivals: IntersectionObserver | null = null
  let changes: MutationObserver | null = null
  let frame = 0
  const watched = new WeakSet<Element>()

  const reveal = (element: Element) => {
    arrivals?.unobserve(element)
    // Shown while the language is changing: in place at once, no second entrance.
    if (document.documentElement.hasAttribute('data-swap')) element.setAttribute('data-still', '')
    element.setAttribute('data-in', '')
  }
  // On screen, or above it: the reader is here or has been.
  const reached = (element: Element) => element.getBoundingClientRect().top < window.innerHeight * 0.94

  /* Loops (a clock's sky, a travelling dot) live in elements marked `data-amb`.
   * They get `data-live` only while on screen, and <html> gets `data-away`
   * while the tab is hidden: the stylesheet pauses every loop otherwise
   * (motion-core.css), so nothing animates where nobody is looking. */
  let presence: IntersectionObserver | null = null
  const present = new WeakSet<Element>()
  const onVisibility = () => document.documentElement.toggleAttribute('data-away', document.hidden)

  const scan = () => {
    if (presence) {
      document.querySelectorAll('[data-amb]').forEach((element: Element) => {
        if (!present.has(element)) {
          present.add(element)
          presence?.observe(element)
        }
      })
    }
    document.querySelectorAll('.reveal:not([data-in])').forEach((element: Element) => {
      if (!arrivals || reached(element)) {
        reveal(element)
      } else if (!watched.has(element)) {
        watched.add(element)
        arrivals.observe(element)
      }
    })
  }
  const onScroll = () => {
    if (!frame) {
      frame = requestAnimationFrame(() => {
        frame = 0
        scan()
      })
    }
  }

  const start = () => {
    if ('IntersectionObserver' in window) {
      arrivals = new IntersectionObserver(
        (entries: IntersectionObserverEntry[]) => {
          entries.forEach((entry: IntersectionObserverEntry) => {
            if (entry.isIntersecting) reveal(entry.target)
          })
        },
        { threshold: 0.06, rootMargin: '0px 0px -5% 0px' },
      )
    }
    if ('IntersectionObserver' in window) {
      presence = new IntersectionObserver((entries: IntersectionObserverEntry[]) => {
        entries.forEach((entry: IntersectionObserverEntry) => entry.target.toggleAttribute('data-live', entry.isIntersecting))
      })
    }
    document.addEventListener('visibilitychange', onVisibility)
    onVisibility()
    if ('MutationObserver' in window) {
      // Only tiles that are added or removed matter here.
      changes = new MutationObserver(scan)
      changes.observe(document.body, { childList: true, subtree: true })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    scan()
  }
  const stop = () => {
    arrivals?.disconnect()
    arrivals = null
    changes?.disconnect()
    changes = null
    presence?.disconnect()
    presence = null
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('resize', onScroll)
    cancelAnimationFrame(frame)
    frame = 0
  }

  const rescan = () => nextTick(scan)
  onMounted(() => nextTick(start))
  if (dep !== undefined) {
    watch(() => toValue(dep), rescan)
  }
  onBeforeUnmount(stop)

  return { rescan }
}
