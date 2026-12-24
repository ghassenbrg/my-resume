<template>
  <article v-if="segments.length" class="tile t-time reveal" :aria-label="bento.experience.timeline">
    <div class="time__head">
      <h3 class="tile__title">
        <time :datetime="segments[0].start.slice(0, 7)">{{ formatMonthYear(segments[0].start, activeLanguage) }}</time>
        – {{ uiCopy.meta.present }}
      </h3>
      <!-- Colour is the country; the words say so as well. -->
      <ul class="time__legend">
        <li v-for="place in places" :key="place.city" :data-place="place.city">
          <i aria-hidden="true" />{{ countryOf(place.location) }}
        </li>
      </ul>
    </div>
    <p class="sr-only">{{ bento.experience.timelineHint }}</p>
    <!-- One segment per title held, as wide as its months. Time runs in
         reading order, so the row and its years mirror in Arabic. -->
    <!-- The bar draws itself when it arrives; where each role has a row of
         its own, the rows do (motion-flow.css). -->
    <ol class="time__track reveal" :class="{ 'is-rows': narrow }" :style="{ '--t': total }" @mouseleave="hover = ''">
      <li
        v-for="segment in rows"
        :key="segment.key"
        class="seg reveal"
        :class="{ 'is-on': segment.key === selected.key }"
        :data-tone="segment.tone"
        :style="{ '--w': segment.months, '--s': segment.offset }"
      >
        <a
          :href="`#${segment.anchor}`"
          :aria-label="`${fill(bento.experience.segment, { role: segment.role, company: segment.company })}, ${rangeOf(segment)}`"
          :aria-current="segment.key === selected.key ? 'true' : undefined"
          @pointerenter="onEnter($event, segment)"
          @focus="onFocus($event, segment)"
          @blur="hover = ''"
          @click="onPick($event, segment)"
        >
          <b class="seg__co">{{ segment.company }}</b>
          <span class="seg__role">{{ segment.role }}</span>
          <!-- Shown where each role has a row of its own (narrow screens). -->
          <span class="seg__when">{{ rangeOf(segment) }}</span>
        </a>
      </li>
    </ol>
    <div class="time__years" aria-hidden="true">
      <span
        v-for="tick in ticks"
        :key="tick.year"
        :class="{ 'is-alt': tick.alt, 'is-late': tick.x > 78 }"
        :style="{ '--x': `${tick.x}%` }"
      >{{ tick.year }}</span>
      <span class="is-now">{{ bento.experience.now }}</span>
    </div>
    <!-- The chosen segment in words: no legend to decode, on any screen. -->
    <a class="time__readout" :href="`#${selected.anchor}`" :data-tone="selected.tone">
      <i aria-hidden="true" />
      <span class="time__what">
        <strong><bdi>{{ selected.company }}</bdi> · <bdi>{{ selected.role }}</bdi></strong>
        <span><bdi>{{ rangeOf(selected) }}</bdi> · {{ durationOf(selected) }} · {{ selected.location }}</span>
      </span>
      <AppIcon name="arrow" :size="18" />
    </a>
  </article>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import { jobAnchor, placeOf } from '~/composables/usePlaces'
import type { PlaceCity } from '~/composables/usePlaces'
import { fill, getBentoCopy } from '~/data/bento'
import { formatDateRange, formatDuration, formatMonthYear } from '~/utils/cvFormat'
import type { Experience, ExperienceRole } from '~/types/cv'

/* The career as one bar, drawn to scale by month and coloured by country.
 * Every title held is a segment and a link to its role below. Pointing at a
 * segment (or tapping it on a touch screen) puts its dates in the line under
 * the bar and lights the matching role tile. On narrow screens the same list
 * is drawn as rows, one per title and the current one first, each with its bar
 * on the same scale (assets/css/bento-experience.css). */
interface Segment {
  key: string
  company: string
  role: string
  location: string
  start: string
  end?: string
  months: number
  /** Months between the start of the first role and the start of this one. */
  offset: number
  anchor: string
  tone: string
}

const { cvData, uiCopy, activeLanguage, referenceDate } = useCvData()
const bento = computed(() => getBentoCopy(activeLanguage.value))
const places = usePlaces()
const hot = useState<string>('timeline-hot', () => '')

const monthIndex = (iso: string) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1
const nowIndex = computed(() => referenceDate.value.getUTCFullYear() * 12 + referenceDate.value.getUTCMonth())
const monthsOf = (start: string, end?: string) => Math.max(1, (end ? monthIndex(end) : nowIndex.value) - monthIndex(start) + 1)

