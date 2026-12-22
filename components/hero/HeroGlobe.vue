<template>
  <div class="globe-card" :class="{ 'globe-card--live': live }" :data-replay="replay">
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
        <source :media="WIDE_CROP" :srcset="`/globe/poster-wide-${tone}.webp`" width="1120" height="630">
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
    </figure>

    <!-- Plays the route again. It sits on the globe but outside the figure,
         which is decoration: this is a control. With reduced motion it steps
         from city to city instead. -->
    <button
      v-if="live"
      class="globe-replay"
      type="button"
      :aria-label="replay === 'stepping' ? undefined : fx.replayLabel"
      @click="replayRoute"
    >
      <AppIcon :name="replay === 'stepping' ? 'arrow' : 'rotate'" :size="13" />
      {{ replay === 'stepping' ? fx.nextStop : fx.replay }}
    </button>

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
          :class="{ 'is-passing': beat === item.city }"
          :aria-pressed="selected === item.city"
          @click="select(item.city)"
        >
          <span class="globe-tab__index" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
          {{ cityName(item.city) }}
        </button>
      </div>
      <div class="globe-captions">
        <p class="globe-caption" :class="{ 'is-covered': passing }" :data-place="shown?.city" aria-live="polite">
          <template v-if="shown">
            <span class="globe-caption__where">
              <AppIcon name="pin" :size="13" />
              {{ shown.location }}
            </span>
            <span class="globe-caption__meta">{{ shown.years }} · {{ shown.employers.join(' · ') }}</span>
            <span v-if="clockIn(shown.city)" class="globe-caption__time">
              <span class="sr-only">{{ uiCopy.hero.localTime }} </span>{{ clockIn(shown.city) }}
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
        <!-- While the route replays, the same line for the city it is passing.
             The line above keeps its text, so nothing is announced on its own. -->
        <Transition name="globe-caption-swap">
          <p
            v-if="passing"
            :key="passing.city"
            class="globe-caption globe-caption--passing"
            :data-place="passing.city"
            aria-hidden="true"
          >
            <span class="globe-caption__where">
              <AppIcon name="pin" :size="13" />
              {{ passing.location }}
            </span>
            <span class="globe-caption__meta">{{ passing.years }} · {{ passing.employers.map(shortName).join(' · ') }}</span>
            <span v-if="clockIn(passing.city)" class="globe-caption__time">{{ clockIn(passing.city) }}</span>
          </p>
        </Transition>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import AppIcon from '~/components/ui/AppIcon.vue'
import { languageLocale } from '~/data/resume-ui'
import { getHeroFxCopy } from '~/data/fx/hero'
import type { HeroFxCopy } from '~/data/fx/hero'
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
 * The first time the live globe is seen in a browser session it replays the
 * career: the route rewinds to Tunis and draws itself to Luxembourg and on to
 * Fukuoka, while the place buttons, the line under them and the line above the
 * name (through the `route` event) follow along. A button plays it again.
 *
 * The picture is decoration. The buttons and the line under them are real
 * content (place, years, employers) and work without the live scene. */
defineProps<{ place: string }>()
/* The city the replay has just reached; null when it is cancelled. */
const emit = defineEmits<{ route: [city: PlaceCity | null] }>()

const { uiCopy, activeLanguage } = useCvData()
const { theme } = useTheme()
const places = usePlaces()

const cityName = (city: PlaceCity): string => uiCopy.value.hero.cities[city]
const fx = computed((): HeroFxCopy => getHeroFxCopy(activeLanguage.value))

const tones = ['light', 'dark'] as const
const cities: PlaceCity[] = ['tunis', 'luxembourg', 'fukuoka']
/* Where the globe is a wide strip (see fx-hero.css): phones, and short
 * landscape screens. Everywhere else the card is tall. */
const WIDE_CROP = '(max-width: 639px), (max-width: 960px) and (max-height: 500px)'
const PLAYED_KEY = 'hero-route-played'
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

/* The replay: `armed` waits for the globe to come into view for the first
 * time, `auto` is that first run, `playing` one asked for with the button,
 * `stepping` the still version for reduced motion. */
type ReplayState = 'idle' | 'armed' | 'auto' | 'playing' | 'stepping' | 'done'
const replay = ref<ReplayState>('idle')
/* The city the replay is passing: its button lights up and the caption is about it. */
const beat = ref<PlaceCity | null>(null)
// "VERMEG for Banking and Insurance" passes by as "VERMEG": the beat is short.
const shortName = (company: string): string => company.split(' for ')[0]
const passing = computed((): Place | null => places.value.find((item: Place) => item.city === beat.value) ?? null)

