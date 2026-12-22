<template>
  <span class="frame" :class="`frame--${image.frame}`">
    <span v-if="image.frame === 'browser'" class="frame__bar" aria-hidden="true"><i></i><i></i><i></i><b></b></span>
    <img
      :src="image.src"
      :alt="image.alt"
      :width="image.width"
      :height="image.height"
      :loading="eager ? 'eager' : 'lazy'"
      decoding="async"
      draggable="false"
    >
  </span>
</template>

<script setup lang="ts">
import type { ProjectImage } from '~/types/cv'

/* One screenshot in its device frame: a browser bar, a phone bezel, or the
 * bare image for captures that already show their own window. The frame is
 * as wide as its slot; its height follows from the capture. */
defineProps<{ image: ProjectImage; eager?: boolean }>()
</script>
