/* Pointer effects for elements marked `data-fx="spot"` (a soft light follows
 * the pointer) or `data-fx="tilt"` (the element leans towards it). One
 * listener for the page; it only writes two CSS variables (--mx, --my, each
 * 0 to 1) and the `data-fx-on` attribute. Mouse only, and off with reduced
 * motion. The styling is in main.css. */
export function usePointerFx() {
  onMounted(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let current: HTMLElement | null = null
    let last: PointerEvent | null = null
    let frame = 0

    const release = () => {
      if (!current) return
      current.removeAttribute('data-fx-on')
      current.style.removeProperty('--mx')
      current.style.removeProperty('--my')
      current = null
    }
    const apply = () => {
      frame = 0
      const event = last
      if (!event) return
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-fx]') : null
      if (target !== current) release()
      if (!target) return
      current = target
      const box = target.getBoundingClientRect()
      target.style.setProperty('--mx', ((event.clientX - box.left) / box.width).toFixed(3))
      target.style.setProperty('--my', ((event.clientY - box.top) / box.height).toFixed(3))
      target.setAttribute('data-fx-on', '')
    }
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      last = event
      if (!frame) frame = requestAnimationFrame(apply)
    }
    const onLeave = () => {
      last = null
      release()
    }

    document.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    onBeforeUnmount(() => {
      cancelAnimationFrame(frame)
      document.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      release()
    })
  })
}