/* The chosen place; none means the overview, described by the current place. */
const selected = ref<PlaceCity | null>(null)
const shown = computed(
  (): Place | null =>
    places.value.find((item: Place) => item.city === selected.value) ??
    places.value.find((item: Place) => item.current) ??
    null,
)
const select = (city: PlaceCity) => {
  cancelReplay()
  selected.value = selected.value === city ? null : city
  handle?.focusCity(selected.value)
}

/* Local time in the place shown. Filled in after mount, so the server and the
 * browser render the same first markup. */
const now = ref<Date | null>(null)
const clockIn = (city: PlaceCity): string => {
  if (!now.value) return ''
  const language = languageLocale(activeLanguage.value)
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
}

const labelElements = new Map<PlaceCity, HTMLElement>()
const setLabel = (city: PlaceCity, element: Element | ComponentPublicInstance | null) => {
  if (element instanceof HTMLElement) labelElements.set(city, element)
  else labelElements.delete(city)
}

let handle: GlobeHandle | null = null
let unmounted = false
const cleanups: (() => void)[] = []

/* --- Replay --- */
const hasPlayed = (): boolean => {
  try {
    return window.sessionStorage.getItem(PLAYED_KEY) === '1'
  } catch {
    return true
  }
}
const markPlayed = () => {
  try {
    window.sessionStorage.setItem(PLAYED_KEY, '1')
  } catch {
    // Storage is blocked: it simply plays again on the next load.
  }
}
let run = 0
let beatTimer = 0
const settle = () => {
  window.clearTimeout(beatTimer)
  replay.value = 'done'
  beat.value = null
}
const playRoute = async (first: boolean) => {
  const globe = handle
  if (!globe) return
  window.clearTimeout(beatTimer)
  run += 1
  const mine = run
  markPlayed()
  selected.value = null
  replay.value = first ? 'auto' : 'playing'
  const last: PlaceCity | undefined = places.value[places.value.length - 1]?.city
  const reached: { city: PlaceCity | null } = { city: null }
  await globe.playRoute((city: PlaceCity) => {
    if (mine !== run) return
    reached.city = city
    beat.value = city
    emit('route', city)
  })
  if (mine !== run) return
  if (!last || reached.city !== last) {
    // Cut short by the scene itself (a drag, or the card left the screen).
    settle()
    emit('route', null)
    return
  }
  // The last city keeps its button lit for one beat; then the card is as it was.
  beatTimer = window.setTimeout(() => {
    if (mine === run) settle()
  }, 900)
}
/* Reduced motion: each press shows the route as far as the next city. */
const stepRoute = () => {
  const globe = handle
  if (!globe) return
  run += 1
  const order: PlaceCity[] = places.value.map((item: Place) => item.city)
  const from = replay.value === 'stepping' && beat.value ? order.indexOf(beat.value) + 1 : 0
  const city: PlaceCity | undefined = order[from]
  if (!city) return
  selected.value = null
  if (from >= order.length - 1) {
    globe.showRoute(null)
    settle()
  } else {
    globe.showRoute(city)
    replay.value = 'stepping'
    beat.value = city
  }
  emit('route', city)
}
const replayRoute = () => {
  if (still.value) stepRoute()
  else void playRoute(false)
}
/* A drag or a chosen place ends the replay: the whole route is there at once. */
const cancelReplay = () => {
  if (replay.value === 'idle' || (replay.value === 'done' && !beat.value)) return
  const interrupted = replay.value !== 'armed'
  run += 1
  if (still.value) handle?.showRoute(null)
  else handle?.cancelRoute()
  settle()
  if (interrupted) emit('route', null)
}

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

  /* The first run waits until at least half of the globe is in view, then one
   * more moment so the live scene has faded in over the picture. */
  let onScreen = true
  let inView = false
  let armTimer = 0
  const autoplay = () => {
    window.clearTimeout(armTimer)
    if (replay.value !== 'armed' || !inView || document.hidden) return
    armTimer = window.setTimeout(() => {
      if (replay.value === 'armed' && inView && !document.hidden) void playRoute(true)
    }, 500)
  }
  const sync = () => {
    const running = onScreen && !document.hidden
    if (!running && (replay.value === 'auto' || replay.value === 'playing')) cancelReplay()
    globe.setRunning(running)
    autoplay()
  }
  const viewObserver = new IntersectionObserver(
    (entries: IntersectionObserverEntry[]) => {
      const entry = entries[entries.length - 1]
      onScreen = entry.isIntersecting
      inView = entry.intersectionRatio >= 0.49
      sync()
    },
    { threshold: [0, 0.5] },
  )
  replay.value = still.value || hasPlayed() ? 'done' : 'armed'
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
    window.clearTimeout(armTimer)
    window.clearTimeout(beatTimer)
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
  if (Math.abs(moved) > 2) cancelReplay()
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
