<template>
  <section v-if="featured.length" id="projects" class="block" tabindex="-1">
    <div class="wrap">
      <SectionHead :title="uiCopy.sections.projectsTitle" :lead="uiCopy.sections.projectsLead" :step="3" />

      <div class="launches">
        <ProjectCard v-for="project in stages" :key="project.title" :project="project" />
      </div>
      <div v-if="cards.length" class="minor" data-scroller>
        <ProjectCard v-for="project in cards" :key="project.title" :project="project" />
      </div>

      <div v-if="others.length" class="more-work">
        <h3 class="more-work__title reveal">{{ uiCopy.sections.moreProjectsTitle }}</h3>
        <div class="more-work__grid" data-scroller>
          <ProjectCard v-for="project in others" :key="project.title" :project="project" />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import SectionHead from '~/components/ui/SectionHead.vue'
import ProjectCard from '~/components/work/ProjectCard.vue'
import { stageOf } from '~/data/atlas'
import type { Project } from '~/types/cv'

/* Selected work: three products on stages of their own, three as cards, and
 * the remaining projects as short entries. */
const { cvData, uiCopy } = useCvData()

const projects = computed<Project[]>(() => cvData.value?.projects ?? [])
const featured = computed(() => projects.value.filter((project: Project) => project.featured))
const stages = computed(() => featured.value.filter((project: Project) => stageOf(project.slug) !== 'card'))
const cards = computed(() => featured.value.filter((project: Project) => stageOf(project.slug) === 'card'))
const others = computed(() => projects.value.filter((project: Project) => !project.featured))
</script>
