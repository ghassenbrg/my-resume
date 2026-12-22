<template>
  <span class="frame" :class="[`frame--${image.frame}`, variant ? `frame--${variant}` : '']">
    <span class="frame__shell">
      <span v-if="image.frame === 'browser'" class="frame__bar" aria-hidden="true"><i></i><i></i><i></i></span>
      <img
        :src="image.src"
        :alt="image.alt"
        :width="image.width"
        :height="image.height"
        :loading="eager ? 'eager' : 'lazy'"
        decoding="async"
      >
    </span>
  </span>
</template>

<script setup lang="ts">
import type { ProjectImage } from '~/types/cv'

/* One screenshot in its device frame: a browser bar, a phone bezel, or the
 * bare image for captures that already show their own window. */
defineProps<{
  image: ProjectImage
  /** Role inside a composition: the main capture or the one floating over it. */
  variant?: 'main' | 'float'
  eager?: boolean
}>()
</script>
