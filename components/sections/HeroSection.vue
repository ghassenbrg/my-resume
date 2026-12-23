<template>
  <section v-if="hero" id="hero" ref="heroEl" class="bento hero" tabindex="-1" :aria-label="bento.bar.home">
    <!-- Who: name, official title, what the work is, and the ways to follow up. -->
    <article class="tile tile--c t-id" data-tilt="soft" data-amb>
      <!-- The pool of light: it drifts by itself and leans towards the pointer (useHeroSonar.ts). -->
      <span class="t-id__light" aria-hidden="true" />
      <svg class="t-id__rings" viewBox="0 0 380 380" fill="none" aria-hidden="true">
        <circle cx="190" cy="190" r="70" />
        <circle cx="190" cy="190" r="125" />
        <circle cx="190" cy="190" r="182" />
      </svg>
      <p class="status">
        <span class="dot dot--live" aria-hidden="true" />
        <bdi>{{ hero.title }}</bdi>
        <span class="status__sep" aria-hidden="true" />
        <span class="status__where">{{ hero.location }}</span>
      </p>
      <h1 class="t-id__name">
        <template v-for="(line, index) in nameLines" :key="line">
          <template v-if="index">{{ ' ' }}</template><span>{{ line }}</span>
        </template>
      </h1>
      <!-- /ja and /ar write the name in their own script; the Latin spelling stays beside it. -->
      <p v-if="hero.latinName" class="t-id__latin" lang="en" dir="ltr">{{ hero.latinName }}</p>
      <p v-if="hero.headline" class="t-id__headline">{{ hero.headline }}</p>
      <p v-if="hero.tagline" class="t-id__tagline">{{ hero.tagline }}</p>
      <div class="t-id__actions">
        <a class="btn btn--white" :href="cvLink" download @click="trackFollowUpClick(uiCopy.actions.downloadCV, cvLink)">
          <AppIcon name="download" :size="18" />
          {{ uiCopy.actions.downloadCV }}
        </a>
        <a
          v-if="email"
          class="btn btn--ghost t-id__link"
          :href="`mailto:${email}`"
          @click="trackFollowUpClick(uiCopy.actions.email, `mailto:${email}`)"
        >
          <AppIcon name="mail" :size="18" />
          <span>{{ uiCopy.actions.email }}</span>
        </a>
        <a
          v-if="social.linkedin"
          class="btn btn--ghost t-id__link"
          :href="social.linkedin"
          target="_blank"
          rel="noopener noreferrer me"
          @click="trackFollowUpClick(uiCopy.actions.linkedin, social.linkedin)"
        >
          <AppIcon name="linkedin" :size="18" />
          <span>{{ uiCopy.actions.linkedin }}</span>
        </a>
        <a
          v-if="social.github"
          class="btn btn--ghost t-id__link"
          :href="social.github"
          target="_blank"
          rel="noopener noreferrer me"
          @click="trackFollowUpClick(uiCopy.actions.github, social.github)"
        >
          <AppIcon name="github" :size="18" />
          <span>{{ uiCopy.actions.github }}</span>
        </a>
      </div>
    </article>

    <!-- Now: the current employer, and the time it is there. -->
    <article v-if="current" class="tile t-now reveal" data-tilt>
      <a class="t-now__role" :href="`#${jobAnchor(current)}`">
        <span v-if="current.logo" class="logo t-now__logo">
          <img :src="`/${current.logo}`" alt="" width="144" height="144" decoding="async">
        </span>
        <span class="t-now__text">
          <span class="t-now__eyebrow"><span class="dot" aria-hidden="true" />{{ uiCopy.hero.currentlyAt }}</span>
          <strong class="t-now__company">{{ current.company }}</strong>
          <span class="t-now__since"><bdi>{{ current.position }}</bdi><span class="sr-only">, </span><span>{{ since }}</span></span>
        </span>
      </a>
      <FukuokaClock />
    </article>

    <!-- Three countries, as the stops of one line, the current one first like the
         rest of the résumé. Each stop leads to its role. `--n` counts from the
         oldest stop, the order the stops pop in and the dot travels. -->
    <article class="tile tile--c t-path reveal" data-tilt data-amb>
      <p class="fact">
        <span class="num">{{ places.length }}</span>
        <span class="fact__label">{{ bento.facts.countries }}</span>
      </p>
      <ol class="route">
        <li v-for="(place, index) in route" :key="place.city" :class="{ 'is-here': place.current }" :style="{ '--n': route.length - 1 - index }">
          <a :href="`#${place.anchor}`">
            <b>{{ cityName(place.city) }}</b>
            <span>{{ countryOf(place.location) }} · <bdi>{{ place.years }}</bdi></span>
            <span><em>{{ place.employers.map(shortCompany).join(listComma) }}</em></span>
          </a>
        </li>
      </ol>
    </article>

    <article class="tile tile--c t-years reveal" data-tilt>
      <p class="t-years__label">
        <span class="sr-only">{{ years }}&nbsp;</span>{{ bento.facts.years }}
      </p>
      <span class="num" aria-hidden="true">{{ years }}</span>
    </article>

    <a v-if="certification" class="tile t-ocp reveal" href="#education" data-tilt>
      <img v-if="certification.image" :src="certification.image" alt="" width="216" height="216" decoding="async">
      <p>{{ certification.name }}<span>{{ certification.issuer }} · {{ certification.date }}</span></p>
    </a>

    <!-- Six products, as a dock of their own icons. -->
    <article v-if="products.length" class="tile t-dock reveal" data-amb>
      <p class="fact">
        <span class="num">{{ products.length }}</span>
        <span class="fact__label">{{ bento.facts.products }}<span>{{ bento.facts.productsWhere }}</span></span>
      </p>
      <!-- A dock to run a pointer or a finger along (useDockScrub.ts). -->
      <ul ref="dockEl" class="dock seq" :aria-label="uiCopy.hero.products">
        <li v-for="product in products" :key="product.slug">
          <a :href="`#work-${product.slug}`" draggable="false">
            <span class="dock__lift">
              <span class="app" :class="`app--${product.slug}`">
                <img :src="product.icon" alt="" width="192" height="192" decoding="async" draggable="false">
              </span>
            </span>
            <bdi>{{ product.title }}</bdi>
          </a>
        </li>
      </ul>
      <a class="t-dock__go" href="#projects" :aria-label="bento.facts.seeWork">
        <AppIcon name="arrow" :size="20" />
      </a>
    </article>

    <!-- One ring, sent out from wherever a tile is tapped. Decoration only. -->
    <span class="sonar" aria-hidden="true"><span class="sonar__ring" /></span>
  </section>
