<template>
  <li :id="anchor" class="job reveal" :data-place="place ?? undefined">
    <article class="job__article">
      <header class="job__head">
        <span v-if="exp.logo" class="logo-tile company-logo">
          <img :src="`/${exp.logo}`" alt="" width="48" height="48" loading="lazy">
        </span>
        <div class="job__heading">
          <h3 class="job__title">{{ exp.position }}</h3>
          <p class="job__company">
            <strong>{{ exp.company }}</strong>
            <template v-if="exp.assignment"> · {{ exp.assignment }}</template>
          </p>
          <ul v-if="exp.roles && exp.roles.length > 1" class="job__roles">
            <li v-for="role in exp.roles" :key="role.position">
              <bdi>{{ role.position }}</bdi>
              <span class="mono"> · <bdi>{{ formatDateRange(role.startDate, role.endDate, uiCopy.meta.present, activeLanguage) }}</bdi></span>
            </li>
          </ul>
        </div>
      </header>

      <p class="job__aside">
        <span class="job__dates">
          <time :datetime="exp.startDate.slice(0, 7)">{{ startLabel }}</time>
          –
          <time v-if="exp.endDate" :datetime="exp.endDate.slice(0, 7)">{{ endLabel }}</time>
          <span v-else>{{ uiCopy.meta.present }}</span>
        </span>
        <span>{{ duration }}</span>
        <span>{{ exp.location }}</span>
      </p>

      <!-- Decoration: the city as a postage stamp (where the wide pop-up card has
           no room) and the role's place and years as the postmark over it. -->
      <span class="job__mail" aria-hidden="true">
        <span v-if="stop" class="job__stub">
          <span class="job__stamp">
            <span class="job__stamp-sheet">
              <img :src="`/art/${stop.city}-384.webp`" :srcset="`/art/${stop.city}-384.webp 384w, /art/${stop.city}-768.webp 768w`" sizes="96px" alt="" width="768" height="512" loading="lazy" decoding="async">
            </span>
          </span>
          <span class="job__stub-label">
            <span class="job__stub-name"><span class="job__stub-no">{{ stop.number }}</span> {{ stop.name }}</span>
            <span class="job__stub-years">{{ stop.years }}</span>
          </span>
        </span>
        <RolePostmark
          :id="anchor"
          :location="exp.location"
          :start-date="exp.startDate"
          :end-date="exp.endDate"
          :flat="activeLanguage === 'ar'"
        />
      </span>

      <div class="job__body">
        <p class="job__desc">{{ exp.description }}</p>
        <ul class="bullets">
          <li v-for="achievement in exp.achievements" :key="achievement">{{ achievement }}</li>
        </ul>
        <div v-if="exp.technologies?.length" class="tech-line">
          <span class="subhead">{{ uiCopy.sections.technologies }}</span>
          <ul class="tech-list">
            <li v-for="technology in exp.technologies" :key="technology">{{ technology }}</li>
          </ul>
        </div>

        <MiniRail v-if="exp.projects?.length" :title="uiCopy.sections.companyProjects" :count="exp.projects.length">
          <li v-for="project in exp.projects" :key="project.title" class="mini">
            <h5 class="mini__title">{{ project.title }}</h5>
            <p class="mini__meta">
              <bdi>{{ project.role }}</bdi><template v-if="project.period"> · <bdi>{{ project.period }}</bdi></template>
            </p>
            <ul class="bullets">
              <li v-for="outcome in project.outcomes" :key="outcome">{{ outcome }}</li>
            </ul>
            <ul class="tech-list" :aria-label="uiCopy.sections.technologies">
              <li v-for="technology in project.technologies" :key="technology">{{ technology }}</li>
            </ul>
          </li>
        </MiniRail>
      </div>
    </article>
  </li>
</template>

<script setup lang="ts">
import MiniRail from '~/components/experience/MiniRail.vue'
import RolePostmark from '~/components/experience/RolePostmark.vue'
import type { Experience } from '~/types/cv'
import { jobAnchor, placeOf, type Place, type PlaceCity } from '~/composables/usePlaces'
import { stationNumber, stationYears } from '~/data/fx/experience'
import { formatDateRange, formatDuration, formatMonthYear } from '~/utils/cvFormat'

/* One employer: title, company, dates, what the role covered, every
 * achievement, the tools it names, and the company projects where listed.
 * Everything is in the markup; nothing is hidden behind a toggle. The city
 * stamp and the postmark repeat the place and years as decoration. */
const props = defineProps<{ exp: Experience }>()

const { uiCopy, activeLanguage, referenceDate } = useCvData()
const places = usePlaces()

// The id is what the globe and the place pictures link to; the place picks the colour.
const anchor = computed(() => jobAnchor(props.exp))
const place = computed(() => placeOf(props.exp.location, uiCopy.value.hero.cities))

// The city this role belongs to, numbered as the places are everywhere else.
const stop = computed(() => {
  const order = places.value.findIndex((item: Place) => item.city === place.value)
  const found = places.value[order]
  if (!found) return null
  return {
    city: found.city,
    name: uiCopy.value.hero.cities[found.city as PlaceCity],
    number: stationNumber(order),
    years: stationYears(found.years, found.current),
  }
})

const startLabel = computed(() => formatMonthYear(props.exp.startDate, activeLanguage.value))
const endLabel = computed(() => (props.exp.endDate ? formatMonthYear(props.exp.endDate, activeLanguage.value) : ''))
const duration = computed(() =>
  formatDuration(props.exp.startDate, props.exp.endDate, uiCopy.value.meta.durationUnits, referenceDate.value, activeLanguage.value),
)
</script>
