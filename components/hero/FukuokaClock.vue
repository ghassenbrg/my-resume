<template>
  <!-- The server cannot know the time a reader opens the page: it renders the
       same quiet placeholder for everyone, at the final size, and the clock
       starts once the page is in the browser. -->
  <div class="clock" :data-phase="phase" role="group" :aria-label="label">
    <p class="clock__sky">
      <span>{{ city }}</span>
      <span class="clock__body" aria-hidden="true">
        <AppIcon class="clock__sun" name="sun" :size="22" />
        <AppIcon class="clock__moon" name="moon" :size="22" />
      </span>
      <span v-if="phase !== 'idle'" class="sr-only">{{ phase === 'night' ? copy.now.night : copy.now.day }}</span>
    </p>
    <time class="clock__time" :datetime="stamp || undefined">
      <span>{{ hours }}</span><span class="clock__colon" aria-hidden="true">:</span><span class="sr-only">:</span><span>{{ minutes }}</span>
    </time>
    <small class="clock__zone" dir="ltr">{{ FUKUOKA_ZONE_LABEL }}</small>
  </div>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import { FUKUOKA_ZONE, FUKUOKA_ZONE_LABEL, fill, getBentoCopy } from '~/data/bento'

/* Live local time where Ghassen works. Fukuoka keeps Japan Standard Time all
 * year, so the hour also says whether it is day there: the face of the clock
 * follows it (daylight, dusk or dawn, night), whatever the page's theme. */
const { uiCopy, activeLanguage } = useCvData()
const copy = computed(() => getBentoCopy(activeLanguage.value))
const city = computed(() => uiCopy.value.hero.cities.fukuoka)
const label = computed(() => fill(copy.value.now.clock, { city: city.value }))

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

let timer = 0
const tick = () => {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: FUKUOKA_ZONE,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date())
    const pick = (type: string) => parts.find((part: Intl.DateTimeFormatPart) => part.type === type)?.value ?? '00'
    hours.value = pick('hour')
    minutes.value = pick('minute')
    stamp.value = `${hours.value}:${minutes.value}`
    phase.value = phaseOf(Number(hours.value))
  } catch {
    // No time-zone data in this browser: the placeholder stays.
  }
  // Wake again just after the next minute starts.
  timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50)
}

onMounted(tick)
onBeforeUnmount(() => window.clearTimeout(timer))
</script>
