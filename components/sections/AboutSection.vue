<template>
  <section v-if="about" id="about" class="sec" tabindex="-1" aria-labelledby="about-title">
    <SectionHead id="about" :title="uiCopy.sections.aboutTitle" />
    <div class="bento about">
      <article class="tile t-profile reveal seq fl-rows">
        <p v-for="(paragraph, index) in about.paragraphs" :key="index">{{ paragraph }}</p>
      </article>
      <!-- The four areas of work, with the words a reader would search for. -->
      <template v-if="about.focus?.length">
        <h3 class="sr-only">{{ uiCopy.sections.focusTitle }}</h3>
        <article
          v-for="(focus, index) in about.focus"
          :key="focus.title"
          class="tile t-focus reveal"
          data-tilt
          :data-tone="TONES[index % TONES.length]"
          :style="{ '--i': index + 1 }"
        >
          <h4>
            <i class="fl-stamp" aria-hidden="true"><AppIcon :name="ICONS[index % ICONS.length]" :size="19" :stroke-width="2.1" /></i>
            {{ focus.title }}
          </h4>
          <p>{{ focus.text }}</p>
          <ul class="chips seq fl-pops">
            <li v-for="keyword in focus.keywords" :key="keyword" class="chip"><bdi>{{ keyword }}</bdi></li>
          </ul>
        </article>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import SectionHead from '~/components/ui/SectionHead.vue'

/* Profile: the three paragraphs of the résumé in one white tile, and the four
 * areas of work as small tiles beside it. Ink and white; the only colour is
 * the small mark of each area. */
const { cvData, uiCopy } = useCvData()
const about = computed(() => cvData.value?.about ?? null)

const ICONS = ['api', 'cloud', 'gauge', 'spark']
const TONES = ['brand', 'sun', 'tang', 'mint']
</script>
