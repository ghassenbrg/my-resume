<template>
  <button class="stage" :class="`stage--${composition.layout}`" type="button" :aria-label="openLabel" @click="emit('open')">
    <ScreenshotFrame
      v-for="(image, index) in composition.lead"
      :key="image.src"
      :image="image"
      :variant="composition.layout === 'duo' ? (index === 0 ? 'main' : 'float') : undefined"
    />
  </button>
</template>

<script setup lang="ts">
import ScreenshotFrame from '~/components/work/ScreenshotFrame.vue'
import type { StageComposition } from '~/utils/projectMedia'

/* Lead composition for a project (see utils/projectMedia.ts). One button:
 * clicking anywhere on it opens the screenshot viewer. */
defineProps<{
  composition: StageComposition
  openLabel: string
}>()
const emit = defineEmits<{ open: [] }>()
</script>
