<template>
  <div class="stage__media" :class="`stage__media--${kind}`" :data-scroller="kind === 'lineup' ? '' : undefined">
    <button
      v-for="(shot, order) in shots"
      :key="shot.image.src"
      class="shot"
      :class="`shot--${shot.slot}`"
      type="button"
      :style="{ '--i': order, '--n': shots.length }"
      :title="shot.image.caption"
      @click="emit('open', shot.index)"
    >
      <ScreenshotFrame :image="shot.image" />
    </button>
  </div>
</template>

<script setup lang="ts">
import ScreenshotFrame from '~/components/work/ScreenshotFrame.vue'
import type { StageKind } from '~/data/atlas'
import type { Project, ProjectImage } from '~/types/cv'

/* The pictures of one product, composed for its stage:
 * - orbit: a wide capture with one phone in front of it
 * - lineup: every phone capture in a row along the horizon
 * - desk: an app window with a second capture floating over its corner
 * - card: the lead capture alone
 * Each picture is a button that opens the full-screen viewer at that capture. */
const props = defineProps<{ project: Project; kind: StageKind }>()
const emit = defineEmits<{ open: [index: number] }>()

interface Shot {
  image: ProjectImage
  index: number
  slot: 'wide' | 'phone' | 'float' | 'lead'
}

const shots = computed<Shot[]>(() => {
  const images = props.project.images ?? []
  const all = images.map((image: ProjectImage, index: number) => ({ image, index }))
  const tall = (image: ProjectImage) => image.frame === 'phone' || image.frame === 'panel'
  const wide = all.find((entry) => !tall(entry.image))
  if (props.kind === 'lineup') {
    return all.filter((entry) => entry.image.frame === 'phone').map((entry) => ({ ...entry, slot: 'phone' as const }))
  }
  if (props.kind === 'orbit') {
    const phone = all.find((entry) => entry.image.frame === 'phone')
    return [...(wide ? [{ ...wide, slot: 'wide' as const }] : []), ...(phone ? [{ ...phone, slot: 'phone' as const }] : [])]
  }
  if (props.kind === 'desk') {
    const float = all.find((entry) => entry !== wide && entry.image.frame === 'plain')
    return [...(wide ? [{ ...wide, slot: 'wide' as const }] : []), ...(float ? [{ ...float, slot: 'float' as const }] : [])]
  }
  return all.slice(0, 1).map((entry) => ({ ...entry, slot: 'lead' as const }))
})
</script>
