<template>
  <section v-if="projects.length" id="projects" class="section" tabindex="-1" aria-labelledby="projects-title">
    <div class="container">
      <SectionHead
        id="projects"
        index="03"
        :title="uiCopy.sections.projectsTitle"
        :lead="uiCopy.sections.projectsLead"
        art="/art/workbench"
      />

      <div class="works">
        <ProjectCard v-for="project in lead" :key="project.title" :project="project" />
      </div>
      <div v-if="rest.length" class="works works--compact">
        <ProjectCard v-for="project in rest" :key="project.title" :project="project" />
      </div>

      <div v-if="others.length" class="more-projects">
        <h3 class="subhead">{{ uiCopy.sections.moreProjectsTitle }}</h3>
        <ul class="more-projects__grid">
          <li v-for="project in others" :key="project.title" class="mini reveal">
            <h4 class="mini__title">{{ project.title }}</h4>
            <p class="mini__meta">
              {{ [project.role, project.period, project.status].filter(Boolean).join(' · ') }}
            </p>
            <p v-if="project.summary">{{ project.summary }}</p>
            <ul class="bullets">
              <li v-for="outcome in project.outcomes" :key="outcome">{{ outcome }}</li>
            </ul>
            <ul class="chips" :aria-label="uiCopy.sections.technologies">
              <li v-for="technology in project.technologies" :key="technology" class="chip">{{ technology }}</li>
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

/* Personal products: the featured ones as case-study cards with screenshots,
 * the rest as compact entries. Company projects sit with their employer. */
const { cvData, uiCopy } = useCvData()
const { trackFollowUpClick } = useAnalytics()

const projects = computed((): Project[] => cvData.value?.projects ?? [])
const featured = computed(() => projects.value.filter((project: Project) => project.featured))
// The first three get full-width cards; the rest share a row on wide screens.
const lead = computed(() => featured.value.slice(0, 3))
const rest = computed(() => featured.value.slice(3))
const others = computed(() => projects.value.filter((project: Project) => !project.featured))
</script>
