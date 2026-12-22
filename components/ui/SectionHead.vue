<template>
  <div class="sec-head">
    <h2 :id="`${id}-title`">{{ title }}</h2>
    <p v-if="lead">{{ lead }}</p>
  </div>
</template>

<script setup lang="ts">
defineProps<{ id: string; title: string; lead?: string }>()
</script>
