/* Tactile tiles. Any element with a `data-tilt` attribute leans towards the
 * pointer, as if pressed there: up to 3 degrees, 1.5 for `data-tilt="soft"`.
 *
 *   mouse or pen   follows the pointer, settles back when it leaves the tile
 *   finger         leans on touch-down, lets go on lift or when the page
 *                  starts to scroll (`pointercancel`); scrolling is never held
 *
 * One set of listeners on the document serves every tile, present or added
 * later. They are passive and only note where the pointer is; the work is done
 * once per frame. Script writes two unitless custom properties on the tile,
 * `--rx` and `--ry` (degrees), and marks it `data-lean` ("live" while it
 * follows, "back" while it settles); the stylesheet turns them into a
 * `transform` with a spring (motion-flow.css). The mark is removed once the
 * tile is at rest, so a tile that nobody touches has no transform at all.
 *
 * Nothing leans when the visitor asked their device for less motion. */
const LEAN = 3
const LEAN_SOFT = 1.5
/* A little longer than the spring back to rest (560ms, motion-flow.css). */
const REST_AFTER = 700

export const useTilePress = () => {
  if (!import.meta.client) return

  let reduced: MediaQueryList | null = null
  let active: HTMLElement | null = null
  let target: EventTarget | null = null
  let x = 0
  let y = 0
  let frame = 0
  let restTimer = 0
  // Tiles on their way back to rest: their mark comes off when they get there.
  const settling = new Set<HTMLElement>()

  const tileOf = (node: EventTarget | null): HTMLElement | null =>
    node instanceof Element ? node.closest<HTMLElement>('[data-tilt]') : null

  const rest = () => {
    restTimer = 0
    settling.forEach((tile: HTMLElement) => {
      if (tile !== active) {
        tile.removeAttribute('data-lean')
        tile.style.removeProperty('--rx')
        tile.style.removeProperty('--ry')
      }
    })
    settling.clear()
  }

  const release = () => {
    const tile = active
    active = null
    if (!tile) return
    tile.setAttribute('data-lean', 'back')
    tile.style.setProperty('--rx', '0')
    tile.style.setProperty('--ry', '0')
    settling.add(tile)
    window.clearTimeout(restTimer)
    restTimer = window.setTimeout(rest, REST_AFTER)
  }

  const lean = (tile: HTMLElement) => {
    // The pointer's place as a share of the tile's own box: right whatever the
    // page's zoom (the page is scaled on very large screens) or direction.
    const box = tile.getBoundingClientRect()
    if (!box.width || !box.height) return
    const px = Math.min(1, Math.max(0, (x - box.left) / box.width))
    const py = Math.min(1, Math.max(0, (y - box.top) / box.height))
    const most = tile.getAttribute('data-tilt') === 'soft' ? LEAN_SOFT : LEAN
    // The side under the pointer goes down, away from the reader.
    tile.style.setProperty('--rx', ((0.5 - py) * 2 * most).toFixed(2))
    tile.style.setProperty('--ry', ((px - 0.5) * 2 * most).toFixed(2))
    if (tile.getAttribute('data-lean') !== 'live') tile.setAttribute('data-lean', 'live')
  }

  const update = () => {
    frame = 0
    const tile = reduced?.matches ? null : tileOf(target)
    if (tile !== active) {
      release()
      active = tile
      if (tile) settling.delete(tile)
    }
    if (tile) lean(tile)
  }
  const note = (event: PointerEvent) => {
    target = event.target
    x = event.clientX
    y = event.clientY
    if (!frame) frame = requestAnimationFrame(update)
  }
  const letGo = () => {
    target = null
    if (active && !frame) frame = requestAnimationFrame(update)
  }

  // A finger has no hover: it leans the tile it lands on, nothing while it moves.
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') note(event)
  }
  const onDown = (event: PointerEvent) => {
    if (event.pointerType === 'touch') note(event)
  }
  const onUp = (event: PointerEvent) => {
    if (event.pointerType === 'touch') letGo()
  }
  // Under a resting mouse the page moves, not the pointer: let the tile go
  // until the pointer moves again.
  const onScroll = () => {
    if (active) letGo()
  }

  // Safari on a phone shows `:active` (the press of a tile or a chip) only on a
  // page that listens for touches at all.
  const onTouch = () => {}

  onMounted(() => {
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const passive = { passive: true } as const
    document.addEventListener('touchstart', onTouch, passive)
    document.addEventListener('pointermove', onMove, passive)
    document.addEventListener('pointerdown', onDown, passive)
    document.addEventListener('pointerup', onUp, passive)
    document.addEventListener('pointercancel', letGo, passive)
    document.documentElement.addEventListener('pointerleave', letGo, passive)
    window.addEventListener('scroll', onScroll, passive)
    window.addEventListener('blur', letGo, passive)
  })
  onBeforeUnmount(() => {
    document.removeEventListener('touchstart', onTouch)
    document.removeEventListener('pointermove', onMove)
    document.removeEventListener('pointerdown', onDown)
    document.removeEventListener('pointerup', onUp)
    document.removeEventListener('pointercancel', letGo)
    document.documentElement.removeEventListener('pointerleave', letGo)
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('blur', letGo)
    cancelAnimationFrame(frame)
    window.clearTimeout(restTimer)
    release()
    rest()
  })
}
