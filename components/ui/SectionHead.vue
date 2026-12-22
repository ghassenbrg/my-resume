<template>
  <header class="section__head reveal">
    <p class="section__index" aria-hidden="true">{{ index }}</p>
    <h2 :id="`${id}-title`" class="section__title">{{ title }}</h2>
    <div v-if="lead || art" class="section__side">
      <img
        v-if="art"
        class="section__art"
        :src="`${art}-768.webp`"
        :srcset="`${art}-768.webp 768w, ${art}-1536.webp 1536w`"
        sizes="176px"
        alt=""
        width="768"
        height="512"
        loading="lazy"
        decoding="async"
      >
      <p v-if="lead" class="section__lead">{{ lead }}</p>
    </div>
  </header>
</template>

<script setup lang="ts">
/* Numbered section heading with an optional one-line lead and an optional
 * decorative illustration (a path under /art without size or extension). */
defineProps<{
  id: string
  index: string
  title: string
  lead?: string
  art?: string
}>()
</script>
