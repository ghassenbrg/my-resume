import type { Ref } from 'vue'
import { createSpring, prefersReducedMotion } from '~/composables/useMotion'

/* The first screen answers a touch.
 *
 *  - The pool of light in the identity tile eases towards a mouse pointer, and
 *    to where a finger lands. It moves by `translate` alone, so nothing is
 *    painted again.
 *  - A tap on a plain part of any tile sends one ring out from that point, and
 *    each tile dips and comes back as the ring reaches it.
 *
 * Nothing is created per interaction: the ring is one element that is already
 * in the page (HeroSection.vue), and the tiles are moved with the Web
 * Animations API on `scale` and `translate`, which leaves their entrance and
 * their tilt (both on `transform`) alone. With reduced motion none of it runs. */

/* How far the light goes towards the pointer: half way across and a good
 * third of the way down, so it never sits under the headline or the small
 * text (yellow or white on the lightest blue would lose contrast). */
const REACH_X = 0.5
const REACH_Y = 0.36
/* The light's box in the stylesheet: 130% of the tile wide, 100% high. */
const LIGHT_W = 1.3
const LIGHT_H = 1

/* The ring: how far it travels (CSS pixels), how long it takes, and its curve.
 * The curve is a plain quadratic ease-out, so the moment it reaches a given
 * distance has a closed form (see `arrival`). */
const RING_REACH = 720
const RING_MS = 1150
const RING_EASE = 'cubic-bezier(0.333, 0.667, 0.667, 1)'
/* The ring is drawn at a third of its final size and scaled up, so the
 * picture the browser keeps for it stays small; it is a soft band of light,
 * and loses nothing by it. */
const RING_GROW = 3
const arrival = (distance: number, reach: number) => RING_MS * (1 - Math.sqrt(1 - Math.min(distance / reach, 1)))

const PLAIN = 'a, button, input, select, textarea, summary, label, [role="button"]'

