<template>
  <div class="globe-card" :class="{ 'globe-card--live': live }">
    <figure
      ref="root"
      class="globe"
      :class="{ 'globe--live': live, 'globe--dragging': dragging }"
      aria-hidden="true"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
    >
      <picture v-for="tone in tones" :key="tone" class="globe__poster" :class="`globe__poster--${tone}`">
        <source media="(max-width: 960px)" :srcset="`/globe/poster-wide-${tone}.webp`" width="1120" height="630">
        <img :src="`/globe/poster-tall-${tone}.webp`" alt="" width="860" height="912" loading="lazy" decoding="async">
      </picture>
      <canvas ref="canvas" class="globe__canvas"></canvas>
      <span
        v-for="city in cities"
        :key="city"
        :ref="(element) => setLabel(city, element)"
        class="globe__label"
        :class="{ 'is-selected': selected === city }"
        :data-place="city"
        @click="select(city)"
      >{{ cityName(city) }}</span>
      <span v-if="live && !still" class="globe__hint" :class="{ 'is-used': used }">
        <AppIcon name="rotate" :size="13" />
        {{ uiCopy.hero.dragHint }}
      </span>
    </figure>

    <!-- The same three places as buttons: each turns the globe to that city
         and says when I worked there and for whom. -->
    <div v-if="places.length" class="globe-panel">
      <div class="globe-tabs" role="group" :aria-label="uiCopy.sections.placesTitle">
        <button
          v-for="(item, index) in places"
          :key="item.city"
          class="globe-tab"
          type="button"
          :data-place="item.city"
          :aria-pressed="selected === item.city"
          @click="select(item.city)"
        >
          <span class="globe-tab__index" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
          {{ cityName(item.city) }}
        </button>
      </div>
      <p class="globe-caption" :data-place="shown?.city" aria-live="polite">
        <template v-if="shown">
          <span class="globe-caption__where">
            <AppIcon name="pin" :size="13" />
            {{ shown.location }}
          </span>
          <span class="globe-caption__meta">{{ shown.years }} · {{ shown.employers.join(' · ') }}</span>
          <span v-if="clock" class="globe-caption__time">
            <span class="sr-only">{{ uiCopy.hero.localTime }} </span>{{ clock }}
          </span>
          <a v-if="selected" class="globe-caption__link" :href="`#${shown.anchor}`">
            {{ uiCopy.hero.viewRole }}
            <AppIcon name="arrow-down" :size="13" />
          </a>
        </template>
        <template v-else>
          <span class="globe-caption__where">
            <AppIcon name="pin" :size="13" />
            {{ place }}
          </span>
        </template>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import AppIcon from '~/components/ui/AppIcon.vue'
import type { Place, PlaceCity } from '~/composables/usePlaces'
import type { GlobeHandle, GlobeLabel } from '~/utils/globe/scene'

/* Globe in the hero: Tunis -> Luxembourg -> Fukuoka, with a button per place.
 *
 * The server renders a still picture of the globe. In the browser, once the
 * page has loaded and the card is on screen, three.js is fetched and the live
 * scene fades in over the picture. The picture stays when WebGL is
 * unavailable, when the visitor asked to save data, and in print. With reduced
 * motion the scene is drawn once per selection and does not animate.
 *
 * The picture is decoration. The buttons and the line under them are real
 * content (place, years, employers) and work without the live scene. */
defineProps<{ place: string }>()

const { uiCopy, activeLanguage } = useCvData()
const { theme } = useTheme()
const places = usePlaces()

const cityName = (city: PlaceCity): string => uiCopy.value.hero.cities[city]

const tones = ['light', 'dark'] as const
const cities: PlaceCity[] = ['tunis', 'luxembourg', 'fukuoka']
const ZONES: Record<PlaceCity, string> = {
  tunis: 'Africa/Tunis',
  luxembourg: 'Europe/Luxembourg',
  fukuoka: 'Asia/Tokyo',
}

const root = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const live = ref(false)
const still = ref(false)
const dragging = ref(false)
/* The drag hint leaves once the globe has been turned or a place chosen. */
const used = ref(false)

/* The chosen place; none means the overview, described by the current place. */
const selected = ref<PlaceCity | null>(null)
const shown = computed(
  (): Place | null =>
    places.value.find((item: Place) => item.city === selected.value) ??
    places.value.find((item: Place) => item.current) ??
    null,
)
const select = (city: PlaceCity) => {
  selected.value = selected.value === city ? null : city
  used.value = true
  handle?.focusCity(selected.value)
}

/* Local time in the place shown. Filled in after mount, so the server and the
 * browser render the same first markup. */
const now = ref<Date | null>(null)
const clock = computed(() => {
  if (!now.value || !shown.value) return ''
  const city: PlaceCity = shown.value.city
  const language = activeLanguage.value === 'jp' ? 'ja' : activeLanguage.value
  try {
    return new Intl.DateTimeFormat(language, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: ZONES[city],
      timeZoneName: 'short',
    }).format(now.value)
  } catch {
    return ''
  }
})

