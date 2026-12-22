<template>
  <article
    :id="project.slug ? `work-${project.slug}` : undefined"
    class="work reveal"
    :data-size="compact ? 'compact' : undefined"
    :data-live="running ? '' : undefined"
    :style="project.accent ? { '--tint': project.accent } : undefined"
  >
    <header class="work__head">
      <img v-if="project.icon" class="work__icon" :src="project.icon" alt="" width="52" height="52" loading="lazy">
      <div>
        <h3 class="work__title">{{ project.title }}</h3>
        <p v-if="project.status" class="badge">{{ project.status }}</p>
      </div>
    </header>

    <div v-if="images.length" class="work__media">
      <div class="work__media-inner">
        <ProjectStage
          ref="stageRef"
          data-fx="tilt"
          :images="images"
          :composition="composition"
          :shown="shown"
          :focus="focus"
          :open-label="openLabel"
          @open="openViewer(active)"
          @step="stepBy"
        />

        <div class="deck">
          <!-- Wide cards: thumbnails choose the capture; the one in focus shows the time left. -->
          <div v-if="images.length > 1" class="thumbs" role="group" :aria-label="galleryLabel">
            <button
              v-for="(image, imageIndex) in images"
              :key="image.src"
              class="thumb"
              :class="{ 'is-current': imageIndex === active, 'is-shown': shown.includes(imageIndex) }"
              type="button"
              :aria-label="thumbLabel(image, imageIndex)"
              :aria-current="imageIndex === active ? 'true' : undefined"
              @click="pick(imageIndex)"
            >
              <img :src="image.src" alt="" :width="image.width" :height="image.height" loading="lazy" decoding="async">
              <span v-if="running && imageIndex === active" :key="tick" class="thumb__bar" aria-hidden="true"></span>
            </button>
          </div>
          <!-- Narrow cards: a swipe changes the capture; this line only shows where it is. -->
          <span v-if="images.length > 1" class="deck__segments" aria-hidden="true">
            <i v-for="(image, imageIndex) in images" :key="image.src" :class="{ 'is-current': imageIndex === active }">
              <b v-if="running && imageIndex === active" :key="tick"></b>
            </i>
          </span>

          <div class="deck__row">
            <span v-if="images.length > 1" class="deck__toggle-slot">
              <button
                v-if="ready"
                class="deck__toggle"
                type="button"
                :aria-label="enabled ? fx.pause : fx.play"
                :title="enabled ? fx.pause : fx.play"
                @click="toggle"
              >
                <svg v-if="enabled" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                  <rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
                  <rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
                </svg>
                <svg v-else viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                  <path d="M4.5 2.6v10.8a.6.6 0 0 0 .92.5l8.3-5.4a.6.6 0 0 0 0-1L5.42 2.1a.6.6 0 0 0-.92.5Z" fill="currentColor" />
                </svg>
              </button>
            </span>
            <p class="deck__where">
              <bdi v-if="images.length > 1" class="deck__position">{{ position }}</bdi>
              <span v-if="current?.caption" class="deck__caption">{{ current.caption }}</span>
            </p>
            <button class="thumbs__count" type="button" :title="openLabel" @click="openViewer(active)">
              <AppIcon name="images" :size="15" />
              <span class="thumbs__count-label">{{ openLabel }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <p v-if="project.summary" class="work__summary">{{ project.summary }}</p>

    <dl class="work__meta">
      <div>
        <dt>{{ uiCopy.meta.role }}</dt>
        <dd><bdi>{{ project.role }}</bdi><template v-if="project.period"> · <bdi>{{ project.period }}</bdi></template></dd>
      </div>
      <div v-if="project.platforms">
        <dt>{{ uiCopy.meta.platforms }}</dt>
        <dd>{{ project.platforms }}</dd>
      </div>
    </dl>

    <div class="work__detail">
      <ul class="bullets">
        <li v-for="outcome in project.outcomes" :key="outcome">{{ outcome }}</li>
      </ul>

      <!-- Plain text: on this site a pill means "you can press this". -->
      <ul class="stack" :aria-label="uiCopy.sections.technologies">
        <li v-for="technology in project.technologies" :key="technology">{{ technology }}</li>
      </ul>
    </div>

    <div v-if="links.length || offersSubtitles" class="work__links">
      <a
        v-for="(link, linkIndex) in links"
        :key="link.url"
        class="button button--sm"
        :class="linkIndex === 0 ? 'button--primary' : 'button--secondary'"
        :href="link.url"
        target="_blank"
        rel="noopener noreferrer"
        @click="trackFollowUpClick(`${project.title}: ${link.label}`, link.url)"
      >
        <AppIcon v-if="link.icon" :name="link.icon" :size="15" />
        {{ link.label }}
        <AppIcon v-if="!link.icon" name="arrow-ur" :size="14" />
      </a>
      <!-- SubMate shows what it does: it subtitles this very page. -->
      <button
        v-if="offersSubtitles"
        class="work__cc no-print"
        type="button"
        :aria-pressed="subtitles"
        @click="toggleSubtitles()"
      >
        <span class="work__cc-mark" aria-hidden="true">CC</span>
        {{ voice.subs.toggle }}
      </button>
    </div>
  </article>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import ProjectStage from '~/components/work/ProjectStage.vue'
import { getVoiceCopy } from '~/data/fx/voice'
import { getWorkFxCopy } from '~/data/fx/work'
import type { Project, ProjectImage } from '~/types/cv'
import { composeStage, initialSlotImages, registerLiveStage, slotOfImage, whenImageReady } from '~/utils/projectMedia'
import type { LiveStageHandle } from '~/utils/projectMedia'

/* Case-study card for one personal product: its name, its screenshots in a
 * lit window (they change by themselves while the card is the one in view),
 * then what it is, my role, what I built, the stack and where to find it.
 * The parts are direct children so that each screen size can arrange them
 * (see "Cards" in fx-work.css). */
const props = defineProps<{
  project: Project
  /** One of the smaller cards that share a row on wide screens. */
  compact?: boolean
}>()

const { uiCopy, activeLanguage, availableLanguages } = useCvData()
const { enabled: subtitles, toggle: toggleSubtitles } = useFxSubtitles()
const { trackFollowUpClick } = useAnalytics()
const { open } = useScreenshotViewer()

const fx = computed(() => getWorkFxCopy(activeLanguage.value))
const voice = computed(() => getVoiceCopy(activeLanguage.value))
// "Subtitles by SubMate": offered on that product's card, where there is another language to show.
const offersSubtitles = computed(() => props.project.slug === 'submate' && availableLanguages.value.length > 1)
const images = computed((): ProjectImage[] => props.project.images ?? [])
const composition = computed(() => composeStage(images.value))
const openLabel = computed(() => uiCopy.value.gallery.open.replace('{n}', String(images.value.length)))
const galleryLabel = computed(() => uiCopy.value.gallery.label.replace('{title}', props.project.title))

const links = computed(() => [
  ...(props.project.link
    ? [{ url: props.project.link, label: props.project.linkLabel ?? uiCopy.value.actions.viewProject, icon: '' }]
    : []),
  ...(props.project.repo ? [{ url: props.project.repo, label: uiCopy.value.actions.sourceCode, icon: 'github' }] : []),
  ...(props.project.extraLinks ?? []).map((link) => ({ ...link, icon: '' })),
])

/* What the stage shows: the capture in focus and the capture in each slot. */
const active = ref<number>(composition.value.start)
const shown = ref<number[]>(initialSlotImages(composition.value))
const focus = computed(() => slotOfImage(composition.value, active.value))
const current = computed((): ProjectImage | undefined => images.value[active.value])
const position = computed(() =>
  fx.value.position.replace('{i}', String(active.value + 1)).replace('{n}', String(images.value.length)),
)
const thumbLabel = (image: ProjectImage, index: number) =>
  fx.value.show
    .replace('{i}', String(index + 1))
    .replace('{n}', String(images.value.length))
    .replace('{caption}', image.caption ?? image.alt)

const openViewer = (at: number) => open(props.project, at)

// The newest request wins if captures are asked for faster than they load.
let request = 0
const show = async (index: number, immediate = false) => {
  const mine = ++request
  if (immediate) active.value = index
  await whenImageReady(images.value[index].src)
  if (mine !== request) return false
  const next = [...shown.value]
  next[slotOfImage(composition.value, index)] = index
  shown.value = next
  active.value = index
  return true
}

/* Autoplay. The director in utils/projectMedia.ts lets one card run at a time;
 * `enabled` is this card's own switch and `live` says it is the one running. */
const INTERVAL = 3500
const stageRef = ref<{ $el: unknown } | null>(null)
const ready = ref(false)
const enabled = ref(false)
const live = ref(false)
const tick = ref(0)
const running = computed(() => live.value && enabled.value)
let timer = 0
let steps = 0
let handle: LiveStageHandle | null = null

const arm = () => {
  window.clearTimeout(timer)
  if (!live.value) return
  tick.value += 1
  // Fetch the coming capture while the current one is on screen.
  void whenImageReady(images.value[(active.value + 1) % images.value.length].src)
  timer = window.setTimeout(advance, INTERVAL)
}
const advance = async () => {
  await show((active.value + 1) % images.value.length)
  if (!live.value || !enabled.value) return
  steps += 1
  if (steps >= images.value.length) {
    steps = 0
    handle?.lapDone()
  }
  if (live.value) arm()
}
const onLive = (on: boolean) => {
  live.value = on
  if (on) {
    steps = 0
    arm()
  } else {
    window.clearTimeout(timer)
  }
}

const setEnabled = (value: boolean) => {
  enabled.value = value
  if (!value) window.clearTimeout(timer)
  else if (live.value) arm()
  handle?.refresh()
}
const toggle = () => setEnabled(!enabled.value)

// Choosing a capture by hand stops the autoplay of this card until asked again.
const pick = (index: number) => {
  setEnabled(false)
  void show(index, true)
}
const stepBy = (delta: number) => {
  const total = images.value.length
  if (total > 1) pick((active.value + delta + total) % total)
}

onMounted(() => {
  const element = stageRef.value?.$el
  if (!(element instanceof HTMLElement) || images.value.length < 2) return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  enabled.value = !reduced.matches && !connection?.saveData
  ready.value = true
  // Small screens lead with the phone capture: it stays legible at that size.
  if (composition.value.layout === 'duo' && window.matchMedia('(max-width: 699px)').matches) {
    active.value = composition.value.slots[1].images[0]
  }
  handle = registerLiveStage(element, { eligible: () => enabled.value, onLive })
  const onMotionChange = (event: MediaQueryListEvent) => {
    if (event.matches) setEnabled(false)
  }
  reduced.addEventListener('change', onMotionChange)
  onBeforeUnmount(() => reduced.removeEventListener('change', onMotionChange))
})

onBeforeUnmount(() => {
  if (!import.meta.client) return
  window.clearTimeout(timer)
  handle?.unregister()
  handle = null
})
</script>
