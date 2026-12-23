<template>
  <dialog
    ref="dialogRef"
    class="viewer no-print"
    :aria-label="project ? label : undefined"
    @close="finish"
    @cancel.prevent="dismiss"
    @click="onBackdropClick"
  >
    <!-- The dark sheet behind the picture. It fades on its own, so the picture
         can fly in from its place on the page at full strength. -->
    <div ref="veilRef" class="viewer__veil" aria-hidden="true" />
    <div v-if="project && current" class="viewer__inner">
      <div class="viewer__bar">
        <p class="viewer__title"><bdi>{{ project.title }}</bdi></p>
        <p class="viewer__count" aria-live="polite">{{ position }}</p>
        <button
          v-if="zoomable"
          class="viewer__btn"
          type="button"
          :aria-label="zoomed ? bento.work.zoomOut : bento.work.zoomIn"
          :aria-pressed="zoomed"
          @click="zoomed = !zoomed"
        >
          <AppIcon :name="zoomed ? 'zoom-out' : 'zoom'" :size="19" />
        </button>
        <button class="viewer__btn" type="button" autofocus :aria-label="uiCopy.gallery.close" @click="dismiss">
          <AppIcon name="close" :size="19" :stroke-width="2.2" />
        </button>
      </div>
      <div class="viewer__stage">
        <button
          v-if="total > 1"
          class="viewer__btn viewer__nav viewer__nav--prev"
          type="button"
          :aria-label="uiCopy.gallery.previous"
          @click="go(-1)"
        >
          <AppIcon name="chevron-left" :size="21" :stroke-width="2.2" />
        </button>
        <figure
          ref="figureRef"
          class="viewer__figure"
          :class="{ 'is-zoomed': zoomed && zoomable }"
          @pointerdown="onSwipeStart"
        >
          <!-- One picture element for the whole visit: moving on changes what
               it shows, between a slide out and a slide in. -->
          <img
            ref="imageRef"
            :class="{ 'is-phone': current.frame === 'phone' }"
            :src="current.src"
            :alt="current.alt"
            :width="current.width"
            :height="current.height"
            draggable="false"
          >
        </figure>
        <button
          v-if="total > 1"
          class="viewer__btn viewer__nav viewer__nav--next"
          type="button"
          :aria-label="uiCopy.gallery.next"
          @click="go(1)"
        >
          <AppIcon name="chevron-right" :size="21" :stroke-width="2.2" />
        </button>
      </div>
      <!-- Shown for sighted readers; the image carries the same description. -->
      <p class="viewer__caption" aria-hidden="true">
        <strong v-if="current.caption">{{ current.caption }}</strong>
        <template v-if="current.caption"> · </template>{{ current.alt }}
      </p>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import { prefersReducedMotion } from '~/composables/useMotion'
import { getBentoCopy } from '~/data/bento'
import type { Project } from '~/types/cv'

/* Full-screen screenshot viewer on the native <dialog>: focus is trapped and
 * returned by the browser, and the arrow keys or a sideways swipe move
 * between images. A capture that is wider than the screen can be enlarged to
 * the full height (button or double tap) and then moved sideways with a
 * finger or the scroll bar.
 *
 * How it moves (all of it off under reduced motion, where everything is
 * instant):
 *   open    the picture that was tapped grows from its place in the tile to
 *           its place here; the backdrop fades on its own; the bar, arrows
 *           and caption follow (stylesheet, `data-phase="in"`)
 *   close   the picture flies back to its thumbnail when that is on screen,
 *           otherwise it shrinks a little and fades
 *   move on the picture leaves towards the side it is pushed to and the next
 *           one comes in from the other
 *   drag    sideways the picture follows the finger or the mouse and turns
 *           the page past 72px or on a flick; downwards it shrinks, the
 *           backdrop clears, and past 120px the viewer closes
 * Flights are `transform` animations; slides and dragging use `translate`
 * and `scale`, so one can start while the other is still running. */
const { uiCopy, activeLanguage } = useCvData()
const bento = computed(() => getBentoCopy(activeLanguage.value))
const { project, index, settled, close, step } = useScreenshotViewer()
const dialogRef = ref<HTMLDialogElement | null>(null)
const veilRef = ref<HTMLElement | null>(null)
const imageRef = ref<HTMLImageElement | null>(null)