const attach = (root: HTMLElement) => {
  const options = { passive: true } as const
  let running: Animation[] = []
  let wave: Animation | null = null

  /* ----- The light ----- */
  let light: HTMLElement | null = null
  let lightX = 0
  let lightY = 0
  const paintLight = () => {
    if (light) light.style.translate = `${lightX.toFixed(2)}% ${lightY.toFixed(2)}%`
  }
  const springX = createSpring((value: number) => { lightX = value; paintLight() }, { stiffness: 46, damping: 14 })
  const springY = createSpring((value: number) => { lightY = value; paintLight() }, { stiffness: 46, damping: 14 })
  let frame = 0
  let pointerX = 0
  let pointerY = 0
  const aim = () => {
    frame = 0
    const tile = root.querySelector<HTMLElement>('.t-id')
    light = tile?.querySelector<HTMLElement>('.t-id__light') ?? null
    if (!tile || !light) return
    const box = tile.getBoundingClientRect()
    if (!box.width || !box.height) return
    // The pointer as a share of the tile, so a zoomed page needs no correction.
    const x = Math.min(1, Math.max(0, (pointerX - box.left) / box.width))
    const y = Math.min(1, Math.max(0, (pointerY - box.top) / box.height))
    // At rest the light sits on the far top corner: right, or left when the page runs right to left.
    const corner = getComputedStyle(tile).direction === 'rtl' ? 0 : 1
    springX.set(((x - corner) * REACH_X * 100) / LIGHT_W)
    springY.set((y * REACH_Y * 100) / LIGHT_H)
  }
  const follow = (event: PointerEvent) => {
    pointerX = event.clientX
    pointerY = event.clientY
    if (!frame) frame = requestAnimationFrame(aim)
  }
  const rest = () => {
    cancelAnimationFrame(frame)
    frame = 0
    springX.set(0)
    springY.set(0)
  }
  const inIdentity = (event: PointerEvent) => event.target instanceof Element && Boolean(event.target.closest('.t-id'))

  /* ----- The ring and the wave ----- */
  const ping = (clientX: number, clientY: number) => {
    const ring = root.querySelector<HTMLElement>('.sonar__ring')
    const box = root.getBoundingClientRect()
    if (!ring || !box.width || !box.height || typeof ring.animate !== 'function') return
    // 1 unless the page is scaled up on a very large screen.
    const zoom = box.width / (root.offsetWidth || box.width)
    const reach = Math.min(RING_REACH, Math.max(root.offsetWidth, root.offsetHeight) * 0.8)

    running.forEach((animation: Animation) => animation.cancel())
    running = []

    ring.style.left = `${((clientX - box.left) / box.width) * 100}%`
    ring.style.top = `${((clientY - box.top) / box.height) * 100}%`
    ring.style.width = `${(reach * 2) / RING_GROW}px`
    // Only while it travels: the browser keeps the ring ready to be scaled.
    ring.style.willChange = 'scale, opacity'
    const travel = ring.animate(
      [
        { scale: 0.03 * RING_GROW, opacity: 0 },
        { opacity: 1, offset: 0.1 },
        { scale: RING_GROW, opacity: 0 },
      ],
      { duration: RING_MS, easing: RING_EASE },
    )
    const done = () => {
      if (wave === travel) {
        wave = null
        ring.style.willChange = ''
      }
    }
    wave = travel
    travel.onfinish = done
    travel.oncancel = done
    running.push(travel)

    root.querySelectorAll<HTMLElement>(':scope > .tile').forEach((tile: HTMLElement) => {
      const rect = tile.getBoundingClientRect()
      if (rect.bottom < 0 || rect.top > window.innerHeight) return
      // From the tap to the nearest point of the tile.
      const dx = Math.max(rect.left - clientX, 0, clientX - rect.right)
      const dy = Math.max(rect.top - clientY, 0, clientY - rect.bottom)
      const distance = Math.hypot(dx, dy) / zoom
      if (distance > reach) return
      const strength = 1 - 0.6 * (distance / reach)
      // A large tile dips by the same few pixels as a small one, not by the same share.
      const dip = Math.min(0.02, 7 / (Math.max(rect.width, rect.height) / zoom)) * strength
      running.push(tile.animate(
        [
          { scale: 1, translate: '0px 0px', easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
          { scale: 1 - dip, translate: `0px ${(2.5 * strength).toFixed(2)}px`, offset: 0.3, easing: 'cubic-bezier(0.3, 1.4, 0.5, 1)' },
          { scale: 1, translate: '0px 0px' },
        ],
        { duration: 640, delay: arrival(distance, reach) },
      ))
    })
  }

  /* ----- Pointers ----- */
  let press: { id: number; x: number; y: number; scroll: number; time: number } | null = null
  const onDown = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0) {
      press = null
      return
    }
    press = { id: event.pointerId, x: event.clientX, y: event.clientY, scroll: window.scrollY, time: performance.now() }
    // A finger does not hover: the light goes to where it lands, and stays.
    if (event.pointerType === 'touch' && inIdentity(event) && !prefersReducedMotion()) follow(event)
  }
  const onMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch' || prefersReducedMotion()) return
    if (inIdentity(event)) follow(event)
    else rest()
  }
  const onLeave = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') rest()
  }
  const onUp = (event: PointerEvent) => {
    const start = press
    press = null
    if (!start || start.id !== event.pointerId || prefersReducedMotion()) return
    // A tap: the pointer stayed where it went down, and the page did not scroll under it.
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) >= 10) return
    if (Math.abs(window.scrollY - start.scroll) > 1 || performance.now() - start.time > 700) return
    const target = event.target
    if (!(target instanceof Element) || target.closest(PLAIN)) return
    const tile = target.closest('.tile')
    if (!tile || tile.parentElement !== root) return
    ping(event.clientX, event.clientY)
  }
  const onCancel = () => { press = null }

  root.addEventListener('pointerdown', onDown, options)
  root.addEventListener('pointermove', onMove, options)
  root.addEventListener('pointerleave', onLeave, options)
  root.addEventListener('pointerup', onUp, options)
  root.addEventListener('pointercancel', onCancel, options)

  return () => {
    root.removeEventListener('pointerdown', onDown)
    root.removeEventListener('pointermove', onMove)
    root.removeEventListener('pointerleave', onLeave)
    root.removeEventListener('pointerup', onUp)
    root.removeEventListener('pointercancel', onCancel)
    cancelAnimationFrame(frame)
    springX.stop()
    springY.stop()
    running.forEach((animation: Animation) => animation.cancel())
    running = []
  }
}

/* The hero is rendered again when the language changes, so the listeners
 * follow the element instead of being attached once. */
export const useHeroSonar = (hero: Ref<HTMLElement | null>) => {
  if (!import.meta.client) return
  let detach: (() => void) | null = null
  onMounted(() => {
    watch(
      hero,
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
