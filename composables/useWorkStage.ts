import { countUp } from '~/composables/useCountUp'
import { createSpring, hasFinePointer, prefersReducedMotion } from '~/composables/useMotion'

/* Runs once, when a `.reveal` element comes into view (composables/useReveal.ts
 * marks it `data-in`). `still` says it appeared during a language change: it
 * must then be in place at once, with no entrance. */
const whenShown = (element: HTMLElement, run: (still: boolean) => void): (() => void) => {
  const observer = new MutationObserver(() => {
    if (!element.hasAttribute('data-in')) return
    observer.disconnect()
    run(element.hasAttribute('data-still'))
  })
  observer.observe(element, { attributes: true, attributeFilter: ['data-in'] })
  return () => observer.disconnect()
}

/* How long the entrance rules stay switched on. They are keyed to `data-go`
 * and not left on for good: a card that takes a seat later (the hand of
 * cards) would otherwise play its entrance again. */
const ENTRANCE_WINDOW = 2600

/* The entrance of a product's pictures, and of its counters.
 *
 * The picture stage is a `.reveal` of its own, so it starts when the pictures
 * themselves arrive, not when the top of the tile does. It is held back
 * (`data-hold`) until its images are decoded, 600ms at most, so no picture
 * pops in half way through its flight; then `data-go` starts the stylesheet's
 * entrance (assets/css/motion-work.css).
 *
 * The counters pop after the pictures when both arrive together, and count up
 * to the figures that are written in the page. */
export const useWorkArrival = (
  stage: Ref<HTMLElement | null>,
  counters: Ref<HTMLElement | null>,
  { hint = () => false }: { hint?: () => boolean } = {},
) => {
  const timers: number[] = []
  const stops: (() => void)[] = []
  const later = (run: () => void, ms: number) => {
    timers.push(window.setTimeout(run, ms))
  }
  const go = (element: HTMLElement) => {
    element.setAttribute('data-go', '')
    element.removeAttribute('data-hold')
    later(() => element.removeAttribute('data-go'), ENTRANCE_WINDOW)
  }

  onMounted(() => {
    if (prefersReducedMotion() || !('MutationObserver' in window)) return
    const pictures = stage.value
    let picturesAt = 0
    let waiting = false

    if (pictures && !pictures.hasAttribute('data-in')) {
      pictures.setAttribute('data-hold', '')
      stops.push(
        whenShown(pictures, (still: boolean) => {
          if (still) {
            pictures.removeAttribute('data-hold')
            return
          }
          waiting = true
          const start = () => {
            if (!waiting) return
            waiting = false
            picturesAt = performance.now()
            // The front card rocks once, to say it can be dragged.
            if (hint()) pictures.setAttribute('data-hint', '')
            go(pictures)
          }
          later(start, 600)
          // Pictures of the other theme, or left out at this width, are not drawn.
          const drawn = [...pictures.querySelectorAll('img')].filter(
            (image: HTMLImageElement) => image.getClientRects().length > 0 && image.getAttribute('src'),
          )
          void Promise.all(drawn.map((image: HTMLImageElement) => image.decode().catch(() => {}))).then(start)
        }),
      )
    }

    const list = counters.value
    if (list && !list.hasAttribute('data-in')) {
      list.setAttribute('data-hold', '')
      stops.push(
        whenShown(list, (still: boolean) => {
          if (still) {
            list.removeAttribute('data-hold')
            return
          }
          const start = () => {
            go(list)
            list.querySelectorAll<HTMLElement>('.num').forEach((figure: HTMLElement, k: number) => {
              later(() => stops.push(countUp(figure)), k * 70 + 90)
            })
          }
          // Arriving with the pictures: let those land first.
          const wait = waiting ? 760 : picturesAt ? picturesAt + 620 - performance.now() : 0
          if (wait > 0) later(start, wait)
          else start()
        }),
      )
    }
  })
  onBeforeUnmount(() => {
    timers.forEach((timer: number) => window.clearTimeout(timer))
    stops.forEach((stop: () => void) => stop())
  })
}

