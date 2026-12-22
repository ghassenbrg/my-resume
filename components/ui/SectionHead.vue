<template>
  <header class="sec-head reveal" :style="{ '--leg': (step / total).toFixed(4) }">
    <span class="ticks" aria-hidden="true"><i></i></span>
    <div class="sec-row">
      <h2>{{ title }}</h2>
      <p v-if="lead">{{ lead }}</p>
    </div>
  </header>
</template>

<script setup lang="ts">
/* A section's title under a chart rule. The rule is the route so far: its
 * lit part ends further east with every section and reaches the far end at
 * Contact, where the sun comes up. */
withDefaults(defineProps<{ title: string; lead?: string; step: number; total?: number }>(), { total: 6, lead: undefined })
</script>
