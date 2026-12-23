import { prefersReducedMotion } from '~/composables/useMotion'

/* Counts a number up to the value that is already written in the page. The
 * final text stays in the HTML (for readers without scripts, crawlers and
 * screen readers); only what is painted changes while it counts, and the
 * original text is put back at the end. Returns a function that cancels it. */
export const countUp = (
  element: HTMLElement,
  { from = 0, duration }: { from?: number; duration?: number } = {},
): (() => void) => {
  const text = element.textContent ?? ''
  const match = text.match(/\d+/)
  if (!match || prefersReducedMotion()) return () => {}
  const to = Number(match[0])
  if (!Number.isFinite(to) || to === from) return () => {}
  const total = duration ?? Math.min(900, 600 + Math.abs(to - from) * 8)
  // Keep the box as wide as the final number, so nothing around it moves.
  const width = element.style.minWidth
  element.style.minWidth = `${element.getBoundingClientRect().width}px`
  const began = performance.now()
  let frame = 0
  let shown = Number.NaN
  const finish = () => {
    cancelAnimationFrame(frame)
    element.textContent = text
    element.style.minWidth = width
  }
  const step = (now: number) => {
    const t = Math.min(1, (now - began) / total)
    const value = Math.round(from + (to - from) * (1 - (1 - t) ** 4))
    if (value !== shown) {
      shown = value
      element.textContent = text.replace(match[0], String(value))
    }
    if (t < 1) frame = requestAnimationFrame(step)
    else finish()
  }
  frame = requestAnimationFrame(step)
  return finish
}