const segments = computed((): Segment[] => {
  const names = uiCopy.value.hero.cities
  const seen: Record<string, number> = {}
  const experience: Experience[] = [...(cvData.value?.experience ?? [])].reverse()
  const first = experience[0]?.roles?.length ? experience[0].roles[experience[0].roles.length - 1].startDate : experience[0]?.startDate
  const from = first ? monthIndex(first) : 0
  return experience.flatMap((entry: Experience) => {
    const city: PlaceCity | 'other' = placeOf(entry.location, names) ?? 'other'
    // An employer with several titles gives one segment per title, oldest first.
    const titles: ExperienceRole[] = entry.roles?.length
      ? [...entry.roles].reverse()
      : [{ position: entry.position, startDate: entry.startDate, endDate: entry.endDate }]
    return titles.map((title: ExperienceRole): Segment => {
      seen[city] = (seen[city] ?? 0) + 1
      return {
        key: `${entry.startDate}-${title.startDate}`,
        company: entry.company.split(' for ')[0],
        role: title.position,
        location: entry.location,
        start: title.startDate,
        end: title.endDate,
        months: monthsOf(title.startDate, title.endDate),
        offset: monthIndex(title.startDate) - from,
        anchor: jobAnchor(entry),
        // Two shades per country, so neighbouring segments stay apart.
        tone: `${city}-${seen[city] % 2 ? 'a' : 'b'}`,
      }
    })
  })
})

/* Where each role has a row of its own (narrow screens) the rows read like the
 * résumé below them: the current role first. The bar across runs with time,
 * oldest first. Until this has run, and without scripts, the style sheet turns
 * the rows round by itself (bento-experience.css); after it, the order in the
 * page, for the keyboard and for screen readers, is the order on screen. */
const narrow = ref(false)
const rows = computed((): Segment[] => (narrow.value ? [...segments.value].reverse() : segments.value))
let rowsQuery: MediaQueryList | undefined
const onRowsChange = () => {
  narrow.value = Boolean(rowsQuery?.matches)
}
onMounted(() => {
  rowsQuery = window.matchMedia('(max-width: 900px)')
  onRowsChange()
  rowsQuery.addEventListener('change', onRowsChange)
})
onBeforeUnmount(() => rowsQuery?.removeEventListener('change', onRowsChange))

// Months from the first role to now: the length of the whole bar.
const total = computed(() => {
  const first = segments.value[0]
  return first ? nowIndex.value - monthIndex(first.start) + 1 : 1
})

/* January of each year, as a share of the whole bar. */
const ticks = computed(() => {
  const first = segments.value[0]
  if (!first) return []
  const from = monthIndex(first.start)
  const years: { year: number; x: number; alt: boolean }[] = []
  for (let year = Number(first.start.slice(0, 4)) + 1; year * 12 <= nowIndex.value; year += 1) {
    const x = ((year * 12 - from) / total.value) * 100
    // The last January sits under the word "now" when the year has just begun.
    if (x < 93) years.push({ year, x: Math.round(x * 100) / 100, alt: years.length % 2 === 1 })
  }
  return years
})

// The segment in words: the one pointed at, else the one tapped, else the current role.
const hover = ref('')
const picked = ref('')
const selected = computed((): Segment => {
  const list = segments.value
  const byKey = (key: string) => list.find((segment: Segment) => segment.key === key)
  return byKey(hover.value) ?? byKey(picked.value) ?? list[list.length - 1]
})
watch(hover, (key: string) => {
  hot.value = key ? selected.value.anchor : ''
})
onBeforeUnmount(() => {
  hot.value = ''
})

const rangeOf = (segment: Segment) => formatDateRange(segment.start, segment.end, uiCopy.value.meta.present, activeLanguage.value).replace(' — ', ' – ')
const durationOf = (segment: Segment) =>
  formatDuration(segment.start, segment.end, uiCopy.value.meta.durationUnits, referenceDate.value, activeLanguage.value)

/* A mouse selects by pointing, the keyboard as it arrives on a segment. A
 * finger does neither: a tap also "enters" the segment and, in some browsers,
 * gives it focus, both just before its click, so the first tap would always
 * find its segment already selected and go straight through (and the role it
 * lit would stay lit, with no pointer to leave). */
const onEnter = (event: PointerEvent, segment: Segment) => {
  if (event.pointerType !== 'touch') hover.value = segment.key
}
const onFocus = (event: FocusEvent, segment: Segment) => {
  if (event.target instanceof Element && event.target.matches(':focus-visible')) hover.value = segment.key
}

/* With a mouse, pointing selects and a click goes to the role. On a touch
 * screen the first tap selects; the line under the bar is the way through.
 * Where each role has a row of its own, a tap goes straight to the role. */
const onPick = (event: MouseEvent, segment: Segment) => {
  if (window.matchMedia('(hover: hover), (max-width: 900px)').matches) return
  if (picked.value !== segment.key && selected.value.key !== segment.key) {
    event.preventDefault()
  }
  picked.value = segment.key
}

const countryOf = (location: string) => {
  const parts = location.split(/[,،、（(]/).map((part: string) => part.replace(/[）)]/g, '').trim()).filter(Boolean)
  return parts[parts.length - 1] ?? location
}
</script>