/* ---------- Sidefolk's companions ---------- */
/* Three reactions to a poke, played in turn. They are transforms about the
 * companions' feet (`transform-origin: 50% 100%` in the stylesheet). */
const REACTIONS: readonly { frames: Keyframe[]; duration: number }[] = [
  {
    // A hop: crouch, jump, land, settle.
    duration: 640,
    frames: [
      { transform: 'translateY(0) scale(1, 1)', easing: 'cubic-bezier(0.3, 0, 0.6, 1)' },
      { transform: 'translateY(0) scale(1.06, 0.9)', offset: 0.16, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' },
      { transform: 'translateY(-17%) scale(0.96, 1.06)', offset: 0.46, easing: 'cubic-bezier(0.6, 0, 0.9, 0.4)' },
      { transform: 'translateY(0) scale(1.05, 0.93)', offset: 0.72, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' },
      { transform: 'translateY(0) scale(1, 1)' },
    ],
  },
  {
    // A wiggle: side to side, dying down.
    duration: 680,
    frames: [
      { transform: 'rotate(0deg)', easing: 'ease-out' },
      { transform: 'rotate(-7deg)', offset: 0.16, easing: 'ease-in-out' },
      { transform: 'rotate(6deg)', offset: 0.38, easing: 'ease-in-out' },
      { transform: 'rotate(-4deg)', offset: 0.6, easing: 'ease-in-out' },
      { transform: 'rotate(2deg)', offset: 0.8, easing: 'ease-in-out' },
      { transform: 'rotate(0deg)' },
    ],
  },
  {
    // A lean: over to one side, a look, and back with a small overshoot.
    duration: 780,
    frames: [
      { transform: 'rotate(0deg) translateY(0)', easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
      { transform: 'rotate(11deg) translateY(-2%)', offset: 0.3, easing: 'linear' },
      { transform: 'rotate(11deg) translateY(-2%)', offset: 0.52, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' },
      { transform: 'rotate(-3deg) translateY(0)', offset: 0.82, easing: 'ease-out' },
      { transform: 'rotate(0deg) translateY(0)' },
    ],
  },
]

/* The companions lean a few degrees towards the mouse, and react when they
 * are clicked or tapped. The picture stays decorative: it has no role, no
 * name and is not a tab stop. `--lean` runs from -1 to 1. */
export const useWorkFolk = (stage: Ref<HTMLElement | null>, enabled: () => boolean) => {
  let stop = () => {}

  onMounted(() => {
    const folk = stage.value?.querySelector<HTMLElement>('.prod__folk')
    const figure = folk?.querySelector<HTMLElement>('img')
    const tile = stage.value?.closest<HTMLElement>('.prod')
    if (!enabled() || !folk || !figure || !tile) return

    let pokes = 0
    let playing: Animation | null = null
    const poke = (event: Event) => {
      // The companions stand on the screenshot: a poke is not a press on it.
      event.stopPropagation()
      if (prefersReducedMotion() || typeof figure.animate !== 'function') return
      playing?.cancel()
      const reaction = REACTIONS[pokes % REACTIONS.length]
      pokes += 1
      playing = figure.animate(reaction.frames, { duration: reaction.duration })
    }
    folk.addEventListener('click', poke)

    const lean = createSpring((value: number) => folk.style.setProperty('--lean', value.toFixed(3)), { stiffness: 90, damping: 13 })
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      const box = folk.getBoundingClientRect()
      const reach = tile.getBoundingClientRect().width * 0.55
      lean.set(Math.max(-1, Math.min(1, (event.clientX - (box.left + box.width / 2)) / reach)))
    }
    const onLeave = () => lean.set(0)
    const follows = hasFinePointer() && !prefersReducedMotion()
    if (follows) {
      tile.addEventListener('pointermove', onMove, { passive: true })
      tile.addEventListener('pointerleave', onLeave, { passive: true })
    }

    stop = () => {
      playing?.cancel()
      lean.stop()
      folk.removeEventListener('click', poke)
      tile.removeEventListener('pointermove', onMove)
      tile.removeEventListener('pointerleave', onLeave)
    }
  })
  onBeforeUnmount(() => stop())
}
