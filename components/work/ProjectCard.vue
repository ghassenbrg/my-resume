<template>
  <article
    :id="project.slug ? `work-${project.slug}` : undefined"
    class="work reveal"
    :style="project.accent ? { '--tint': project.accent } : undefined"
  >
    <div v-if="images.length" class="work__media">
      <div class="work__media-inner">
        <ProjectStage data-fx="tilt" :composition="composition" :open-label="openLabel" @open="openViewer(leadIndex)" />

        <!-- A single wide capture leaves room: show the others as tiles. -->
        <div v-if="tiles.length" class="tiles" :class="`tiles--${Math.min(tiles.length, 4) === 3 ? 3 : 2}`">
          <button
            v-for="tile in tiles.slice(0, 4)"
            :key="tile.image.src"
            class="tile"
            type="button"
            :aria-label="`${tile.image.caption ?? project.title}: ${tile.image.alt}`"
            @click="openViewer(tile.index)"
          >
            <img :src="tile.image.src" alt="" :width="tile.image.width" :height="tile.image.height" loading="lazy" decoding="async">
          </button>
        </div>

        <div class="thumbs">
          <template v-if="!tiles.length">
            <button
              v-for="(image, imageIndex) in images"
              :key="image.src"
              class="thumb"
              type="button"
              :aria-label="`${image.caption ?? project.title}: ${image.alt}`"
              @click="openViewer(imageIndex)"
            >
              <img :src="image.src" alt="" :width="image.width" :height="image.height" loading="lazy" decoding="async">
            </button>
          </template>
          <button class="thumbs__count" type="button" @click="openViewer(leadIndex)">
            <AppIcon name="images" :size="15" />
            {{ openLabel }}
          </button>
        </div>
    
      </div>
    </div>

    <div class="work__body">
      <header class="work__head">
        <img v-if="project.icon" class="work__icon" :src="project.icon" alt="" width="52" height="52" loading="lazy">
        <div>
          <h3 class="work__title">{{ project.title }}</h3>
          <p v-if="project.status" class="badge">{{ project.status }}</p>
        </div>
      </header>

      <p v-if="project.summary" class="work__summary">{{ project.summary }}</p>

      <dl class="work__meta">
        <div>
          <dt>{{ uiCopy.meta.role }}</dt>
          <dd>{{ project.role }}<template v-if="project.period"> · {{ project.period }}</template></dd>
        </div>
        <div v-if="project.platforms">
          <dt>{{ uiCopy.meta.platforms }}</dt>
          <dd>{{ project.platforms }}</dd>
        </div>
      </dl>

      <ul class="bullets">
        <li v-for="outcome in project.outcomes" :key="outcome">{{ outcome }}</li>
      </ul>

      <ul class="chips" :aria-label="uiCopy.sections.technologies">
        <li v-for="technology in project.technologies" :key="technology" class="chip">{{ technology }}</li>
      </ul>

      <div v-if="links.length" class="work__links">
        <a
          v-for="(link, linkIndex) in links"
          :key="link.url"
          class="button button--sm"
          :class="linkIndex === 0 ? 'button--primary' : 'button--secondary'"
          :href="link.url"
          target="_blank"
          rel="noopener noreferrer"
          @click="trackFollowUpClick(`${project.title}: ${link.label}`, link.url)"
        >
          <AppIcon v-if="link.icon" :name="link.icon" :size="15" />
          {{ link.label }}
          <AppIcon v-if="!link.icon" name="arrow-ur" :size="14" />
        </a>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import ProjectStage from '~/components/work/ProjectStage.vue'
import type { Project, ProjectImage } from '~/types/cv'
import { composeStage } from '~/utils/projectMedia'

/* Case-study card for one personal product: screenshots on a tinted panel,
 * then what it is, my role, what I built, the stack and where to find it. */
const props = defineProps<{ project: Project }>()

const { uiCopy } = useCvData()
const { trackFollowUpClick } = useAnalytics()
const { open } = useScreenshotViewer()

const images = computed((): ProjectImage[] => props.project.images ?? [])
const composition = computed(() => composeStage(images.value))
const leadIndex = computed(() => Math.max(0, images.value.indexOf(composition.value.lead[0])))
// Tiles only where the stage shows one capture and others remain.
const tiles = computed(() =>
  composition.value.layout === 'solo'
    ? images.value
        .map((image: ProjectImage, index: number) => ({ image, index }))
        .filter(({ image }: { image: ProjectImage }) => !composition.value.lead.includes(image))
    : [],
)
const openLabel = computed(() => uiCopy.value.gallery.open.replace('{n}', String(images.value.length)))

const links = computed(() => [
  ...(props.project.link
    ? [{ url: props.project.link, label: props.project.linkLabel ?? uiCopy.value.actions.viewProject, icon: '' }]
    : []),
  ...(props.project.repo ? [{ url: props.project.repo, label: uiCopy.value.actions.sourceCode, icon: 'github' }] : []),
  ...(props.project.extraLinks ?? []).map((link) => ({ ...link, icon: '' })),
])

const openViewer = (at: number) => open(props.project, at)
</script>
