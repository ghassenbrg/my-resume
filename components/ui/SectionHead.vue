<template>
  <!-- The title rises through a slot when the head comes into view
       (motion-flow.css); the two spans are that slot and the line in it. -->
  <div class="sec-head reveal">
    <h2 :id="`${id}-title`"><span class="sec-head__slot"><span class="sec-head__line">{{ title }}</span></span></h2>
    <p v-if="lead">{{ lead }}</p>
  </div>
</template>

<script setup lang="ts">
defineProps<{ id: string; title: string; lead?: string }>()
</script>