const total = computed(() => project.value?.images?.length ?? 0)
const current = computed(() => project.value?.images?.[index.value] ?? null)
const label = computed(() => uiCopy.value.gallery.label.replace('{title}', project.value?.title ?? ''))
const position = computed(() =>
  uiCopy.value.gallery.position.replace('{i}', String(index.value + 1)).replace('{n}', String(total.value)),
)

/* Zoom. Worth offering only where the capture, shown at the full height of
 * the stage, would be clearly wider than the stage (a desktop capture on a
 * phone held upright). */
const figureRef = ref<HTMLElement | null>(null)
const zoomed = ref(false)
const stageShape = ref(0)
const measure = () => {
  const box = figureRef.value?.getBoundingClientRect()
  stageShape.value = box && box.height > 0 ? box.width / box.height : 0
}
const zoomable = computed(() => {
  const image = current.value
  return Boolean(image && stageShape.value > 0 && image.width / image.height > stageShape.value * 1.25)
})
// An enlarged capture starts at its middle.
watch(
  () => zoomed.value && zoomable.value,
  (on: boolean) => {
    if (!on) return
    void nextTick(() => {
      const figure = figureRef.value
      if (figure) figure.scrollLeft = (figure.scrollWidth - figure.clientWidth) / 2
    })
  },
)

/* ---------- Motion ---------- */
const SETTLE = 'cubic-bezier(0.2, 0.8, 0.2, 1)'
const still = () => prefersReducedMotion() || typeof Element.prototype.animate !== 'function'

let phase: 'closed' | 'open' | 'closing' = 'closed'
// The picture on its way in from the tile; it can turn back.
let flight: Animation | null = null
// The thumbnail whose picture is here for now (its frame stays in the tile).
let lifted: HTMLElement | null = null
let liftTimer = 0

/* The picture of the current screenshot in its product tile, when it is
 * drawn there and on screen. */
const thumbFor = (src: string | undefined): HTMLImageElement | null => {
  if (!src) return null
  const slug = project.value?.slug
  const scope: ParentNode = (slug ? document.getElementById(`work-${slug}`) : null) ?? document
  for (const shot of scope.querySelectorAll<HTMLElement>('.shot[data-shot]')) {
    if (shot.dataset.shot !== src || shot.getAttribute('aria-hidden') === 'true') continue
    const image = shot.querySelector('img')
    const box = image?.getBoundingClientRect()
    // Not drawn (the other theme's capture, or left out at this width), or off screen.
    if (!image || !box || !box.width || !box.height) continue
    if (box.bottom < 8 || box.right < 8 || box.top > window.innerHeight - 8 || box.left > window.innerWidth - 8) continue
    return image
  }
  return null
}
const lift = (image: HTMLImageElement | null) => {
  window.clearTimeout(liftTimer)
  const shot = image?.closest<HTMLElement>('.shot') ?? null
  if (shot === lifted) return
  lifted?.removeAttribute('data-lifted')
  lifted = shot
  shot?.setAttribute('data-lifted', '')
}
/* How far a thumbnail is turned: the fanned phones and the slides are tilted. */
const turnOf = (element: Element): number => {
  let angle = 0
  for (let node: Element | null = element; node && !node.classList.contains('prod__shots'); node = node.parentElement) {
    const value = getComputedStyle(node).rotate
    if (value && value !== 'none') angle += Number.parseFloat(value) || 0
  }
  return angle
}
/* The transform that puts the viewer's picture exactly over its thumbnail.
 * `cut` says the thumbnail is clipped by its tile: the picture then
 * cross-fades over the first steps instead of appearing whole at once. */
