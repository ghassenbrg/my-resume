<template>
  <section
    v-if="projects.length"
    id="projects"
    ref="sectionRef"
    class="section night-desk"
    :class="{ 'is-watched': watched, 'is-night': night }"
    tabindex="-1"
    aria-labelledby="projects-title"
  >
    <!-- The warm light that crosses the page while it turns from day to night. -->
    <span class="dusk-flush" aria-hidden="true"></span>
    <div class="container">
      <!-- The day job is over: the page turns to dusk and the lamp goes on. -->
      <div class="dusk-head">
        <figure ref="artRef" class="dusk-art" aria-hidden="true">
          <span class="dusk-art__frame">
            <img
              class="dusk-art__day"
              src="/art/workbench-768.webp"
              srcset="/art/workbench-768.webp 768w, /art/workbench-1536.webp 1536w"
              :sizes="artSizes"
              alt=""
              width="768"
              height="512"
              loading="lazy"
              decoding="async"
            >
            <img
              class="dusk-art__night"
              src="/art/workbench-night-768.webp"
              srcset="/art/workbench-night-768.webp 768w, /art/workbench-night-1536.webp 1536w"
              :sizes="artSizes"
              alt=""
              width="768"
              height="512"
              loading="lazy"
              decoding="async"
            >
          </span>
        </figure>
        <SectionHead id="projects" index="03" :title="uiCopy.sections.projectsTitle" :lead="uiCopy.sections.projectsLead" />
      </div>

      <!-- One list: the first three are full-width cards, the rest share a row on wide screens. -->
      <div class="works">
        <ProjectCard
          v-for="(project, projectIndex) in featured"
          :key="project.title"
          :project="project"
          :compact="projectIndex >= 3"
        />
      </div>

      <div v-if="others.length" class="more-projects">
        <div class="more-projects__head">
          <h3 class="subhead">{{ uiCopy.sections.moreProjectsTitle }}</h3>
          <!-- Phones show these side by side in a row that scrolls: this says which one is in view. -->
          <p v-if="others.length > 1" class="more-projects__count" aria-hidden="true"><bdi>{{ miniPosition }}</bdi></p>
        </div>
        <ul ref="miniRow" class="more-projects__grid">
          <li v-for="project in others" :key="project.title" class="mini reveal" data-mini>
            <h4 class="mini__title">{{ project.title }}</h4>
            <p class="mini__meta">
              {{ [project.role, project.period, project.status].filter(Boolean).join(' · ') }}
            </p>
            <p v-if="project.summary">{{ project.summary }}</p>
            <ul class="bullets">
              <li v-for="outcome in project.outcomes" :key="outcome">{{ outcome }}</li>
            </ul>
            <ul class="stack" :aria-label="uiCopy.sections.technologies">
              <li v-for="technology in project.technologies" :key="technology">{{ technology }}</li>
            </ul>
            <p class="mini__links">
              <a
                v-if="project.link"
                class="text-link"
                :href="project.link"
                target="_blank"
                rel="noopener noreferrer"
                @click="trackFollowUpClick(`${project.title}: ${project.linkLabel}`, project.link)"
              >
                {{ project.linkLabel ?? uiCopy.actions.viewProject }}
                <AppIcon name="arrow-ur" :size="14" />
              </a>
              <a
                v-if="project.repo"
                class="text-link"
                :href="project.repo"
                target="_blank"
                rel="noopener noreferrer"
                @click="trackFollowUpClick(`${project.title}: ${uiCopy.actions.sourceCode}`, project.repo)"
              >
                {{ uiCopy.actions.sourceCode }}
                <AppIcon name="arrow-ur" :size="14" />
              </a>
            </p>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import SectionHead from '~/components/ui/SectionHead.vue'
import ProjectCard from '~/components/work/ProjectCard.vue'
import type { Project } from '~/types/cv'
import { getWorkFxCopy } from '~/data/fx/work'
import { blockLiveStages } from '~/utils/projectMedia'

/* Personal products, built after hours: the section is the night desk. Its
 * backdrop travels from the page colour to night as it scrolls in (CSS, in
 * fx-work.css), the featured products are case-study cards with live
 * screenshots, the rest are compact entries. Company projects sit with
 * their employer. */
const { cvData, uiCopy, activeLanguage } = useCvData()
const { trackFollowUpClick } = useAnalytics()
const { project: viewerProject } = useScreenshotViewer()

const projects = computed((): Project[] => cvData.value?.projects ?? [])
const featured = computed(() => projects.value.filter((project: Project) => project.featured))
const others = computed(() => projects.value.filter((project: Project) => !project.featured))

// Full width on phones, beside the heading from there on.
const artSizes = '(max-width: 699px) 100vw, (max-width: 1179px) 52vw, 560px'

/* Where the browser cannot tie the backdrop to the scroll position, the
 * section turns to night once a third of the workbench picture is in view,
 * and back to day when the picture leaves through the bottom of the screen.
 * Without JavaScript it is night. */
const sectionRef = ref<HTMLElement | null>(null)
const artRef = ref<HTMLElement | null>(null)
const watched = ref(false)
const night = ref(true)
let observer: IntersectionObserver | null = null
const LAMP_ON = 0.35

// Which of the compact entries is in view when they sit in a scrolling row.
const miniRow = ref<HTMLElement | null>(null)
const miniIndex = ref(0)
const miniPosition = computed(() =>
  getWorkFxCopy(activeLanguage.value)
    .position.replace('{i}', String(miniIndex.value + 1))
    .replace('{n}', String(others.value.length)),
)
let miniFrame = 0
// How far the row has been pushed, as an entry number (right to left included).
const readMiniRow = () => {
  miniFrame = 0
  const row = miniRow.value
  if (!row) return
  const travel = row.scrollWidth - row.clientWidth
  const last = others.value.length - 1
  miniIndex.value = travel > 1 && last > 0 ? Math.round((Math.abs(row.scrollLeft) / travel) * last) : 0
}
const onMiniScroll = () => {
  if (!miniFrame) miniFrame = requestAnimationFrame(readMiniRow)
}

onMounted(() => {
  miniRow.value?.addEventListener('scroll', onMiniScroll, { passive: true })

  const art = artRef.value
  if (!art || !('IntersectionObserver' in window)) return
  const box = art.getBoundingClientRect()
  night.value = box.top < window.innerHeight - box.height * LAMP_ON
  watched.value = true
  observer = new IntersectionObserver(
    (entries: IntersectionObserverEntry[]) => {
      for (const entry of entries) night.value = entry.intersectionRatio >= LAMP_ON || entry.boundingClientRect.top < 0
    },
    { threshold: [0, LAMP_ON] },
  )
  observer.observe(art)
})

// The screenshots hold still behind the open viewer.
watch(viewerProject, (value: Project | null) => {
  if (import.meta.client) blockLiveStages('viewer', Boolean(value))
})

onBeforeUnmount(() => {
  observer?.disconnect()
  miniRow.value?.removeEventListener('scroll', onMiniScroll)
  if (miniFrame) cancelAnimationFrame(miniFrame)
  if (import.meta.client) blockLiveStages('viewer', false)
})
</script>
