<template>
  <!-- The dock is always in the page, so the note is announced when it arrives. -->
  <div class="fx-dock no-print" role="status" aria-live="polite">
    <Transition name="fx-note" @enter="onEnter" @after-leave="onAfterLeave">
      <article
        v-if="entry && view"
        :key="entry.id"
        class="fx-note"
        :style="view.accent ? { '--note-hue': view.accent } : undefined"
        @pointerenter="hold"
        @pointerleave="release"
        @focusin="hold"
        @focusout="release"
      >
        <header class="fx-note__head">
          <img v-if="view.icon" class="fx-note__icon" :src="view.icon" alt="" width="28" height="28" decoding="async">
          <p class="fx-note__app">
            <bdi>{{ view.app }}</bdi><span v-if="view.tag" class="fx-note__tag">{{ view.tag }}</span>
          </p>
          <button class="fx-note__close" type="button" :aria-label="voice.toast.close" @click="dismiss()">
            <AppIcon name="close" :size="14" />
          </button>
        </header>
        <p v-if="view.code" class="fx-note__code"><bdi dir="ltr">{{ view.code }}</bdi></p>
        <p class="fx-note__body">
          <template v-for="(part, index) in view.body" :key="index">
            <bdi v-if="part.code" class="fx-note__num" :dir="part.dir">{{ part.text }}</bdi>
            <template v-else>{{ part.text }}</template>
          </template>
        </p>
        <p v-if="view.actions.length" class="fx-note__actions">
          <template v-for="action in view.actions" :key="action.label">
            <a
              v-if="action.href"
              class="fx-note__action"
              :class="{ 'fx-note__action--primary': action.primary }"
              :href="action.href"
              :download="action.download ? '' : undefined"
              @click="dismiss()"
            >
              <AppIcon v-if="action.download" name="download" :size="14" />
              {{ action.label }}
              <AppIcon v-if="!action.download" name="arrow" :size="14" />
            </a>
            <button v-else class="fx-note__action" type="button" @click="dismiss()">{{ action.label }}</button>
          </template>
        </p>
      </article>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import { getVoiceCopy } from '~/data/fx/voice'
import type { FxToastContent, FxToastEntry } from '~/composables/useFxToast'

/* The note dock: one paper note at the bottom corner. It never takes focus,
 * waits while the pointer or the keyboard is on it, and closes with Escape.
 * While a note is up, its height is published as --fx-note-lift so the
 * back-to-top button and the subtitles move out of its way (fx-voice.css). */
const { activeLanguage } = useCvData()
const { entry, dismiss } = useFxToast()

const voice = computed(() => getVoiceCopy(activeLanguage.value))
const view = computed((): FxToastContent | null => entry.value?.build() ?? null)

let timer = 0
let endsAt = 0
let remaining = 0
let held = false

const arm = (ms: number) => {
  window.clearTimeout(timer)
  remaining = ms
  endsAt = Date.now() + ms
  timer = window.setTimeout(() => dismiss(), ms)
}
const hold = () => {
  if (held || !entry.value) return
  held = true
  window.clearTimeout(timer)
  remaining = Math.max(1200, endsAt - Date.now())
}
const release = () => {
  if (!held) return
  held = false
  if (entry.value) arm(remaining)
}

const onKeydown = (event: KeyboardEvent) => {
  // An open screenshot viewer owns Escape.
  if (event.key === 'Escape' && entry.value && !document.querySelector('dialog[open]')) dismiss()
}

const setLift = (px: number) => {
  const root = document.documentElement
  if (px > 0) root.style.setProperty('--fx-note-lift', `${px}px`)
  else root.style.removeProperty('--fx-note-lift')
}
const onEnter = (element: Element) => {
  setLift((element as HTMLElement).offsetHeight + 12)
}
const onAfterLeave = () => {
  if (!entry.value) setLift(0)
}

watch(
  () => entry.value,
  (next: FxToastEntry | null) => {
    if (!import.meta.client) return
    window.clearTimeout(timer)
    held = false
    if (next) arm(next.duration)
  },
)

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  window.clearTimeout(timer)
  setLift(0)
})
</script>
