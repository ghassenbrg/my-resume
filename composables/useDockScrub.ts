import type { Ref } from 'vue'
import { prefersReducedMotion } from '~/composables/useMotion'

/* The dock of products swells under the pointer, like the dock of a desktop:
 * each icon gets `--p`, from 0 to 1, from how near the pointer is to its
 * centre, and the stylesheet turns that into a lift and a scale
 * (motion-hero.css).
 *
 *  - Mouse: follows the pointer while it is over the dock.
 *  - Touch: press and slide along the dock and the icons swell under the
 *    finger; lifting the finger on an icon opens it. The dock keeps
 *    `touch-action: pan-y`, so a vertical drag still scrolls the page.
 *  - Keyboard: the stylesheet magnifies the focused icon by itself.
 *
 * Distances are measured between rectangles in the same space and compared
 * with the spacing of the icons, so a zoomed page needs no correction. */

/* How far the swell reaches, in icon spacings: the neighbours get about half. */
const SPREAD = 1.9
/* A slide longer than this (pixels) is a choice, not a tap. */
const SLIDE = 12

const attach = (root: HTMLElement) => {
  const options = { passive: true } as const
  let items: HTMLElement[] = []
  let lifts: (HTMLElement | null)[] = []
  let frame = 0
  let active = false
  let pointerX = 0
  let pointerY = 0
  let finger: { id: number; x: number; y: number; travel: number } | null = null
  let ownClickUntil = 0

  const collect = () => {
    items = Array.from(root.querySelectorAll<HTMLElement>(':scope > li'))
    lifts = items.map((item: HTMLElement) => item.querySelector<HTMLElement>('.dock__lift'))
  }

  /* Centre of each icon, and the spacing between two icons of a row. */
  const measure = () => {
    const boxes = items.map((item: HTMLElement) => item.getBoundingClientRect())
    const centres = boxes.map((box: DOMRect, index: number) => {
      const icon = lifts[index]
      const zoom = box.width / (items[index]?.offsetWidth || box.width || 1)
      return { x: box.left + box.width / 2, y: box.top + ((icon?.offsetHeight ?? box.height) / 2) * zoom }
    })
    const first = boxes[0]
    const second = boxes[1]
    const pitch = first && second && Math.abs(second.left - first.left) > 1 ? Math.abs(second.left - first.left) : first?.width ?? 1
    const rows = new Set(boxes.map((box: DOMRect) => Math.round(box.top))).size
    return { boxes, centres, pitch, rows }
  }

  const paint = () => {
    frame = 0
    if (!active) return
    const { centres, pitch, rows } = measure()
    const reach = pitch * SPREAD
    centres.forEach((centre: { x: number; y: number }, index: number) => {
      // One row: only the distance along it counts. A grid: the distance in both directions.
      const distance = rows > 1 ? Math.hypot(pointerX - centre.x, pointerY - centre.y) : Math.abs(pointerX - centre.x)
      const near = distance < reach ? 0.5 * (1 + Math.cos((Math.PI * distance) / reach)) : 0
      lifts[index]?.style.setProperty('--p', near.toFixed(3))
    })
  }
  const track = (event: PointerEvent) => {
    pointerX = event.clientX
    pointerY = event.clientY
    if (!active) {
      active = true
      collect()
      root.setAttribute('data-scrub', '')
    }
    if (!frame) frame = requestAnimationFrame(paint)
  }
  const release = () => {
    active = false
    finger = null
    cancelAnimationFrame(frame)
    frame = 0
    root.removeAttribute('data-scrub')
    lifts.forEach((lift: HTMLElement | null) => lift?.style.removeProperty('--p'))
  }

  const onDown = (event: PointerEvent) => {
    if (event.pointerType !== 'touch' || !event.isPrimary || prefersReducedMotion()) return
    finger = { id: event.pointerId, x: event.clientX, y: event.clientY, travel: 0 }
    track(event)
  }
  const onMove = (event: PointerEvent) => {
    if (prefersReducedMotion()) return
    if (event.pointerType === 'touch') {
      if (!finger || finger.id !== event.pointerId) return
      finger.travel = Math.max(finger.travel, Math.hypot(event.clientX - finger.x, event.clientY - finger.y))
    }
    track(event)
  }
  const onUp = (event: PointerEvent) => {
    if (event.pointerType !== 'touch' || !finger || finger.id !== event.pointerId) return
    const slid = finger.travel > SLIDE
    if (slid) {
      // Lifting on an icon opens it: the nearest one, if the finger is on it.
      const { centres, pitch } = measure()
      let best = -1
      let bestDistance = Infinity
      centres.forEach((centre: { x: number; y: number }, index: number) => {
        const distance = Math.hypot(event.clientX - centre.x, event.clientY - centre.y)
        if (distance < bestDistance) {
          best = index
          bestDistance = distance
        }
      })
      const link = bestDistance <= pitch * 0.62 ? items[best]?.querySelector<HTMLAnchorElement>('a') : null
      if (link) {
        // The browser may still send its own click for a short slide: only ours counts.
        ownClickUntil = performance.now() + 500
        link.click()
      }
    }
    release()
  }
  const onLeave = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') release()
  }
  const onClick = (event: MouseEvent) => {
    if (event.isTrusted && performance.now() < ownClickUntil) {
      event.preventDefault()
      event.stopPropagation()
    }
  }

  collect()
  // The stylesheet's own hover magnify steps aside once this is listening.
  root.setAttribute('data-ready', '')
  root.addEventListener('pointerdown', onDown, options)
  root.addEventListener('pointermove', onMove, options)
  root.addEventListener('pointerup', onUp, options)
  root.addEventListener('pointercancel', release, options)
  root.addEventListener('pointerleave', onLeave, options)
  root.addEventListener('click', onClick, true)

  return () => {
    release()
    root.removeAttribute('data-ready')
    root.removeEventListener('pointerdown', onDown)
    root.removeEventListener('pointermove', onMove)
    root.removeEventListener('pointerup', onUp)
    root.removeEventListener('pointercancel', release)
    root.removeEventListener('pointerleave', onLeave)
    root.removeEventListener('click', onClick, true)
  }
}

/* The dock is rendered again when the language changes, so the listeners
 * follow the element instead of being attached once. */
export const useDockScrub = (dock: Ref<HTMLElement | null>) => {
  if (!import.meta.client) return
  let detach: (() => void) | null = null
  onMounted(() => {
    watch(
      dock,
      (element: HTMLElement | null) => {
        detach?.()
        detach = element ? attach(element) : null
      },
      { immediate: true, flush: 'post' },
    )
  })
  onBeforeUnmount(() => {
    detach?.()
    detach = null
  })
}
