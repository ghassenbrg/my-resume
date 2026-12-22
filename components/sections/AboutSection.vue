<template>
  <section v-if="about" id="about" class="section" tabindex="-1" aria-labelledby="about-title">
    <div class="container">
      <SectionHead id="about" index="01" :title="uiCopy.sections.aboutTitle" />
      <div class="profile">
        <div class="profile__text reveal">
          <p v-for="paragraph in about.paragraphs" :key="paragraph">{{ paragraph }}</p>
        </div>
        <div v-if="about.focus?.length" class="focus reveal">
          <h3 class="subhead">{{ uiCopy.sections.focusTitle }}</h3>
          <ul class="focus__list">
            <li v-for="(item, index) in about.focus" :key="item.title" class="focus__item">
              <span class="focus__num" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
              <h4 class="focus__title">{{ item.title }}</h4>
              <p class="focus__text">{{ item.text }}</p>
              <p class="focus__keywords">{{ item.keywords.join(' · ') }}</p>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import SectionHead from '~/components/ui/SectionHead.vue'

/* Profile: three paragraphs and the four areas of work with their keywords. */
const { cvData, uiCopy } = useCvData()
const about = computed(() => cvData.value?.about ?? null)
</script>
