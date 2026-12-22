<template>
  <dialog
    ref="dialogRef"
    class="lightbox no-print"
    :aria-label="project ? label : undefined"
    @close="close"
    @click="onBackdropClick"
  >
    <div v-if="project && current" class="lightbox__inner">
      <div class="lightbox__bar">
        <p class="lightbox__title">{{ project.title }}</p>
        <p class="lightbox__count" aria-live="polite">{{ position }}</p>
        <button class="icon-button lightbox__close" type="button" autofocus :aria-label="uiCopy.gallery.close" @click="close">
          <AppIcon name="close" :size="18" />
        </button>
      </div>
      <div class="lightbox__stage">
        <button
          v-if="total > 1"
          class="icon-button lightbox__nav lightbox__nav--prev"
          type="button"
          :aria-label="uiCopy.gallery.previous"
          @click="step(-1)"
        >
          <AppIcon name="chevron-left" :size="20" />
        </button>
        <figure class="lightbox__figure" @pointerdown="onSwipeStart" @pointerup="onSwipeEnd" @pointercancel="swipeFrom = null">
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
          class="icon-button lightbox__nav lightbox__nav--next"
          type="button"
          :aria-label="uiCopy.gallery.next"
          @click="step(1)"
        >
          <AppIcon name="chevron-right" :size="20" />
        </button>
      </div>
      <!-- Shown for sighted readers; the image carries the same description. -->
      <p class="lightbox__caption" aria-hidden="true">
        <strong v-if="current.caption">{{ current.caption }}</strong>
        <template v-if="current.caption"> · </template>{{ current.alt }}
      </p>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import type { Project } from '~/types/cv'

/* Full-screen screenshot viewer on the native <dialog>: Escape closes it,
 * focus is trapped and returned by the browser, and the arrow keys or a
 * sideways swipe move between images. */
const { uiCopy } = useCvData()
const { project, index, close, step } = useScreenshotViewer()
const dialogRef = ref<HTMLDialogElement | null>(null)

const total = computed(() => project.value?.images?.length ?? 0)
const current = computed(() => project.value?.images?.[index.value] ?? null)
const label = computed(() => uiCopy.value.gallery.label.replace('{title}', project.value?.title ?? ''))
const position = computed(() =>
  uiCopy.value.gallery.position.replace('{i}', String(index.value + 1)).replace('{n}', String(total.value)),
)

// A click on the dark area around the image closes the viewer.
const onBackdropClick = (event: MouseEvent) => {
  const target = event.target as HTMLElement
  if (target === dialogRef.value || target.classList.contains('lightbox__figure') || target.classList.contains('lightbox__stage')) {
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
const onSwipeEnd = (event: PointerEvent) => {
  const from = swipeFrom.value
  swipeFrom.value = null
  if (!from || total.value < 2) return
  const dx = event.clientX - from.x
  const dy = event.clientY - from.y
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1)
}

// Load the neighbours so moving on is instant.
watch([project, index], () => {
  const images = project.value?.images ?? []
  if (!import.meta.client || images.length < 2) return
  for (const offset of [1, -1]) {
    const neighbour = images[(index.value + offset + images.length) % images.length]
    if (neighbour) new Image().src = neighbour.src
  }
})

watch(project, (value: Project | null) => {
  const dialog = dialogRef.value
  if (!dialog) {
    return
  }
  if (value && !dialog.open) {
    dialog.showModal()
    window.addEventListener('keydown', onKey)
  } else if (!value && dialog.open) {
    dialog.close()
    window.removeEventListener('keydown', onKey)
  } else if (!value) {
    window.removeEventListener('keydown', onKey)
  }
})

onBeforeUnmount(() => {
  if (import.meta.client) window.removeEventListener('keydown', onKey)
})
</script>
