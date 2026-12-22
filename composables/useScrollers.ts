/* Rows that scroll sideways on small screens (`data-scroller`) must be
 * reachable from the keyboard there, and must not be an empty stop where
 * they do not scroll. This keeps their tabindex in step with their size. */
export const useScrollers = (dep?: MaybeRefOrGetter<unknown>) => {
  if (!import.meta.client) return
  let frame = 0
  const update = () => {
    frame = 0
    document.querySelectorAll<HTMLElement>('[data-scroller]').forEach((element: HTMLElement) => {
      if (element.scrollWidth > element.clientWidth + 4) element.setAttribute('tabindex', '0')
      else element.removeAttribute('tabindex')
    })
  }
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update)
  }
  onMounted(() => {
    schedule()
    window.addEventListener('resize', schedule, { passive: true })
  })
  if (dep !== undefined) watch(() => toValue(dep), () => nextTick(schedule))
  onBeforeUnmount(() => {
    window.removeEventListener('resize', schedule)
    cancelAnimationFrame(frame)
  })
}
