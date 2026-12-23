<template>
  <!-- The server cannot know the time a reader opens the page: it renders the
       same quiet placeholder for everyone, at the final size, and the clock
       starts once the page is in the browser. From then on it is a button:
       one press turns it over to the reader's own time, another turns it back. -->
  <button
    ref="face"
    class="clock"
    type="button"
    :data-phase="sky"
    :data-side="side"
    :aria-label="label"
    :aria-pressed="phase === 'idle' ? undefined : side === 'here'"
    :disabled="phase === 'idle'"
    data-amb
    @click="turn"
  >
    <!-- The sky behind the time: daylight, dusk or dawn, night. Decoration only. -->
    <span class="clock__skies" aria-hidden="true">
      <span class="clock__layer clock__layer--day"><i class="clock__cloud" /></span>
      <span class="clock__layer clock__layer--dusk" />
      <span class="clock__layer clock__layer--night">
        <i class="clock__stars" />
        <i class="clock__stars clock__stars--late" />
        <i class="clock__shoot" />
      </span>
    </span>
    <span class="clock__sky">
      <span>{{ side === 'here' ? words.clock.you : city }}</span>
      <span class="clock__body" aria-hidden="true">
        <AppIcon class="clock__sun" name="sun" :size="22" />
        <AppIcon class="clock__moon" name="moon" :size="22" />
      </span>
    </span>
    <!-- The figures are text, one box each, so that only those that change roll. -->
    <time class="clock__time" :datetime="(side === 'here' ? local : stamp) || undefined">
      <span class="clock__digits">
        <template v-for="(figure, index) in shown" :key="index">
          <span v-if="index === 2" class="clock__colon">:</span>
          <span :ref="(element) => setCell(element, index)" class="clock__d">{{ figure }}</span>
        </template>
      </span>
    </time>
    <small v-if="side === 'here'" class="clock__zone"><bdi>{{ gap }}</bdi></small>
    <small v-else class="clock__zone" dir="ltr">{{ FUKUOKA_ZONE_LABEL }}</small>
  </button>
</template>

<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import AppIcon from '~/components/ui/AppIcon.vue'
import { prefersReducedMotion } from '~/composables/useMotion'
import { FUKUOKA_ZONE, FUKUOKA_ZONE_LABEL, fill, getBentoCopy } from '~/data/bento'
import { getMotionCopy } from '~/data/motion'

/* Live local time where Ghassen works. Fukuoka keeps Japan Standard Time all
 * year, so the hour also says whether it is day there: the face of the clock
 * follows it (daylight, dusk or dawn, night), whatever the page's theme. */
const { uiCopy, activeLanguage } = useCvData()
const copy = computed(() => getBentoCopy(activeLanguage.value))
const words = computed(() => getMotionCopy(activeLanguage.value))
const city = computed(() => uiCopy.value.hero.cities.fukuoka)

type Phase = 'idle' | 'day' | 'dusk' | 'night'
const hours = ref('--')
const minutes = ref('--')
const stamp = ref('')
const phase = ref<Phase>('idle')

const phaseOf = (hour: number): Phase => {
  if (hour >= 7 && hour < 17) return 'day'
  if (hour === 5 || hour === 6 || hour === 17 || hour === 18) return 'dusk'
  return 'night'
}

/* The other side of the clock: the reader's own time, its sky, and how far
 * ahead of them Fukuoka is, in hours. */
type Side = 'there' | 'here'
const side = ref<Side>('there')
const local = ref('')
const localPhase = ref<Phase>('idle')
const ahead = ref(0)
const sky = computed(() => (side.value === 'here' ? localPhase.value : phase.value))
// "+8", "−3.5", "±0": always with its sign, so it reads as a difference. The
// number is kept left to right, so its sign stays in front of it in Arabic too.
const signed = computed(() => {
  const value = Math.round(ahead.value * 100) / 100
  return `\u2066${value === 0 ? '±0' : `${value > 0 ? '+' : '−'}${Math.abs(value)}`}\u2069`
})
const gap = computed(() => fill(words.value.clock.ahead, { city: city.value, n: signed.value }))

/* A button is named by its label, so the label says everything the face
 * shows, and what a press will do. */
const label = computed(() => {
  const place = fill(copy.value.now.clock, { city: city.value })
  if (phase.value === 'idle') return place
  if (side.value === 'here') {
    return `${words.value.clock.yours}: ${local.value}. ${gap.value}. ${fill(words.value.clock.showThere, { city: city.value })}`
  }
  const light = phase.value === 'night' ? copy.value.now.night : copy.value.now.day
  return `${place}: ${stamp.value}, ${light}. ${words.value.clock.showYours}`
})

