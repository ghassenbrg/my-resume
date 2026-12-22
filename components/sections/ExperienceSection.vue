<template>
  <section v-if="experience.length" id="experience" class="section" tabindex="-1" aria-labelledby="experience-title">
    <div class="container">
      <SectionHead
        id="experience"
        index="02"
        :title="uiCopy.sections.experienceTitle"
        :lead="uiCopy.sections.experienceLead"
      />
      <div
        ref="wrap"
        class="jobs-wrap"
        :class="{ 'is-live': live, 'is-booting': booting }"
        :style="{ '--job-count': experience.length }"
      >
        <StationRail :stations="stations" :active="active" :reached="reached" />
        <StationChip :stops="stops" :active="active" />
        <ol class="jobs">
          <ExperienceEntry v-for="exp in experience" :key="`${exp.company}-${exp.startDate}`" :exp="exp" />
        </ol>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import StationChip, { type Stop } from '~/components/experience/StationChip.vue'
import StationRail, { type Station } from '~/components/experience/StationRail.vue'
import ExperienceEntry from '~/components/sections/ExperienceEntry.vue'
import SectionHead from '~/components/ui/SectionHead.vue'
import { placeOf, type Place, type PlaceCity } from '~/composables/usePlaces'
import { stationNumber, stationYears } from '~/data/fx/experience'
import type { Experience } from '~/types/cv'

/* The roles, newest first, with the city of each riding along: a pop-up card
 * in the date column on wide screens, a small locator under the top bar on
 * phones. Both are decoration built from the same entries; the entries
 * themselves carry every word. */
const { cvData, uiCopy } = useCvData()
const experience = computed((): Experience[] => cvData.value?.experience ?? [])
const places = usePlaces()

const cityOf = (exp: Experience): PlaceCity | null => placeOf(exp.location, uiCopy.value.hero.cities)

// One per role, for the phone locator.
const stops = computed((): Stop[] =>
  experience.value.flatMap((exp: Experience) => {
    const city = cityOf(exp)
    return city ? [{ city, name: uiCopy.value.hero.cities[city], company: exp.company }] : []
  }),
)

// One per run of consecutive roles in the same city, for the cards.
const stations = computed((): Station[] => {
  const runs: Station[] = []
  experience.value.forEach((exp: Experience, index: number) => {
    const city = cityOf(exp)
    const previous = runs[runs.length - 1]
    if (!city) return
    if (previous && previous.city === city && previous.last === index - 1) {
      previous.span += 1
      previous.last = index
      return
    }
    const order = places.value.findIndex((place: Place) => place.city === city)
    const place = places.value[order]
    runs.push({
      city,
      name: uiCopy.value.hero.cities[city],
      number: stationNumber(order),
      years: place ? stationYears(place.years, place.current) : '',
      from: index + 1,
      span: 1,
      first: index,
      last: index,
    })
  })
  return runs
})

/* Which role the reader is in: the last entry whose top has passed a line
 * near the top of the viewport (-1 until the first one gets there), and how
 * far the entries have come into view from below. Measured only when an entry
 * crosses one of the two lines, never on every scroll frame. */
const wrap = ref<HTMLElement | null>(null)
const active = ref(-1)
const reached = ref(-1)
const live = ref(false)
const booting = ref(true)

let observers: IntersectionObserver[] = []
let frame = 0

const lines = (): { read: number; arrive: number } => {
  const height = window.innerHeight
  // Phones: just under the locator.
  if (window.innerWidth <= 760) return { read: 64 + 6 + 44 + 28, arrive: Math.round(height * 0.8) }
  // Wider: a card stands up once all of it is in view below, and lies down
  // where the end of its city would start to push it off the top.
  const arrive = Math.round(Math.max(180, height - 216))
  return { read: Math.min(440, arrive), arrive }
}

const unwatch = () => {
  observers.forEach((observer: IntersectionObserver) => observer.disconnect())
  observers = []
}

const watchRoles = () => {
  unwatch()
  const root = wrap.value
  if (!root || !('IntersectionObserver' in window)) return
  const roles: HTMLElement[] = Array.from(root.querySelectorAll('.job'))
  const { read, arrive } = lines()
  const measure = () => {
    let reading = -1
    let arrived = -1
    roles.forEach((role: HTMLElement, index: number) => {
      const top = role.getBoundingClientRect().top
      if (top <= read) reading = index
      if (top <= arrive) arrived = index
    })
    active.value = reading
    reached.value = arrived
    if (!live.value) {
      live.value = true
      // The first state is set without motion; later changes fold and pop.
      requestAnimationFrame(() => requestAnimationFrame(() => (booting.value = false)))
    }
  }
  const height = window.innerHeight
  observers = [...new Set([read, arrive])].map((line: number) => {
    const observer = new IntersectionObserver(measure, {
      rootMargin: `-${line}px 0px -${Math.max(height - line - 1, 0)}px 0px`,
    })
    roles.forEach((role: HTMLElement) => observer.observe(role))
    return observer
  })
}

const onResize = () => {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(watchRoles)
}

onMounted(() => {
  watchRoles()
  window.addEventListener('resize', onResize, { passive: true })
})

watch(experience, () => nextTick(watchRoles), { flush: 'post' })

onBeforeUnmount(() => {
  unwatch()
  cancelAnimationFrame(frame)
  window.removeEventListener('resize', onResize)
})
</script>
