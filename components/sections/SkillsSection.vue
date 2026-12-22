<template>
  <section v-if="groups.length" id="skills" class="section" tabindex="-1" aria-labelledby="skills-title">
    <div class="container">
      <SectionHead id="skills" index="04" :title="uiCopy.sections.skillsTitle" :lead="uiCopy.sections.skillsLead" />
      <div class="skills">
        <div v-for="[category, skills] in groups" :key="category" class="skill-group reveal">
          <h3 class="skill-group__title">{{ category }}</h3>
          <ul class="chips">
            <li
              v-for="skill in skills"
              :key="skill.name"
              class="chip"
              :class="{ 'chip--core': skill.highlight }"
            >
              {{ skill.name }}<span v-if="skill.highlight" class="sr-only"> ({{ uiCopy.meta.highlighted }})</span>
            </li>
          </ul>
        </div>
      </div>
      <p class="skills__legend">
        <span class="chip chip--core" aria-hidden="true">Java</span>
        {{ uiCopy.meta.highlighted }}
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import SectionHead from '~/components/ui/SectionHead.vue'

/* Skills as plain text grouped by area, so people and parsers read the same
 * list. Core strengths are marked visually and for screen readers. */
const { cvData, uiCopy } = useCvData()
const groups = computed(() => Object.entries(cvData.value?.skills ?? {}))
</script>
