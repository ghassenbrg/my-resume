<template>
  <dialog ref="dialogRef" class="viewer no-print" :aria-label="project ? label : undefined" @close="close" @click="onBackdropClick">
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
        <button class="viewer__btn" type="button" autofocus :aria-label="uiCopy.gallery.close" @click="close">
          <AppIcon name="close" :size="19" :stroke-width="2.2" />
        </button>
      </div>
      <div class="viewer__stage">
        <button
          v-if="total > 1"
          class="viewer__btn viewer__nav viewer__nav--prev"
          type="button"
          :aria-label="uiCopy.gallery.previous"
          @click="step(-1)"
        >
          <AppIcon name="chevron-left" :size="21" :stroke-width="2.2" />
        </button>
        <figure
          ref="figureRef"
          class="viewer__figure"
          :class="{ 'is-zoomed': zoomed && zoomable }"
          @pointerdown="onSwipeStart"
          @pointerup="onSwipeEnd"
          @pointercancel="swipeFrom = null"
        >
          <img
            :key="current.src"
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
          @click="step(1)"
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
import { getBentoCopy } from '~/data/bento'
import type { Project } from '~/types/cv'

/* Full-screen screenshot viewer on the native <dialog>: Escape closes it,
 * focus is trapped and returned by the browser, and the arrow keys or a
 * sideways swipe move between images. A capture that is wider than the
 * screen can be enlarged to the full height (button or double tap) and then
 * moved sideways with a finger or the scroll bar. */
const { uiCopy, activeLanguage } = useCvData()
const bento = computed(() => getBentoCopy(activeLanguage.value))
const { project, index, close, step } = useScreenshotViewer()
const dialogRef = ref<HTMLDialogElement | null>(null)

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

// A click on the dark area around the image closes the viewer.
const onBackdropClick = (event: MouseEvent) => {
  const target = event.target as HTMLElement
  if (zoomed.value && target.classList.contains('viewer__figure')) return
  if (target === dialogRef.value || target.classList.contains('viewer__figure') || target.classList.contains('viewer__stage')) {
    close()
  }
}

// Arrow keys work wherever focus is while the viewer is open.
const onKey = (event: KeyboardEvent) => {
  if (!project.value || event.altKey || event.ctrlKey || event.metaKey) return
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    step(-1)
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    step(1)
  }
}

// A sideways swipe of at least 48px moves to the next or previous image.
const swipeFrom = ref<{ x: number; y: number } | null>(null)
const onSwipeStart = (event: PointerEvent) => {
  swipeFrom.value = event.pointerType === 'mouse' ? null : { x: event.clientX, y: event.clientY }
}
let lastTap = { time: 0, x: 0, y: 0 }
const onSwipeEnd = (event: PointerEvent) => {
  const from = swipeFrom.value
  swipeFrom.value = null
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
  // While enlarged, a sideways drag moves the capture instead.
  if (!from || total.value < 2 || zoomed.value) return
  const dx = event.clientX - from.x
  const dy = event.clientY - from.y
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1)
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

const listen = (on: boolean) => {
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('resize', measure)
  if (on) {
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', measure, { passive: true })
  }
}
watch(project, (value: Project | null) => {
  const dialog = dialogRef.value
  if (!dialog) return
  if (value && !dialog.open) {
    dialog.showModal()
    listen(true)
    void nextTick(measure)
  } else if (!value) {
    if (dialog.open) dialog.close()
    listen(false)
  }
})

onBeforeUnmount(() => {
  if (import.meta.client) listen(false)
})
</script>
