<template>
  <section v-if="experience.length" id="experience" class="sec" tabindex="-1" aria-labelledby="experience-title">
    <SectionHead id="experience" :title="uiCopy.sections.experienceTitle" :lead="uiCopy.sections.experienceLead" />
    <div class="bento exp">
      <CareerTimeline />
      <ExperienceEntry v-for="(exp, index) in experience" :key="exp.startDate" :exp="exp" :variant="variantOf(exp, index)" />
    </div>
  </section>
</template>

<script setup lang="ts">
import CareerTimeline from '~/components/experience/CareerTimeline.vue'
import ExperienceEntry from '~/components/sections/ExperienceEntry.vue'
import SectionHead from '~/components/ui/SectionHead.vue'
import type { Experience } from '~/types/cv'

/* Experience reads as a record: the timeline, then every role in full,
 * newest first. The current role takes the full width; a role with company
 * projects takes the full width too; the others sit side by side. */
const { cvData, uiCopy } = useCvData()
const experience = computed((): Experience[] => cvData.value?.experience ?? [])
const variantOf = (exp: Experience, index: number) => (index === 0 ? 'featured' : exp.projects?.length ? 'wide' : 'half')
</script>
