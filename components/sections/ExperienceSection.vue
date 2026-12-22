<template>
  <section v-if="entries.length" id="experience" class="block" tabindex="-1">
    <div class="wrap">
      <SectionHead :title="uiCopy.sections.experienceTitle" :lead="uiCopy.sections.experienceLead" :step="2" />

      <!-- The years to scale: one bar per title held, grouped by city. -->
      <div class="legs reveal" role="group" :aria-label="atlas.experience.scale" @pointerleave="lit = null">
        <ol class="legs__cities">
          <li v-for="stay in stays" :key="stay.city" :class="{ 'is-now': stay.current }" :style="{ '--span': stay.months }">
            <a :href="`#${stay.anchor}`" @click="trackEvent('navigation_click', { section: stay.anchor })">
              <b>{{ stay.name }}</b>
              <span class="num"><bdi>{{ stay.range }}</bdi><i aria-hidden="true"> · </i><bdi>{{ stay.duration }}</bdi></span>
            </a>
          </li>
        </ol>
        <div class="legs__bars" aria-hidden="true">
          <i
            v-for="(leg, index) in legs"
            :key="leg.key"
            :class="{ 'is-now': leg.current, 'is-lit': lit === leg.anchor }"
            :style="{ '--span': leg.months, '--at': (index / Math.max(1, legs.length - 1)).toFixed(3) }"
            @pointerenter="lit = leg.anchor"
          ></i>
        </div>
        <ol class="legs__roles">
          <li
            v-for="leg in legs"
            :key="leg.key"
            :class="{ 'is-now': leg.current, 'is-lit': lit === leg.anchor, 'is-short': leg.share < 0.14 }"
            :style="{ '--span': leg.months }"
            @pointerenter="lit = leg.anchor"
          >
            <a :href="`#${leg.anchor}`" :title="`${leg.company} · ${leg.position}`" @click="trackEvent('navigation_click', { section: leg.anchor })">
              <b>{{ leg.short }}</b>
              <em>{{ leg.position }}</em>
            </a>
          </li>
        </ol>
        <div class="legs__axis num" aria-hidden="true">
          <span class="legs__start">{{ axis.start }}</span>
          <span v-for="year in axis.years" :key="year.label" class="legs__year" :class="{ 'is-edge': year.edge }" :style="{ '--x': `${year.at}%` }">{{ year.label }}</span>
          <span class="legs__end">{{ atlas.experience.today }}</span>
        </div>
      </div>

      <ol class="roles">
        <ExperienceEntry
          v-for="exp in entries"
          :key="exp.startDate"
          :exp="exp"
          :class="{ 'is-lit': lit === anchorOf(exp) }"
          @pointerenter="lit = anchorOf(exp)"
          @pointerleave="lit = null"
        />
      </ol>
    </div>
  </section>
</template>

<script setup lang="ts">
import SectionHead from '~/components/ui/SectionHead.vue'
import ExperienceEntry from '~/components/sections/ExperienceEntry.vue'
import type { Experience, ExperienceRole } from '~/types/cv'
import { jobAnchor, placeOf, type Place } from '~/composables/usePlaces'
import { formatDateRange, formatDuration, formatMonthYear } from '~/utils/cvFormat'

/* Experience opens with the whole career as one strip drawn to scale, then
 * gives every role in full: the current one as a lit card, the earlier ones
 * down a route line. Pointing at a bar lights its role, and the other way round. */
const { cvData, uiCopy, activeLanguage, referenceDate } = useCvData()
const { trackEvent } = useAnalytics()
const atlas = useAtlas()
const places = usePlaces()

const entries = computed<Experience[]>(() => cvData.value?.experience ?? [])
const anchorOf = (exp: Experience) => jobAnchor(exp)
const lit = ref<string | null>(null)

// Whole months from the first day of one month to the end of another.
const monthIndex = (iso: string) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1
const nowIndex = computed(() => referenceDate.value.getUTCFullYear() * 12 + referenceDate.value.getUTCMonth())
const monthsOf = (start: string, end?: string) => Math.max(1, (end ? monthIndex(end) : nowIndex.value) - monthIndex(start) + 1)

const firstMonth = computed(() => Math.min(...entries.value.map((exp: Experience) => monthIndex(exp.startDate))))
const totalMonths = computed(() => Math.max(1, nowIndex.value - firstMonth.value + 1))

/* One bar per official title, oldest first. An employer with two titles gives two bars. */
const legs = computed(() =>
  [...entries.value]
    .reverse()
    .flatMap((exp: Experience) => {
      const titles: ExperienceRole[] = exp.roles?.length
        ? [...exp.roles].reverse()
        : [{ position: exp.position, startDate: exp.startDate, endDate: exp.endDate }]
      return titles.map((role: ExperienceRole) => {
        const months = monthsOf(role.startDate, role.endDate)
        return {
          key: `${exp.company}-${role.startDate}`,
          anchor: jobAnchor(exp),
          company: exp.company,
          // The first word is enough on the strip; the full name is in the role below.
          short: exp.company.split(' ')[0],
          position: role.position,
          months,
          share: months / totalMonths.value,
          current: !role.endDate,
        }
      })
    }),
)

/* The three cities above the bars, each as wide as the time spent there. */
const stays = computed(() =>
  places.value.map((place: Place) => {
    const there = entries.value.filter((exp: Experience) => placeOf(exp.location, uiCopy.value.hero.cities) === place.city)
    const start = there.map((exp: Experience) => exp.startDate).sort()[0] ?? ''
    const end = place.current ? undefined : there.map((exp: Experience) => exp.endDate ?? '').sort().reverse()[0]
    return {
      city: place.city,
      name: uiCopy.value.hero.cities[place.city],
      anchor: place.anchor,
      current: place.current,
      months: monthsOf(start, end),
      range: formatDateRange(start, end, uiCopy.value.meta.present, activeLanguage.value),
      duration: formatDuration(start, end, uiCopy.value.meta.durationUnits, referenceDate.value, activeLanguage.value),
    }
  }),
)

const axis = computed(() => {
  const first = firstMonth.value
  const firstYear = Math.floor(first / 12)
  const lastYear = Math.floor(nowIndex.value / 12)
  const years = []
  for (let year = firstYear + 1; year <= lastYear; year += 1) {
    const at = ((year * 12 - first) / totalMonths.value) * 100
    // A tick too close to either end would run into the end labels.
    years.push({ label: String(year), at: Number(at.toFixed(2)), edge: at < 9 || at > 91 })
  }
  const startIso = `${String(firstYear).padStart(4, '0')}-${String((first % 12) + 1).padStart(2, '0')}-01`
  return { start: formatMonthYear(startIso, activeLanguage.value), years }
})
</script>
