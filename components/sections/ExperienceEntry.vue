<template>
  <li :id="anchor" class="role reveal" :class="{ 'role--now': current }" :data-place="place ?? undefined" tabindex="-1">
    <article class="role__in">
      <p class="role__dates num">
        <span class="role__range">
          <time :datetime="exp.startDate.slice(0, 7)">{{ startLabel }}</time>
          –
          <time v-if="exp.endDate" :datetime="exp.endDate.slice(0, 7)">{{ endLabel }}</time>
          <span v-else>{{ uiCopy.meta.present }}</span>
        </span>
        <span class="role__duration">{{ duration }}</span>
      </p>

      <div class="role__id">
        <header class="role__head">
          <span v-if="exp.logo" class="logo company-logo">
            <img :src="`/${exp.logo}`" alt="" width="48" height="48" loading="lazy" decoding="async">
          </span>
          <p class="role__company">
            <strong>{{ exp.company }}</strong>
            <span><template v-if="exp.assignment">{{ exp.assignment }} · </template>{{ exp.location }}</span>
          </p>
          <span v-if="current" class="present"><span class="live" aria-hidden="true"></span>{{ uiCopy.meta.present }}</span>
        </header>
        <h3 class="role__title">{{ exp.position }}</h3>
        <ul v-if="exp.roles && exp.roles.length > 1" class="role__titles">
          <li v-for="role in exp.roles" :key="role.position">
            <bdi>{{ role.position }}</bdi>
            <span class="num"><bdi>{{ formatDateRange(role.startDate, role.endDate, uiCopy.meta.present, activeLanguage) }}</bdi></span>
          </li>
        </ul>
        <p class="role__desc">{{ exp.description }}</p>
      </div>

      <div class="role__body">
        <ul class="role__list">
          <li v-for="achievement in exp.achievements" :key="achievement">{{ achievement }}</li>
        </ul>
        <div v-if="exp.technologies?.length" class="role__tech">
          <span class="role__label">{{ uiCopy.sections.technologies }}</span>
          <ul class="tags">
            <li v-for="technology in exp.technologies" :key="technology">{{ technology }}</li>
          </ul>
        </div>
      </div>

      <!-- Projects delivered at this employer: a row to swipe on small screens, a grid on large ones. -->
      <div v-if="exp.projects?.length" class="role__projects">
        <h4 class="role__label">{{ uiCopy.sections.companyProjects }} <span class="num" aria-hidden="true">{{ exp.projects.length }}</span></h4>
        <ul class="minis" data-scroller>
          <li v-for="project in exp.projects" :key="project.title" class="mini">
            <h5>{{ project.title }}</h5>
            <p class="mini__meta">
              <bdi>{{ project.role }}</bdi><template v-if="project.period"> · <bdi class="num">{{ project.period }}</bdi></template>
            </p>
            <ul class="mini__list">
              <li v-for="outcome in project.outcomes" :key="outcome">{{ outcome }}</li>
            </ul>
            <ul class="tags" :aria-label="uiCopy.sections.technologies">
              <li v-for="technology in project.technologies" :key="technology">{{ technology }}</li>
            </ul>
          </li>
        </ul>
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
 * Everything is in the markup; nothing is hidden behind a toggle. The role
 * held today is drawn as a lit card, the earlier ones as stops down a route line. */
const props = defineProps<{ exp: Experience }>()

const { uiCopy, activeLanguage, referenceDate } = useCvData()

// The id is what the globe and the time strip link to.
const anchor = computed(() => jobAnchor(props.exp))
const place = computed(() => placeOf(props.exp.location, uiCopy.value.hero.cities))
const current = computed(() => !props.exp.endDate)

const startLabel = computed(() => formatMonthYear(props.exp.startDate, activeLanguage.value))
const endLabel = computed(() => (props.exp.endDate ? formatMonthYear(props.exp.endDate, activeLanguage.value) : ''))
const duration = computed(() =>
  formatDuration(props.exp.startDate, props.exp.endDate, uiCopy.value.meta.durationUnits, referenceDate.value, activeLanguage.value),
)
</script>
