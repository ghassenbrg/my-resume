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
            <li v-for="(item, index) in about.focus" :key="item.title" class="focus__item" data-fx="spot">
              <span class="focus__num" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
              <h4 class="focus__title">{{ item.title }}</h4>
              <p class="focus__text">{{ item.text }}</p>
              <p class="focus__keywords">{{ item.keywords.join(' · ') }}</p>
            </li>
          </ul>
        </div>
      </div>

      <div v-if="places.length" class="places-block">
        <h3 class="subhead">{{ uiCopy.sections.placesTitle }}</h3>
        <ol class="places">
          <li v-for="(place, index) in places" :key="place.city" class="place reveal" :data-place="place.city">
            <a class="place__link" :href="`#${place.anchor}`">
              <span class="place__art" data-fx="tilt">
                <img
                  :src="`/art/${place.city}-768.webp`"
                  :srcset="`/art/${place.city}-768.webp 768w, /art/${place.city}-1536.webp 1536w`"
                  sizes="(max-width: 760px) 78vw, 380px"
                  alt=""
                  width="768"
                  height="512"
                  loading="lazy"
                  decoding="async"
                >
              </span>
              <span class="place__caption">
                <span class="mono place__index" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
                <span class="place__name">{{ place.location }}</span>
                <span class="mono">{{ place.years }}</span>
              </span>
              <span class="place__employers">{{ place.employers.join(' · ') }}</span>
            </a>
          </li>
        </ol>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import SectionHead from '~/components/ui/SectionHead.vue'

/* Profile: three paragraphs, the four areas of work with their keywords, and
 * the three places worked in, each with an illustration that links to the
 * role there. The pictures are decoration; the captions are data. */
const { cvData, uiCopy } = useCvData()
const about = computed(() => cvData.value?.about ?? null)
const places = usePlaces()
</script>
