<template>
  <li :id="anchor" class="job reveal" :data-place="place ?? undefined">
    <article class="job__article">
      <header class="job__head">
        <span v-if="exp.logo" class="logo-tile company-logo">
          <img :src="`/${exp.logo}`" alt="" width="48" height="48" loading="lazy">
        </span>
        <div>
          <h3 class="job__title">{{ exp.position }}</h3>
          <p class="job__company">
            <strong>{{ exp.company }}</strong>
            <template v-if="exp.assignment"> · {{ exp.assignment }}</template>
          </p>
          <ul v-if="exp.roles && exp.roles.length > 1" class="job__roles">
            <li v-for="role in exp.roles" :key="role.position">
              {{ role.position }}
              <span class="mono"> · {{ formatDateRange(role.startDate, role.endDate, uiCopy.meta.present, activeLanguage) }}</span>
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

      <div class="job__body">
        <p class="job__desc">{{ exp.description }}</p>
        <ul class="bullets">
          <li v-for="achievement in exp.achievements" :key="achievement">{{ achievement }}</li>
        </ul>
        <div v-if="exp.technologies?.length" class="tech-line">
          <span class="subhead">{{ uiCopy.sections.technologies }}</span>
          <ul class="chips">
            <li v-for="technology in exp.technologies" :key="technology" class="chip">{{ technology }}</li>
          </ul>
        </div>

        <div v-if="exp.projects?.length" class="company-projects">
          <h4 class="subhead">{{ uiCopy.sections.companyProjects }}</h4>
          <ul class="company-projects__grid">
            <li v-for="project in exp.projects" :key="project.title" class="mini" data-fx="spot">
              <h5 class="mini__title">{{ project.title }}</h5>
              <p class="mini__meta">
                {{ project.role }}<template v-if="project.period"> · {{ project.period }}</template>
              </p>
              <ul class="bullets">
                <li v-for="outcome in project.outcomes" :key="outcome">{{ outcome }}</li>
              </ul>
              <ul class="chips" :aria-label="uiCopy.sections.technologies">
                <li v-for="technology in project.technologies" :key="technology" class="chip">{{ technology }}</li>
              </ul>
            </li>
          </ul>
        </div>
      </div>
    </article>
  </li>
</template>

<script setup lang="ts">
import type { Experience } from '~/types/cv'
import { jobAnchor, placeOf } from '~/composables/usePlaces'
import { formatDateRange, formatDuration, formatMonthYear } from '~/utils/cvFormat'

/* One employer: title, company, dates, what the role covered, every
 * achievement, the tools it names, and the company projects where listed.
 * Everything is in the markup; nothing is hidden behind a toggle. */
const props = defineProps<{ exp: Experience }>()

const { uiCopy, activeLanguage, referenceDate } = useCvData()

// The id is what the globe and the place pictures link to; the place picks the colour.
const anchor = computed(() => jobAnchor(props.exp))
const place = computed(() => placeOf(props.exp.location, uiCopy.value.hero.cities))

const startLabel = computed(() => formatMonthYear(props.exp.startDate, activeLanguage.value))
const endLabel = computed(() => (props.exp.endDate ? formatMonthYear(props.exp.endDate, activeLanguage.value) : ''))
const duration = computed(() =>
  formatDuration(props.exp.startDate, props.exp.endDate, uiCopy.value.meta.durationUnits, referenceDate.value),
)
</script>