</template>

<script setup lang="ts">
import FukuokaClock from '~/components/hero/FukuokaClock.vue'
import AppIcon from '~/components/ui/AppIcon.vue'
import { jobAnchor } from '~/composables/usePlaces'
import type { PlaceCity } from '~/composables/usePlaces'
import { fill, getBentoCopy } from '~/data/bento'
import { formatMonthYear } from '~/utils/cvFormat'
import type { Experience, Project } from '~/types/cv'

/* The first screen: a home screen of widgets. Each fact of the résumé is a
 * tile with one job. Everything shown comes from the résumé data; only the
 * short labels beside the numbers are interface strings (data/bento.ts). */
const { cvData, cvConfig, cvLink, uiCopy, activeLanguage } = useCvData()
const { trackFollowUpClick } = useAnalytics()
const bento = computed(() => getBentoCopy(activeLanguage.value))
const places = usePlaces()
/* The route card lists the places newest first. */
const route = computed(() => [...places.value].reverse())

/* The first screen answers a touch, and the dock swells under a pointer or a
 * finger. Both only add motion: the tiles and links work without them. */
const heroEl = ref<HTMLElement | null>(null)
const dockEl = ref<HTMLElement | null>(null)
useHeroSonar(heroEl)
useDockScrub(dockEl)
const cityName = (city: PlaceCity) => uiCopy.value.hero.cities[city]

const hero = computed(() => cvData.value?.hero ?? null)
const email = computed(() => cvConfig.value?.contact.email ?? '')
const social = computed(() => cvConfig.value?.social ?? { github: '', linkedin: '' })

/* The name on two lines: at the space, or after the middle dot of a
 * katakana name. One heading, read as one name. */
const nameLines = computed(() => (hero.value?.name ?? '').replace(/・/g, '・ ').split(/\s+/).filter(Boolean))

const current = computed((): Experience | null => cvData.value?.experience.find((entry: Experience) => !entry.endDate) ?? null)
const since = computed(() =>
  current.value ? fill(bento.value.now.since, { date: formatMonthYear(current.value.startDate, activeLanguage.value) }) : '',
)

// Years of experience as the résumé states them (its first key figure).
const years = computed(() => {
  const stated = cvData.value?.about.highlights?.[0]?.value
  return stated && /^\d+$/.test(stated) ? stated : String(cvData.value?.about.stats.yearsExperience ?? '')
})

const certification = computed(() => cvData.value?.certifications[0] ?? null)
const products = computed(() =>
  (cvData.value?.projects ?? []).filter((project: Project) => project.featured && project.slug && project.icon),
)

// "Tunis, Tunisia" → "Tunisia"; "福岡（日本）" → "日本"; a city state stays as written.
const countryOf = (location: string) => {
  const parts = location.split(/[,،、（(]/).map((part: string) => part.replace(/[）)]/g, '').trim()).filter(Boolean)
  return parts[parts.length - 1] ?? location
}
// "VERMEG for Banking and Insurance" reads as "VERMEG" on a small tile.
const shortCompany = (company: string) => company.split(' for ')[0]
const listComma = computed(() => (activeLanguage.value === 'jp' ? '、' : activeLanguage.value === 'ar' ? '، ' : ', '))
</script>
