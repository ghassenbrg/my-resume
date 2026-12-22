<template>
  <section v-if="featured.length || others.length" id="projects" class="sec" tabindex="-1" aria-labelledby="projects-title">
    <SectionHead id="projects" :title="uiCopy.sections.projectsTitle" :lead="uiCopy.sections.projectsLead" />
    <div class="bento work">
      <ProductTile v-for="project in featured" :key="project.slug ?? project.title" :project="project" />
    </div>

    <template v-if="others.length">
      <h3 class="work__more-title">{{ uiCopy.sections.moreProjectsTitle }}</h3>
      <div class="bento work-more">
        <article v-for="(project, index) in others" :key="project.title" class="tile more reveal" :style="{ '--i': index }">
          <header class="more__head">
            <h4><bdi>{{ project.title }}</bdi></h4>
            <p v-if="project.status" class="pill more__status">{{ project.status }}</p>
          </header>
          <p class="more__role">
            <bdi>{{ project.role }}</bdi><template v-if="project.period"> · <bdi>{{ project.period }}</bdi></template>
          </p>
          <p v-if="project.summary" class="more__sum">{{ project.summary }}</p>
          <ul class="outs">
            <li v-for="outcome in project.outcomes" :key="outcome">{{ outcome }}</li>
          </ul>
          <ul class="chips" :aria-label="uiCopy.sections.technologies">
            <li v-for="tool in project.technologies" :key="tool" class="chip"><bdi>{{ tool }}</bdi></li>
          </ul>
          <p class="more__links">
            <a
              v-if="project.link"
              class="btn btn--ink"
              :href="project.link"
              target="_blank"
              rel="noopener noreferrer"
              @click="trackFollowUpClick(`${project.title}: ${project.linkLabel}`, project.link)"
            >
              <bdi>{{ project.linkLabel ?? uiCopy.actions.viewProject }}</bdi>
              <AppIcon name="arrow-ur" :size="17" :stroke-width="2.1" />
            </a>
            <a
              v-if="project.repo"
              class="btn btn--line"
              :href="project.repo"
              target="_blank"
              rel="noopener noreferrer"
              @click="trackFollowUpClick(`${project.title}: ${uiCopy.actions.sourceCode}`, project.repo)"
            >
              <AppIcon name="github" :size="17" />
              {{ uiCopy.actions.sourceCode }}
            </a>
          </p>
        </article>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import SectionHead from '~/components/ui/SectionHead.vue'
import ProductTile from '~/components/work/ProductTile.vue'
import { PRODUCT_ORDER } from '~/data/bento'
import type { Project } from '~/types/cv'

/* Selected work: each featured product is a tile in its own colour, built
 * from the product (icon, real screens, one detail of its own). The other
 * personal projects follow as two plain tiles. */
const { cvData, uiCopy } = useCvData()
const { trackFollowUpClick } = useAnalytics()

const rank = (project: Project) => {
  const at = PRODUCT_ORDER.indexOf(project.slug ?? '')
  return at < 0 ? PRODUCT_ORDER.length : at
}
const featured = computed((): Project[] =>
  (cvData.value?.projects ?? []).filter((project: Project) => project.featured).sort((a: Project, b: Project) => rank(a) - rank(b)),
)
const others = computed((): Project[] => (cvData.value?.projects ?? []).filter((project: Project) => !project.featured))
</script>