const pathTo = (thumb: HTMLImageElement, image: HTMLElement): { transform: string; cut: boolean } | null => {
  const here = image.getBoundingClientRect()
  const there = thumb.getBoundingClientRect()
  if (!here.width || !here.height) return null
  const angle = turnOf(thumb)
  const turn = (angle * Math.PI) / 180
  // The thumbnail's own width, worked back from the box around it once turned.
  const width = there.width / (Math.abs(Math.cos(turn)) + (Math.abs(Math.sin(turn)) * here.height) / here.width)
  const x = there.left + there.width / 2 - (here.left + here.width / 2)
  const y = there.top + there.height / 2 - (here.top + here.height / 2)
  const tile = thumb.closest('.prod')?.getBoundingClientRect()
  const cut = Boolean(
    tile && (there.left < tile.left - 2 || there.right > tile.right + 2 || there.top < tile.top - 2 || there.bottom > tile.bottom + 2),
  )
  return {
    transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${angle.toFixed(2)}deg) scale(${(width / here.width).toFixed(4)})`,
    cut,
  }
}

const enter = () => {
  const dialog = dialogRef.value
  const image = imageRef.value
  const veil = veilRef.value
  phase = 'open'
  const thumb = thumbFor(current.value?.src)
  if (!dialog || !image || !veil || still()) {
    lift(thumb)
    settled.value = true
    return
  }
  dialog.setAttribute('data-phase', 'in')
  veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' })
  const path = thumb ? pathTo(thumb, image) : null
  // A shorter trip on a phone.
  const duration = window.matchMedia('(max-width: 720px)').matches ? 420 : 520
  let run: Animation
  if (path?.cut) {
    run = image.animate(
      [{ transform: path.transform, opacity: 0, easing: SETTLE }, { opacity: 1, offset: 0.2 }, { transform: 'none', opacity: 1 }],
      { duration, fill: 'backwards' },
    )
    liftTimer = window.setTimeout(() => lift(thumb), duration * 0.2)
  } else if (path) {
    run = image.animate([{ transform: path.transform }, { transform: 'none' }], { duration, easing: SETTLE, fill: 'backwards' })
    lift(thumb)
  } else {
    run = image.animate([{ opacity: 0, transform: 'scale(0.92)' }, { opacity: 1, transform: 'none' }], {
      duration: 320,
      easing: SETTLE,
      fill: 'backwards',
    })
  }
  flight = run
  const landed = () => {
    if (flight !== run) return
    flight = null
    if (phase === 'open') settled.value = true
  }
  run.finished.then(landed, landed)
}

/* Everything back to rest, and the dialog shut. Also runs when the browser
 * closes the dialog by itself. */
const finish = () => {
  if (phase === 'closed' && !project.value) return
  phase = 'closed'
  flight = null
  leaving = false
  queued = 0
  dropDrag()
  lift(null)
  const dialog = dialogRef.value
  if (dialog?.open) dialog.close()
  dialog?.removeAttribute('data-phase')
  dialog?.removeAttribute('data-pulling')
  const veil = veilRef.value
  if (veil) {
    veil.getAnimations?.().forEach((run: Animation) => run.cancel())
    veil.style.opacity = ''
  }
  listen(false)
  close()
}

/* Close, with the way out: the button, the backdrop, Escape and a pull down. */
const dismiss = async () => {
  const dialog = dialogRef.value
  const image = imageRef.value
  const veil = veilRef.value
  if (phase === 'closing') return
  if (!dialog?.open || !image || !veil || still()) {
    finish()
    return
  }
  phase = 'closing'
  dialog.setAttribute('data-phase', 'out')
  dialog.removeAttribute('data-pulling')
  const runs: Animation[] = []
  const dim = getComputedStyle(veil).opacity
  veil.style.opacity = ''
  runs.push(veil.animate([{ opacity: dim }, { opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' }))

  if (flight?.playState === 'running') {
    // Still on its way in: it turns back to where it came from.
    flight.updatePlaybackRate(-1.2)
    runs.push(flight)
  } else {
    // Where a pull down left it.
    const from = { translate: image.style.translate || '0px 0px', scale: image.style.scale || '1' }
    image.style.translate = ''
    image.style.scale = ''
    image.getAnimations().forEach((run: Animation) => run.cancel())
    const thumb = zoomed.value ? null : thumbFor(current.value?.src)
    const path = thumb ? pathTo(thumb, image) : null
    if (path?.cut) {
      runs.push(
        image.animate(
          [
            { transform: 'none', ...from, opacity: 1, easing: SETTLE },
            { opacity: 1, offset: 0.7 },
            { transform: path.transform, translate: '0px 0px', scale: '1', opacity: 0 },
          ],
          { duration: 380, fill: 'forwards' },
        ),
      )
      liftTimer = window.setTimeout(() => lift(null), 380 * 0.7)
    } else if (path) {
      lift(thumb)
      runs.push(
        image.animate([{ transform: 'none', ...from }, { transform: path.transform, translate: '0px 0px', scale: '1' }], {
          duration: 380,
          easing: SETTLE,
          fill: 'forwards',
        }),
      )
    } else {
      runs.push(
        image.animate([{ transform: 'none', ...from, opacity: 1 }, { transform: 'scale(0.92)', ...from, opacity: 0 }], {
          duration: 220,
          easing: 'ease-in',
          fill: 'forwards',
        }),
      )
    }
  }
  await Promise.all(runs.map((run: Animation) => run.finished)).catch(() => {})
  if (phase === 'closing') finish()
}

/* Next or previous. `carry` is where a swipe left the picture. Presses that
 * arrive while it is leaving are added up, so quick taps skip ahead. */
let leaving = false
let queued = 0
const go = async (delta: number, carry = 0) => {
  if (phase !== 'open' || total.value < 2) return
  const image = imageRef.value
  if (!image || still()) {
    step(delta)
    return
  }
  if (leaving) {
    queued += delta
    return
  }
  leaving = true
  const way = delta > 0 ? 1 : -1
  image.style.translate = ''
  const out = image.animate(
    [
      { translate: `${carry.toFixed(1)}px 0px`, opacity: 1 },
      { translate: `${(carry - way * 32).toFixed(1)}px 0px`, opacity: 0 },
    ],
    { duration: 180, easing: 'ease-in', fill: 'forwards' },
  )
  await out.finished.catch(() => {})
  if (phase !== 'open') return
  const turns = delta + queued
  queued = 0
  step(turns)
  await nextTick()
  const next = imageRef.value
  // The neighbours are loaded ahead; a jump further away may need a moment.
  if (next) await Promise.race([next.decode().catch(() => {}), new Promise((resolve: (value: unknown) => void) => window.setTimeout(resolve, 800))])
  leaving = false
  out.cancel()
  if (!next || phase !== 'open') return
  const from = turns === 0 ? -way : turns > 0 ? 1 : -1
  next.animate(
    [
      { translate: `${from * 48}px 0px`, opacity: 0 },
      { translate: '0px 0px', opacity: 1 },
    ],
    { duration: 320, easing: SETTLE },
  )
  if (queued) {
    const more = queued
    queued = 0
    void go(more)
  }
}

// A click on the dark area around the image closes the viewer.
let swallowClick = false
let swallowTimer = 0
const onBackdropClick = (event: MouseEvent) => {
  // The click that ends a drag with the mouse is not a click on the backdrop.
  if (swallowClick) {
    swallowClick = false
    return
  }
  const target = event.target as HTMLElement
  if (zoomed.value && target.classList.contains('viewer__figure')) return
  if (
    target === dialogRef.value ||
    target.classList.contains('viewer__figure') ||
    target.classList.contains('viewer__stage') ||
    target.classList.contains('viewer__veil')
  ) {
    void dismiss()
  }
}

// Arrow keys work wherever focus is while the viewer is open.
const onKey = (event: KeyboardEvent) => {
  if (!project.value || event.altKey || event.ctrlKey || event.metaKey) return
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    void go(-1)
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    void go(1)
  }
}

/* ---------- Dragging the picture: finger or mouse ---------- */
interface Drag {
  id: number
  x: number
  y: number
  /** Not decided yet, sideways (turn the page), down (close), or nothing to follow. */
  mode: '' | 'x' | 'y' | 'off'
  slackX: number
  slackY: number
  /** Sideways travel as drawn, and whether it pulls against the end of the set. */
  shown: number
  atEnd: boolean
  /** Downward travel, and the sideways drift that goes with it. */
  pull: number
  drift: number
  speedX: number
  speedY: number
  lastX: number
  lastY: number
  lastTime: number
}
let drag: Drag | null = null
let dragFrame = 0

const paintDrag = () => {
  dragFrame = 0
  const image = imageRef.value
  if (!drag || !image) return
  if (drag.mode === 'x') {
    image.style.translate = `${drag.shown.toFixed(1)}px 0px`
  } else if (drag.mode === 'y') {
    image.style.translate = `${drag.drift.toFixed(1)}px ${drag.pull.toFixed(1)}px`
    image.style.scale = Math.max(0.6, 1 - drag.pull / 900).toFixed(3)
    if (veilRef.value) veilRef.value.style.opacity = Math.max(0.3, 1 - drag.pull / 560).toFixed(3)
  }
}
const onSwipeMove = (event: PointerEvent) => {
  if (!drag || event.pointerId !== drag.id) return
  const dx = event.clientX - drag.x
  const dy = event.clientY - drag.y
  if (!drag.mode) {
    if (Math.hypot(dx, dy) < 8) return
    // While enlarged a sideways drag moves the capture; with reduced motion
    // nothing follows the finger and the release decides.
    if (zoomed.value || still() || phase !== 'open') drag.mode = 'off'
    else if (Math.abs(dx) > Math.abs(dy)) drag.mode = 'x'
    else drag.mode = dy > 0 ? 'y' : 'off'
    if (drag.mode === 'off') return
    drag.slackX = dx
    drag.slackY = dy
    drag.lastX = event.clientX
    drag.lastY = event.clientY
    drag.lastTime = event.timeStamp
    figureRef.value?.setPointerCapture(drag.id)
    if (drag.mode === 'y') dialogRef.value?.setAttribute('data-pulling', '')
  }
  if (drag.mode === 'off') return
  const dt = event.timeStamp - drag.lastTime
  if (dt > 0) {
    drag.speedX = drag.speedX * 0.6 + ((event.clientX - drag.lastX) / dt) * 0.4
    drag.speedY = drag.speedY * 0.6 + ((event.clientY - drag.lastY) / dt) * 0.4
    drag.lastX = event.clientX
    drag.lastY = event.clientY
    drag.lastTime = event.timeStamp
  }
  if (drag.mode === 'x') {
    const travel = dx - drag.slackX
    // Nothing beyond the first and the last: the picture resists.
    drag.atEnd = total.value < 2 || (travel > 0 && index.value === 0) || (travel < 0 && index.value === total.value - 1)
    drag.shown = drag.atEnd ? travel * 0.3 : travel
  } else {
    drag.pull = Math.max(0, dy - drag.slackY)
    drag.drift = (dx - drag.slackX) * 0.5
  }
  if (!dragFrame) dragFrame = requestAnimationFrame(paintDrag)
}
const dropDrag = () => {
  if (!import.meta.client) return
  window.removeEventListener('pointermove', onSwipeMove)
  window.removeEventListener('pointerup', onSwipeEnd)
  window.removeEventListener('pointercancel', onSwipeCancel)
  cancelAnimationFrame(dragFrame)
  dragFrame = 0
  const figure = figureRef.value
  if (drag && figure?.hasPointerCapture(drag.id)) figure.releasePointerCapture(drag.id)
  drag = null
}
/* Back to rest from wherever a drag left the picture and the backdrop. */
const settleBack = () => {
  const image = imageRef.value
  const veil = veilRef.value
  dialogRef.value?.removeAttribute('data-pulling')
  if (image && (image.style.translate || image.style.scale)) {
    const from = { translate: image.style.translate || '0px 0px', scale: image.style.scale || '1' }
    image.style.translate = ''
    image.style.scale = ''
    if (!still()) image.animate([from, { translate: '0px 0px', scale: '1' }], { duration: 320, easing: SETTLE })
  }
  if (veil?.style.opacity) {
    const dim = veil.style.opacity
    veil.style.opacity = ''
    if (!still()) veil.animate([{ opacity: dim }, { opacity: 1 }], { duration: 240, easing: 'ease-out' })
  }
}
const onSwipeCancel = (event: PointerEvent) => {
  if (!drag || event.pointerId !== drag.id) return
  dropDrag()
  settleBack()
}
const swallowNextClick = () => {
  swallowClick = true
  window.clearTimeout(swallowTimer)
  swallowTimer = window.setTimeout(() => { swallowClick = false }, 400)
}

const onSwipeStart = (event: PointerEvent) => {
  if (!event.isPrimary || event.button !== 0) return
  dropDrag()
  swallowClick = false
  drag = {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    mode: '',
    slackX: 0,
    slackY: 0,
    shown: 0,
    atEnd: false,
    pull: 0,
    drift: 0,
    speedX: 0,
    speedY: 0,
    lastX: event.clientX,
    lastY: event.clientY,
    lastTime: event.timeStamp,
  }
  window.addEventListener('pointermove', onSwipeMove, { passive: true })
  window.addEventListener('pointerup', onSwipeEnd, { passive: true })
  window.addEventListener('pointercancel', onSwipeCancel, { passive: true })
}
let lastTap = { time: 0, x: 0, y: 0 }
const onSwipeEnd = (event: PointerEvent) => {
  if (!drag || event.pointerId !== drag.id) return
  const ended = drag
  dropDrag()

  if (ended.mode === 'x') {
    swallowNextClick()
    const flick = Math.abs(ended.speedX) > 0.5 && Math.abs(ended.shown) > 24 && Math.sign(ended.speedX) === Math.sign(ended.shown)
    if (!ended.atEnd && (Math.abs(ended.shown) > 72 || flick)) void go(ended.shown < 0 ? 1 : -1, ended.shown)
    else settleBack()
    return
  }
  if (ended.mode === 'y') {
    swallowNextClick()
    if (ended.pull > 120 || (ended.speedY > 0.6 && ended.pull > 30)) void dismiss()
    else settleBack()
    return
  }

  const dx = event.clientX - ended.x
  const dy = event.clientY - ended.y
  if (ended.mode === 'off') {
    // Reduced motion: the same gestures, read once at the end.
    if (!still() || zoomed.value) return
    swallowNextClick()
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (total.value > 1) step(dx < 0 ? 1 : -1)
    } else if (dy > 120 && dy > Math.abs(dx) * 1.5) {
      finish()
    }
    return
  }
  // Two quick taps (or clicks) on the capture switch the zoom.
  if ((event.target as HTMLElement).tagName === 'IMG' && zoomable.value) {
    const now = event.timeStamp
    const near = Math.abs(event.clientX - lastTap.x) < 30 && Math.abs(event.clientY - lastTap.y) < 30
    if (now - lastTap.time < 320 && near) {
      zoomed.value = !zoomed.value
      lastTap = { time: 0, x: 0, y: 0 }
      return
    }
    lastTap = { time: now, x: event.clientX, y: event.clientY }
  }
}

// Load the neighbours so moving on is instant.
watch([project, index], () => {
  zoomed.value = false
  if (import.meta.client) void nextTick(measure)
  const images = project.value?.images ?? []
  if (!import.meta.client || images.length < 2) return
  for (const offset of [1, -1]) {
    const neighbour = images[(index.value + offset + images.length) % images.length]
    if (neighbour) new Image().src = neighbour.src
  }
})
/* The thumbnail of the picture on show gives its place up for the visit, so
 * the way back ends on an empty frame. After the page has caught up: a hand
 * of cards brings the picture's card to the front first. */
watch(
  [index, settled],
  () => {
    if (phase === 'open' && !flight) lift(thumbFor(current.value?.src))
  },
  { flush: 'post' },
)

const listen = (on: boolean) => {
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('resize', measure)
  if (on) {
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', measure, { passive: true })
  }
}
/* Opens once the picture is in the page, so the dialog finds its close button
 * to focus, and the flight can be measured at once. */
watch(
  project,
  (value: Project | null) => {
    const dialog = dialogRef.value
    if (!dialog) return
    if (value && !dialog.open) {
      dialog.showModal()
      listen(true)
      measure()
      enter()
    } else if (!value) {
      finish()
    }
  },
  { flush: 'post' },
)

onBeforeUnmount(() => {
  if (!import.meta.client) return
  listen(false)
  dropDrag()
  lift(null)
  window.clearTimeout(swallowTimer)
})
</script>
