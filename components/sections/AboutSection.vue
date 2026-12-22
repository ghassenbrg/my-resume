<template>
  <section v-if="about" id="about" class="block about" tabindex="-1">
    <div class="wrap">
      <SectionHead :title="uiCopy.sections.aboutTitle" :step="1" />
      <div class="about__text">
        <p v-for="(paragraph, index) in about.paragraphs" :key="index" class="reveal" :class="{ about__lead: index === 0 }" :style="{ '--i': index }">{{ paragraph }}</p>
      </div>

      <div v-if="about.focus?.length" class="focus">
        <h3 class="focus__title reveal">{{ uiCopy.sections.focusTitle }}</h3>
        <ul class="focus__grid">
          <li v-for="(area, index) in about.focus" :key="area.title" class="focus__item reveal" :style="{ '--i': index }">
            <span class="focus__mark num" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
            <h4>{{ area.title }}</h4>
            <p>{{ area.text }}</p>
            <ul class="tags" :aria-label="uiCopy.sections.technologies">
              <li v-for="keyword in area.keywords" :key="keyword">{{ keyword }}</li>
            </ul>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import SectionHead from '~/components/ui/SectionHead.vue'

/* Profile: the three paragraphs of the résumé, the first one set large, and
 * the four areas of work with the keywords a reader would search for. */
const { cvData, uiCopy } = useCvData()
const about = computed(() => cvData.value?.about)
</script>
