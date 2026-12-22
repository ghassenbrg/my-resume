<template>
  <section v-if="experience.length" id="experience" class="section" tabindex="-1" aria-labelledby="experience-title">
    <div class="container">
      <SectionHead
        id="experience"
        index="02"
        :title="uiCopy.sections.experienceTitle"
        :lead="uiCopy.sections.experienceLead"
      />
      <ol class="jobs">
        <ExperienceEntry v-for="exp in experience" :key="`${exp.company}-${exp.startDate}`" :exp="exp" />
      </ol>
    </div>
  </section>
</template>

<script setup lang="ts">
import ExperienceEntry from '~/components/sections/ExperienceEntry.vue'
import SectionHead from '~/components/ui/SectionHead.vue'

const { cvData, uiCopy } = useCvData()
const experience = computed(() => cvData.value?.experience ?? [])
</script>
