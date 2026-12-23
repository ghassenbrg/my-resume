<template>
  <article
    :id="anchor"
    class="tile role reveal"
    :class="[`role--${variant}`, { 'tile--contrast': variant === 'featured', 'is-hot': hot === anchor }]"
    tabindex="-1"
    :aria-labelledby="`${anchor}-title`"
  >
    <div class="role__main">
      <header class="role__head">
        <span v-if="exp.logo" class="logo company-logo fl-stamp">
          <img :src="`/${exp.logo}`" :alt="exp.company" width="144" height="144" loading="lazy" decoding="async">
        </span>
        <div class="role__names">
          <h3 :id="`${anchor}-title`" class="role__title"><bdi>{{ exp.position }}</bdi></h3>
          <p class="role__at"><bdi>{{ exp.company }}</bdi> · {{ exp.location }}</p>
          <p v-if="exp.assignment" class="role__assignment">{{ exp.assignment }}</p>
        </div>
      </header>
      <p class="pill role__when fl-slide">
        <span v-if="!exp.endDate" class="dot" aria-hidden="true" />
        <span>
          <time :datetime="exp.startDate.slice(0, 7)">{{ formatMonthYear(exp.startDate, activeLanguage) }}</time>
          –
          <time v-if="exp.endDate" :datetime="exp.endDate.slice(0, 7)">{{ formatMonthYear(exp.endDate, activeLanguage) }}</time>
          <template v-else>{{ uiCopy.meta.present }}</template>
        </span>
        <span class="role__duration">{{ duration }}</span>
      </p>
      <p class="role__summary">{{ exp.description }}</p>
      <!-- Every title held at this employer, newest first. -->
      <ol v-if="exp.roles?.length" class="role__titles reveal fl-bare seq fl-rows" :aria-label="bento.experience.titles">
        <li v-for="title in exp.roles" :key="title.startDate">
          <b><bdi>{{ title.position }}</bdi></b>
          <span>
            <time :datetime="title.startDate.slice(0, 7)">{{ formatMonthYear(title.startDate, activeLanguage) }}</time>
            –
            <time v-if="title.endDate" :datetime="title.endDate.slice(0, 7)">{{ formatMonthYear(title.endDate, activeLanguage) }}</time>
            <template v-else>{{ uiCopy.meta.present }}</template>
          </span>
        </li>
      </ol>
      <ul v-if="exp.technologies?.length" class="chips role__tech reveal fl-bare seq fl-pops" :aria-label="uiCopy.sections.technologies">
        <li v-for="tool in exp.technologies" :key="tool" class="chip"><bdi>{{ tool }}</bdi></li>
      </ul>
    </div>

    <!-- The record and the projects come in when they themselves arrive: on a
         phone a role is taller than the screen. -->
    <ul class="role__list reveal fl-bare seq fl-rows">
      <li v-for="achievement in exp.achievements" :key="achievement">{{ achievement }}</li>
    </ul>

    <!-- Company projects belong to their role; all of them stay in the page. -->
    <section v-if="exp.projects?.length" class="role__projects" :aria-labelledby="`${anchor}-projects`">
      <h4 :id="`${anchor}-projects`" class="tile__title">{{ uiCopy.sections.companyProjects }}</h4>
      <ul class="mini reveal fl-bare seq fl-rows">
        <li v-for="project in exp.projects" :key="project.title" class="mini__card">
          <h5>{{ project.title }}</h5>
          <p class="mini__meta">
            <bdi>{{ project.role }}</bdi><template v-if="project.period"> · <bdi>{{ project.period }}</bdi></template>
          </p>
          <p v-if="project.summary" class="mini__sum">{{ project.summary }}</p>
          <ul class="mini__outcomes">
            <li v-for="outcome in project.outcomes" :key="outcome">{{ outcome }}</li>
          </ul>
          <ul class="chips" :aria-label="uiCopy.sections.technologies">
            <li v-for="tool in project.technologies" :key="tool" class="chip"><bdi>{{ tool }}</bdi></li>
          </ul>
        </li>
      </ul>
    </section>
  </article>
</template>

<script setup lang="ts">
import { jobAnchor } from '~/composables/usePlaces'
import { getBentoCopy } from '~/data/bento'
import { formatDuration, formatMonthYear } from '~/utils/cvFormat'
import type { Experience } from '~/types/cv'

/* One role: employer logo on a white tile, official title, dates as <time>,
 * every achievement, the tools the role names, and its company projects.
 * Nothing is collapsed: a reader, a parser and a search engine get the same
 * text. The current role is the contrast tile (ink by day, paper by night). */
const props = defineProps<{ exp: Experience; variant: 'featured' | 'half' | 'wide' }>()

const { uiCopy, activeLanguage, referenceDate } = useCvData()
const bento = computed(() => getBentoCopy(activeLanguage.value))
const anchor = computed(() => jobAnchor(props.exp))
// Lit while its segment of the timeline is pointed at.
const hot = useState<string>('timeline-hot', () => '')
const duration = computed(() =>
  formatDuration(props.exp.startDate, props.exp.endDate, uiCopy.value.meta.durationUnits, referenceDate.value, activeLanguage.value),
)
</script>