/* The figures on show, one a box. A figure that changes rolls up and out, and
 * the new one rolls in from below. The first time, the four of them roll in
 * one after the other. */
const shown = ref<string[]>(['-', '-', '-', '-'])
const cells: (HTMLElement | null)[] = []
const setCell = (element: Element | ComponentPublicInstance | null, index: number) => {
  cells[index] = element instanceof HTMLElement ? element : null
}
const waiting: (string | null)[] = [null, null, null, null]
let arrived = false
const figures = () => (side.value === 'here' ? local.value : stamp.value).replace(':', '')
const roll = (next: string) => {
  const first = !arrived
  arrived = true
  // After a change of language the clock is rendered again: the time is simply
  // there, it does not arrive twice.
  const again = first && document.documentElement.hasAttribute('data-swapped')
  const still = again || prefersReducedMotion() || document.hidden
  Array.from(next).forEach((figure: string, index: number) => {
    const cell = cells[index]
    if (waiting[index] !== null) {
      // Already rolling out: it comes back with the newest figure.
      waiting[index] = figure
      return
    }
    if (shown.value[index] === figure) return
    if (still || !cell || typeof cell.animate !== 'function') {
      shown.value[index] = figure
      return
    }
    waiting[index] = figure
    const leave = cell.animate(
      [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-60%)', opacity: 0 }],
      { duration: 180, delay: first ? index * 60 : 0, easing: 'ease-in', fill: 'forwards' },
    )
    const settle = () => {
      const value = waiting[index]
      waiting[index] = null
      if (value !== null) shown.value[index] = value
    }
    leave.onfinish = () => {
      settle()
      leave.cancel()
      cell.animate(
        [{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
        { duration: 320, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
      )
    }
    // Interrupted (the clock left the page, say): the figure is still set.
    leave.oncancel = settle
  })
}

let timer = 0
const tick = () => {
  try {
    const now = new Date()
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: FUKUOKA_ZONE,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(now)
    const pick = (type: string) => parts.find((part: Intl.DateTimeFormatPart) => part.type === type)?.value ?? '00'
    hours.value = pick('hour')
    minutes.value = pick('minute')
    stamp.value = `${hours.value}:${minutes.value}`
    phase.value = phaseOf(Number(hours.value))
    // The reader's own clock. Japan is nine hours ahead of UTC all year.
    local.value = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    localPhase.value = phaseOf(now.getHours())
    ahead.value = (540 + now.getTimezoneOffset()) / 60
    roll(figures())
  } catch {
    // No time-zone data in this browser: the placeholder stays.
  }
  // Wake again just after the next minute starts.
  timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50)
}

/* Turning the clock over: two half-turns, edge-on in the middle, where the
 * face changes unseen. It turns back by itself after a while. */
const face = ref<HTMLElement | null>(null)
const STAY = 8000
let back = 0
let turning = false
const show = (next: Side) => {
  side.value = next
  // Edge-on, nobody sees the figures: they are set, not rolled.
  const all = Array.from(figures())
  waiting.fill(null)
  shown.value = all.length === 4 ? all : shown.value
  window.clearTimeout(back)
  if (next === 'here') back = window.setTimeout(() => { if (side.value === 'here') turn() }, STAY)
}
const turn = () => {
  if (phase.value === 'idle' || turning) return
  const next: Side = side.value === 'there' ? 'here' : 'there'
  const element = face.value
  if (!element || typeof element.animate !== 'function' || prefersReducedMotion() || document.hidden) {
    show(next)
    return
  }
  turning = true
  // Mirrored where the page runs right to left.
  const way = getComputedStyle(element).direction === 'rtl' ? -1 : 1
  const flat = 'perspective(520px) rotateY(0deg)'
  const away = element.animate(
    [{ transform: flat }, { transform: `perspective(520px) rotateY(${90 * way}deg)` }],
    { duration: 190, easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)', fill: 'forwards' },
  )
  away.onfinish = () => {
    show(next)
    void nextTick(() => {
      away.cancel()
      const home = element.animate(
        [{ transform: `perspective(520px) rotateY(${-90 * way}deg)` }, { transform: flat }],
        { duration: 380, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
      )
      home.onfinish = home.oncancel = () => { turning = false }
    })
  }
  away.oncancel = () => { turning = false }
}

/* A tab in the background is woken late, or not at all: when the reader comes
 * back, the clock is set at once instead of at the next minute. */
const onVisibility = () => {
  if (document.hidden) return
  window.clearTimeout(timer)
  tick()
}

onMounted(tick)
onMounted(() => document.addEventListener('visibilitychange', onVisibility))
onBeforeUnmount(() => {
  window.clearTimeout(timer)
  window.clearTimeout(back)
  document.removeEventListener('visibilitychange', onVisibility)
})
</script>
