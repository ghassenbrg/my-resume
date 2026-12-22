<template>
  <article
    :id="project.slug ? `work-${project.slug}` : undefined"
    class="reveal"
    :class="[big ? `launch launch--${kind}` : 'card', { 'card--plain': !hasImages }]"
    :style="project.accent ? { '--brand': project.accent } : undefined"
    tabindex="-1"
  >
    <div :class="big ? 'launch__stage' : 'card__stage'">
      <template v-if="big">
        <span class="limb" aria-hidden="true"></span>
        <span class="glow" aria-hidden="true"></span>
      </template>

      <header class="work-head">
        <div class="work-title">
          <span v-if="project.icon" class="app-icon"><img :src="project.icon" alt="" width="56" height="56" loading="lazy" decoding="async"></span>
          <h3>{{ project.title }}</h3>
        </div>
        <p class="status">
          <b v-if="project.status">{{ project.status }}</b>
          <span v-if="project.platforms || project.period" class="status__meta">
            <template v-if="project.platforms">{{ project.platforms }}</template>
            <template v-if="project.platforms && project.period"> · </template>
            <bdi v-if="project.period" class="num">{{ project.period }}</bdi>
          </span>
        </p>
        <p v-if="project.summary" class="work-sum">{{ project.summary }}</p>
        <p class="work-role"><span>{{ uiCopy.meta.role }}</span> {{ project.role }}</p>
        <div class="work-links">
          <a v-if="project.link" class="link" :href="project.link" target="_blank" rel="noopener" @click="track(project.link)">
            {{ project.linkLabel ?? uiCopy.actions.viewProject }}<AppIcon name="arrow-ur" :size="14" />
          </a>
          <a v-if="project.repo" class="ext" :href="project.repo" target="_blank" rel="noopener" @click="track(project.repo)">
            <AppIcon name="github" :size="15" />{{ uiCopy.actions.sourceCode }}
          </a>
          <a v-for="extra in project.extraLinks ?? []" :key="extra.url" class="ext" :href="extra.url" target="_blank" rel="noopener" @click="track(extra.url)">
            {{ extra.label }}<AppIcon name="arrow-ur" :size="13" />
          </a>
          <button v-if="hasImages && imageCount > 1" class="ext ext--shots" type="button" @click="openViewer(0)">
            <AppIcon name="images" :size="16" />{{ uiCopy.gallery.open.replace('{n}', String(imageCount)) }}
          </button>
        </div>
      </header>
      <ProjectStage v-if="hasImages" :project="project" :kind="kind" @open="openViewer" />
    </div>

    <div class="specs">
      <ul class="outcomes" :data-scroller="big ? '' : undefined">
        <li v-for="outcome in project.outcomes" :key="outcome">{{ outcome }}</li>
      </ul>
      <div class="built">
        <span>{{ uiCopy.sections.technologies }}</span>
        <ul class="tags">
          <li v-for="technology in project.technologies" :key="technology">{{ technology }}</li>
        </ul>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import ProjectStage from '~/components/work/ProjectStage.vue'
import { stageOf } from '~/data/atlas'
import type { Project } from '~/types/cv'

/* One product. The three largest get a stage of their own: a horizon lit in
 * the product's colour, its screens standing on it, and a spec sheet of
 * outcomes underneath. The others are cards with the same content. Every
 * outcome and every technology is in the markup either way. */
const props = defineProps<{ project: Project }>()

const { uiCopy } = useCvData()
const { trackFollowUpClick } = useAnalytics()
const { open } = useScreenshotViewer()

const kind = computed(() => stageOf(props.project.slug))
const big = computed(() => kind.value !== 'card')
const imageCount = computed(() => props.project.images?.length ?? 0)
const hasImages = computed(() => imageCount.value > 0)

const openViewer = (index: number) => open(props.project, index)
const track = (url: string) => trackFollowUpClick(props.project.title, url)
</script>
