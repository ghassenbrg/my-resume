import { createSpring, hasFinePointer, prefersReducedMotion } from '~/composables/useMotion'

/* A hand of cards: three pictures fanned out, the rest waiting behind them.
 * Dragging the front card sideways (finger or mouse) turns the hand by one;
 * so do the left and right arrow keys on a focused card. A plain tap or click
 * is left alone, so it still opens the viewer.
 *
 * The cards are a ring. Each one's seat is an attribute (`data-slot`) that the
 * stylesheet turns into a place, with spring transitions between seats. While
 * a finger is down the stage carries `data-drag` and `--dx` (the finger's
 * travel in CSS pixels), which the front card follows without a transition.
 * Left and right are physical in every language: screenshots are
 * left-to-right art. */
export type HandSlot = 'left' | 'front' | 'right' | 'back-l' | 'back-r' | 'back'

interface Press {
  id: number
  x: number
  y: number
  zoom: number
  /** Horizontal travel has taken over: the hand is following the pointer. */
  held: boolean
  /** Reduced motion: the cards do not follow, they change at once on release. */
  quiet: boolean
  /** Travel spent before the hand started to follow, so it does not jump. */
  slack: number
  shown: number
  speed: number
  lastX: number
  lastTime: number
}

export const useCardsHand = (
  stage: Ref<HTMLElement | null>,
  { count, start = 1, enabled }: { count: () => number; start?: number; enabled: () => boolean },
) => {
  /* Place in the ring of the card at the front. */
  const front = ref(start)
  /* True from the first interaction on: only then are the waiting cards'
   * pictures asked for. */
  const awake = ref(false)

  const slot = (place: number): HandSlot => {
    const n = count()
    const d = (((place - front.value) % n) + n) % n
    if (d === 0) return 'front'
    if (d === 1) return 'right'
    if (d === n - 1) return 'left'
    if (n > 4 && d === 2) return 'back-r'
    if (n > 4 && d === n - 2) return 'back-l'
    return 'back'
  }

  const wake = () => {
    awake.value = true
    stage.value?.removeAttribute('data-hint')
  }

  /* Turn the hand: +1 brings the card on the right forward, -1 the one on the left. */
  let turnTimer = 0
  const turn = (delta: number) => {
    const n = count()
    if (n < 2 || !delta) return
    wake()
    const element = stage.value
    if (element) {
      // The stylesheet staggers the seats in the direction of travel, for
      // this turn only (a later hover must not inherit the delays).
      element.setAttribute('data-turn', delta > 0 ? 'next' : 'prev')
      window.clearTimeout(turnTimer)
      turnTimer = window.setTimeout(() => element.removeAttribute('data-turn'), 760)
      element.removeAttribute('data-snap')
      // A card that takes a seat now must not play the stage's entrance.
      element.removeAttribute('data-go')
    }
    front.value = (((front.value + delta) % n) + n) % n
  }

  /* Put a card at the front at once, without motion (the viewer does this
   * behind its backdrop, so the picture it shows is the one in front). */
  let snapFrame = 0
  const bring = (place: number) => {
    if (place < 0 || place >= count() || place === front.value) return
    wake()
    const element = stage.value
    element?.setAttribute('data-snap', '')
    element?.removeAttribute('data-go')
    front.value = place
    cancelAnimationFrame(snapFrame)
    snapFrame = requestAnimationFrame(() => {
      snapFrame = requestAnimationFrame(() => element?.removeAttribute('data-snap'))
    })
  }

  /* ---------- Pointer: finger and mouse ---------- */
  let press: Press | null = null
  let frame = 0
  // A drag ends with a click on some browsers: that one must not open the viewer.
  let swallow = false
  let swallowTimer = 0

  const write = () => {
    frame = 0
    if (press?.held && !press.quiet) stage.value?.style.setProperty('--dx', press.shown.toFixed(1))
  }
  const release = () => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onCancel)
    cancelAnimationFrame(frame)
    frame = 0
    const element = stage.value
    if (element && press?.held) {
      element.removeAttribute('data-drag')
      element.style.setProperty('--dx', '0')
      if (element.hasPointerCapture(press.id)) element.releasePointerCapture(press.id)
    }
    press = null
  }

  const onMove = (event: PointerEvent) => {
    const element = stage.value
    if (!press || !element || event.pointerId !== press.id) return
    const dx = (event.clientX - press.x) / press.zoom
    const dy = (event.clientY - press.y) / press.zoom
    if (!press.held) {
      // Mostly up or down: the page scrolls, the hand stays.
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        release()
        return
      }
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return
      press.held = true
      press.slack = dx
      press.lastX = event.clientX
      press.lastTime = event.timeStamp
      element.setPointerCapture(press.id)
      if (!press.quiet) element.setAttribute('data-drag', '')
      element.removeAttribute('data-turn')
      element.removeAttribute('data-snap')
    }
    press.shown = dx - press.slack
    const dt = event.timeStamp - press.lastTime
    if (dt > 0) {
      const now = (event.clientX - press.lastX) / press.zoom / dt
      press.speed = press.speed * 0.6 + now * 0.4
      press.lastX = event.clientX
      press.lastTime = event.timeStamp
    }
    if (!frame) frame = requestAnimationFrame(write)
  }

  const onUp = (event: PointerEvent) => {
    if (!press || event.pointerId !== press.id) return
    const { held, shown, speed } = press
    const element = stage.value
    const width = element?.querySelector<HTMLElement>('.shot[data-slot="front"]')?.offsetWidth ?? 150
    release()
    if (!held) return
    swallow = true
    window.clearTimeout(swallowTimer)
    swallowTimer = window.setTimeout(() => { swallow = false }, 400)
    const flick = Math.abs(speed) > 0.45 && Math.abs(shown) > 16 && Math.sign(speed) === Math.sign(shown)
    if (Math.abs(shown) > width / 3 || flick) turn(shown < 0 ? 1 : -1)
  }
  const onCancel = (event: PointerEvent) => {
    if (press && event.pointerId === press.id) release()
  }

  const onDown = (event: PointerEvent) => {
    const element = stage.value
    if (!element || !enabled() || !event.isPrimary || event.button !== 0) return
    const card = (event.target as Element).closest('.shot')
    if (!card || card.getAttribute('aria-hidden') === 'true') return
    if (press) release()
    wake()
    swallow = false
    press = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      // `.wrap` is enlarged on very large screens; pointer travel is not.
      zoom: (element as HTMLElement & { currentCSSZoom?: number }).currentCSSZoom ?? 1,
      held: false,
      quiet: prefersReducedMotion(),
      slack: 0,
      shown: 0,
      speed: 0,
      lastX: event.clientX,
      lastTime: event.timeStamp,
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    window.addEventListener('pointercancel', onCancel, { passive: true })
  }

  const onClick = (event: MouseEvent) => {
    // Enter or Space on a card is a click too (`detail` 0): never that one.
    if (!swallow || event.detail === 0) return
    swallow = false
    event.preventDefault()
    event.stopImmediatePropagation()
  }

  /* ---------- Keyboard ---------- */
  const onKey = (event: KeyboardEvent) => {
    if (!enabled() || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    if (!(event.target as Element).closest('.shot')) return
    event.preventDefault()
    turn(event.key === 'ArrowRight' ? 1 : -1)
    // Focus follows the card that came forward.
    void nextTick(() => stage.value?.querySelector<HTMLElement>('.shot[data-slot="front"]')?.focus({ preventScroll: true }))
  }

  /* ---------- Mouse: the hand sways towards the pointer ---------- */
  const sway = createSpring((value: number) => stage.value?.style.setProperty('--lean', value.toFixed(3)), { stiffness: 120, damping: 18 })
  const onHover = (event: PointerEvent) => {
    const element = stage.value
    if (!element || event.pointerType !== 'mouse' || press?.held) return
    const box = element.getBoundingClientRect()
    sway.set(Math.max(-1, Math.min(1, ((event.clientX - box.left) / box.width) * 2 - 1)))
  }
  const onEnter = () => wake()
  const onLeave = () => sway.set(0)

  onMounted(() => {
    const element = stage.value
    if (!element || !enabled()) return
    element.addEventListener('pointerdown', onDown, { passive: true })
    element.addEventListener('click', onClick, true)
    element.addEventListener('keydown', onKey)
    element.addEventListener('focusin', onEnter, { passive: true })
    if (hasFinePointer() && !prefersReducedMotion()) {
      element.addEventListener('pointerenter', onEnter, { passive: true })
      element.addEventListener('pointermove', onHover, { passive: true })
      element.addEventListener('pointerleave', onLeave, { passive: true })
    }
  })
  onBeforeUnmount(() => {
    release()
    sway.stop()
    cancelAnimationFrame(snapFrame)
    window.clearTimeout(swallowTimer)
    window.clearTimeout(turnTimer)
    const element = stage.value
    if (!element) return
    element.removeEventListener('pointerdown', onDown)
    element.removeEventListener('click', onClick, true)
    element.removeEventListener('keydown', onKey)
    element.removeEventListener('focusin', onEnter)
    element.removeEventListener('pointerenter', onEnter)
    element.removeEventListener('pointermove', onHover)
    element.removeEventListener('pointerleave', onLeave)
  })

  return { front, awake, slot, turn, bring }
}
