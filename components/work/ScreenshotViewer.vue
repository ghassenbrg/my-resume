<template>
  <dialog
    ref="dialogRef"
    class="lightbox no-print"
    :aria-label="project ? label : undefined"
    @close="close"
    @click="onBackdropClick"
    @keydown.left.prevent="step(-1)"
    @keydown.right.prevent="step(1)"
  >
    <div v-if="project && current" class="lightbox__inner">
      <div class="lightbox__bar">
        <p class="lightbox__title">{{ project.title }}</p>
        <p class="lightbox__count" aria-live="polite">{{ position }}</p>
        <button class="icon-button lightbox__close" type="button" :aria-label="uiCopy.gallery.close" @click="close">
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
        <figure class="lightbox__figure">
          <img
            :key="current.src"
            :class="{ 'is-phone': current.frame === 'phone' }"
            :src="current.src"
            :alt="current.alt"
            :width="current.width"
            :height="current.height"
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
      <p class="lightbox__caption">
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
 * focus is trapped and returned by the browser, arrows move between images. */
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

watch(project, (value: Project | null) => {
  const dialog = dialogRef.value
  if (!dialog) {
    return
  }
  if (value && !dialog.open) {
    dialog.showModal()
  } else if (!value && dialog.open) {
    dialog.close()
  }
})
</script>