const labelElements = new Map<PlaceCity, HTMLElement>()
const setLabel = (city: PlaceCity, element: Element | ComponentPublicInstance | null) => {
  if (element instanceof HTMLElement) labelElements.set(city, element)
  else labelElements.delete(city)
}

let handle: GlobeHandle | null = null
let unmounted = false
const cleanups: (() => void)[] = []

const placeLabels = (labels: GlobeLabel[]) => {
  labels.forEach((label: GlobeLabel) => {
    const element = labelElements.get(label.city)
    if (!element) return
    element.style.transform = `translate(${label.x.toFixed(1)}px, ${label.y.toFixed(1)}px) translate(var(--dx), var(--dy))`
    element.style.opacity = label.visible ? '1' : '0'
    element.style.pointerEvents = label.visible ? 'auto' : 'none'
  })
}

const start = async () => {
  const element = root.value
  const target = canvas.value
  if (!element || !target || unmounted) return

  still.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  try {
    const [{ createGlobe }, land] = await Promise.all([
      import('~/utils/globe/scene'),
      fetch('/globe/land.bin').then((response: Response) => {
        if (!response.ok) throw new Error(`land data: ${response.status}`)
        return response.arrayBuffer()
      }),
    ])
    if (unmounted) return
    handle = createGlobe({
      canvas: target,
      land,
      dark: theme.value === 'dark',
      still: still.value,
      onLabels: placeLabels,
      onContextLost: () => {
        live.value = false
      },
    })
  } catch {
    // No WebGL, a blocked request or an old browser: the still picture stays.
    return
  }

  const globe = handle
  const fit = () => {
    const box = element.getBoundingClientRect()
    globe.resize(box.width, box.height)
  }
  fit()
  if (selected.value) globe.focusCity(selected.value)
  live.value = true

  const resizeObserver = new ResizeObserver(fit)
  resizeObserver.observe(element)

  let onScreen = true
  const sync = () => globe.setRunning(onScreen && !document.hidden)
  const viewObserver = new IntersectionObserver((entries: IntersectionObserverEntry[]) => {
    onScreen = entries.some((entry: IntersectionObserverEntry) => entry.isIntersecting)
    sync()
  })
  viewObserver.observe(element)
  document.addEventListener('visibilitychange', sync)

  const onMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return
    globe.setPointer((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1)
  }
  const onScroll = () => globe.setScroll(window.scrollY / Math.max(1, window.innerHeight * 0.9))
  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()

  cleanups.push(() => {
    resizeObserver.disconnect()
    viewObserver.disconnect()
    document.removeEventListener('visibilitychange', sync)
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('scroll', onScroll)
  })

  // Used by scripts/globe/capture-posters.mjs to render the still pictures.
  if (import.meta.dev) (window as unknown as { __heroGlobe?: GlobeHandle }).__heroGlobe = globe
}

/* Dragging sideways turns the globe. On touch screens the card only takes
 * sideways drags (touch-action: pan-y), so the page still scrolls. */
let dragFrom: number | null = null
const onPointerDown = (event: PointerEvent) => {
  if (!handle || still.value || event.button !== 0) return
  // A press on a city label is a click on that label, not a drag.
  if (event.target instanceof Element && event.target.closest('.globe__label')) return
  dragFrom = event.clientX
  dragging.value = true
  root.value?.setPointerCapture(event.pointerId)
}
const onPointerMove = (event: PointerEvent) => {
  if (dragFrom === null || !handle) return
  const moved = event.clientX - dragFrom
  if (Math.abs(moved) > 2) used.value = true
  handle.dragBy(moved * -0.006)
  dragFrom = event.clientX
}
const onPointerUp = () => {
  if (dragFrom === null) return
  dragFrom = null
  dragging.value = false
  handle?.dragEnd()
}

watch(theme, (value: string) => handle?.setTheme(value === 'dark'))

onMounted(() => {
  now.value = new Date()
  const timer = window.setInterval(() => {
    now.value = new Date()
  }, 20000)
  cleanups.push(() => window.clearInterval(timer))

  const element = root.value
  if (!element) return
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  if (connection?.saveData) return

  const whenIdle = () => {
    const idle = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 200))
    idle(() => void start())
  }
  const whenLoaded = () => {
    if (document.readyState === 'complete') whenIdle()
    else window.addEventListener('load', whenIdle, { once: true })
  }
  const firstView = new IntersectionObserver((entries: IntersectionObserverEntry[]) => {
    if (!entries.some((entry: IntersectionObserverEntry) => entry.isIntersecting)) return
    firstView.disconnect()
    whenLoaded()
  })
  firstView.observe(element)
  cleanups.push(() => firstView.disconnect())
})

onBeforeUnmount(() => {
  unmounted = true
  cleanups.forEach((cleanup: () => void) => cleanup())
  handle?.dispose()
  handle = null
})
</script>
