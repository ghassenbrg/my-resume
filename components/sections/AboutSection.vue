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

      <!-- The three places as one route: a small picture per stop, joined in the
           places' colours, each linking to the role there. The pictures ride
           along at full size in the Experience section. -->
      <div v-if="places.length" class="places-block route-block reveal">
        <div class="route-block__head">
          <h3 class="subhead">{{ uiCopy.sections.placesTitle }}</h3>
          <p class="route-block__sum">{{ routeSummary }}</p>
        </div>
        <ol class="route">
          <li
            v-for="(place, index) in places"
            :key="place.city"
            class="route__stop"
            :class="{ 'is-current': place.current }"
            :data-place="place.city"
            :style="{ '--i': index }"
          >
            <a class="route__link" :href="`#${place.anchor}`">
              <span class="route__crop">
                <img :src="`/art/${place.city}-384.webp`" :srcset="`/art/${place.city}-384.webp 384w, /art/${place.city}-768.webp 768w`" sizes="114px" alt="" width="768" height="512" loading="lazy" decoding="async">
              </span>
              <span class="route__text">
                <span class="route__name">
                  <span class="route__index" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
                  {{ place.location }}
                </span>
                <span class="route__years">{{ place.years }}</span>
                <span class="route__employers">{{ place.employers.join(' · ') }}</span>
              </span>
            </a>
          </li>
        </ol>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import SectionHead from '~/components/ui/SectionHead.vue'
import type { Place } from '~/composables/usePlaces'
import { fillFx, getExperienceFxCopy } from '~/data/fx/experience'

/* Profile: three paragraphs, the four areas of work with their keywords, and
 * the three places worked in as a route, each stop linking to the role there.
 * The pictures are decoration; the captions are data. */
const { cvData, uiCopy, activeLanguage } = useCvData()
const about = computed(() => cvData.value?.about ?? null)
const places = usePlaces()

// "3 cities · 4 employers · since 2019", counted from the same entries.
const routeSummary = computed(() =>
  fillFx(getExperienceFxCopy(activeLanguage.value).routeSummary, {
    cities: places.value.length,
    employers: new Set(places.value.flatMap((place: Place) => place.employers)).size,
    year: places.value.map((place: Place) => place.years.slice(0, 4)).sort()[0] ?? '',
  }),
)
</script>
