<template>
  <header class="section__head reveal">
    <p class="section__index" aria-hidden="true">{{ index }}</p>
    <h2 :id="`${id}-title`" class="section__title">{{ title }}</h2>
    <p v-if="lead" class="section__lead">{{ lead }}</p>
  </header>
</template>

<script setup lang="ts">
/* Numbered section heading with an optional one-line lead. */
defineProps<{
  id: string
  index: string
  title: string
  lead?: string
}>()
</script>
