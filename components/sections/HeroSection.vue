<template>
  <section v-if="hero" id="hero" class="hero" tabindex="-1" aria-labelledby="hero-name">
    <div class="container hero__grid">
      <div class="hero__copy">
        <div class="hero-line">
          <p class="eyebrow" :class="{ 'is-covered': board }">
            <span class="eyebrow__parts">
              <span class="eyebrow__part"><span class="hero__status" aria-hidden="true"></span>{{ hero.title }}</span>
              <span v-if="currentEmployer" class="eyebrow__part">{{ uiCopy.hero.currentlyAt }} {{ currentEmployer }}</span>
              <span class="eyebrow__part">{{ hero.location }}</span>
            </span>
          </p>
          <!-- While the globe replays the route, a copy of the line above
               flips like a departure line: the city, the years, the employers.
               The real line stays where it is for readers and parsers. -->
          <p
            v-if="board"
            class="eyebrow hero-board"
            :class="{ 'hero-board--segments': !flipsLetters }"
            aria-hidden="true"
          >
            <span
              v-for="line in board"
              :key="line.id"
              class="eyebrow__parts hero-board__line"
              :class="line.leaving ? 'is-out' : 'is-in'"
              :data-place="line.city"
            >
              <span
                v-for="(part, index) in line.parts"
                :key="index"
                class="eyebrow__part"
                :style="{ '--i': part[0]?.index ?? 0 }"
              >
                <span v-if="index === 0" class="hero__status"></span>
                <span class="hero-board__text">
                  <span
                    v-for="cell in part"
                    :key="cell.index"
                    class="hero-board__cell"
                    :style="{ '--i': cell.index }"
                  >{{ cell.text }}</span>
                </span>
              </span>
            </span>
          </p>
        </div>
        <h1 id="hero-name" class="hero__name"><span class="hero__name-local">{{ hero.name }}</span> <span v-if="hero.latinName" class="hero__name-latin" lang="en" dir="ltr">{{ hero.latinName }}</span></h1>
        <p v-if="hero.headline" class="hero__headline">{{ hero.headline }}</p>
        <p v-if="hero.tagline" class="hero__tagline">{{ hero.tagline }}</p>

        <div class="hero__actions">
          <a
            v-if="cvLink"
            class="button button--primary"
            :href="cvLink"
            download
            @click="trackFollowUpClick(uiCopy.actions.downloadCV, cvLink)"
          >
            <AppIcon name="download" :size="16" />
            {{ uiCopy.actions.downloadCV }}
          </a>
          <a
            v-if="email"
            class="button button--secondary"
            :href="`mailto:${email}`"
            @click="trackFollowUpClick(uiCopy.actions.email, `mailto:${email}`)"
          >
            <AppIcon name="mail" :size="16" />
            {{ uiCopy.actions.email }}
          </a>
          <a
            v-if="social.linkedin"
            class="button button--secondary"
            :href="social.linkedin"
            target="_blank"
            rel="noopener noreferrer me"
            @click="trackFollowUpClick(uiCopy.actions.linkedin, social.linkedin)"
          >
            <AppIcon name="linkedin" :size="15" />
            {{ uiCopy.actions.linkedin }}
          </a>
          <a
            v-if="social.github"
            class="button button--secondary"
            :href="social.github"
            target="_blank"
            rel="noopener noreferrer me"
            @click="trackFollowUpClick(uiCopy.actions.github, social.github)"
          >
            <AppIcon name="github" :size="15" />
            {{ uiCopy.actions.github }}
          </a>
        </div>
      </div>

      <HeroGlobe class="hero__globe" :place="hero.location" @route="onRoute" />

      <!-- In the same grid as the name and the globe, so each screen size can
           place the four facts where they fit: a row, a list or a side rail. -->
      <dl v-if="highlights.length" class="facts hero__facts">
        <div v-for="highlight in highlights" :key="highlight.label" class="fact">
          <dt class="fact__label">{{ highlight.label }}</dt>
          <dd class="fact__value">{{ highlight.value }}</dd>
        </div>
      </dl>
    </div>

    <div class="container">
      <div class="hero__rows">
        <div v-if="employers.length" class="employers">
          <p class="employers__label">{{ uiCopy.hero.workedWith }}</p>
          <ul class="employers__list">
            <li v-for="employer in employers" :key="employer.name" class="employers__item">
              <span v-if="employer.logo" class="logo-tile">
                <img :src="`/${employer.logo}`" alt="" width="32" height="32" loading="lazy">
              </span>
              {{ employer.name }}
            </li>
          </ul>
        </div>

        <!-- Shortcuts to the product write-ups further down the page. -->
        <nav v-if="products.length" class="employers employers--products" :aria-label="uiCopy.hero.products">
          <p class="employers__label" aria-hidden="true">{{ uiCopy.hero.products }}</p>
          <ul class="employers__list employers__list--shortcuts">
            <li v-for="product in products" :key="product.slug">
              <a class="shortcut" :href="`#work-${product.slug}`" :style="product.accent ? { '--tint': product.accent } : undefined">
                <img :src="product.icon" alt="" width="28" height="28" loading="lazy">
                {{ product.title }}
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import HeroGlobe from '~/components/hero/HeroGlobe.vue'
import type { Project } from '~/types/cv'
import type { Place, PlaceCity } from '~/composables/usePlaces'

/* Opening screen: who, what, where, the globe of the three countries, the
 * four headline facts, the employers and shortcuts to the products, with the
 * CV download as the primary action. */
const { cvData, cvConfig, cvLink, uiCopy, activeLanguage } = useCvData()
const places = usePlaces()
const { trackFollowUpClick } = useAnalytics()

const hero = computed(() => cvData.value?.hero ?? null)
const highlights = computed(() => cvData.value?.about.highlights ?? [])
const social = computed(() => cvConfig.value?.social ?? { github: '', linkedin: '' })
const email = computed(() => cvConfig.value?.contact.email ?? '')
const currentEmployer = computed(() => cvData.value?.experience.find((entry) => !entry.endDate)?.company ?? '')
const products = computed(() =>
  (cvData.value?.projects ?? [])
    .filter((project: Project) => project.featured && project.slug && project.icon)
    .map((project: Project) => ({ slug: project.slug, icon: project.icon, title: project.title, accent: project.accent })),
)
// "VERMEG for Banking and Insurance" reads as "VERMEG" beside a logo.
const shortName = (company: string): string => company.split(' for ')[0]
const employers = computed(() =>
  (cvData.value?.experience ?? []).map((entry) => ({
    name: shortName(entry.company),
    logo: entry.logo,
  })),
)

/* --- The departure line ---
 * While the globe replays the route, the line above the name shows the trip
 * so far: "Tunis / 2019–2024 / VERMEG", then Luxembourg, and when the route
 * lands on the current place it turns back into the real line. Every word of
 * it comes from the résumé data through `usePlaces()`.
 *
 * Latin text flips letter by letter. Arabic letters join and Japanese has no
 * letter rhythm to flip, so there whole words flip instead. */
interface BoardCell {
  text: string
  /** Position along the line, for the stagger. */
  index: number
}
interface BoardLine {
  id: number
  city: PlaceCity | null
  parts: BoardCell[][]
  leaving: boolean
}
const board = ref<BoardLine[] | null>(null)
const flipsLetters = computed((): boolean => activeLanguage.value === 'en' || activeLanguage.value === 'fr')
const RTL_LETTERS = /[\u0590-\u08ff]/
let lineId = 0
let boardTimer = 0

const lineOf = (city: PlaceCity | null, texts: string[]): BoardLine => {
  let index = 0
  const parts = texts.map((text: string) => {
    let pieces: string[]
    if (flipsLetters.value) pieces = Array.from(text)
    // A Latin name or a range of years inside Arabic stays one piece, in its own order.
    else if (activeLanguage.value === 'ar' && !RTL_LETTERS.test(text)) pieces = [text]
    else pieces = text.match(/\S+\s*/g) ?? [text]
    return pieces.map((piece: string): BoardCell => ({ text: piece, index: index++ }))
  })
  lineId += 1
  return { id: lineId, city, parts, leaving: false }
}
/* The same three parts as the real line above, in the same order. */
const realLine = (): BoardLine =>
  lineOf(
    null,
    [
      hero.value?.title ?? '',
      currentEmployer.value ? `${uiCopy.value.hero.currentlyAt} ${currentEmployer.value}` : '',
      hero.value?.location ?? '',
    ].filter(Boolean),
  )
const placeLine = (place: Place): BoardLine =>
  lineOf(place.city, [
    uiCopy.value.hero.cities[place.city],
    place.years.replace(/\s*–\s*/g, '–'),
    place.employers.map(shortName).join(' · '),
  ])

const clearBoard = () => {
  window.clearTimeout(boardTimer)
  board.value = null
}
const onRoute = (city: PlaceCity | null) => {
  const place = places.value.find((item: Place) => item.city === city)
  if (!place) {
    clearBoard()
    return
  }
  window.clearTimeout(boardTimer)
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (calm) {
    // No flipping: the line swaps its text, and the last stop is the real line.
    board.value = place.current ? null : [placeLine(place)]
    return
  }
  const shown: BoardLine = board.value?.[board.value.length - 1] ?? realLine()
  const next = place.current ? realLine() : placeLine(place)
  board.value = [{ ...shown, leaving: true }, next]
  if (!place.current) return
  // Back on the current place: once the last letter has landed, the copy leaves.
  const cells = next.parts.reduce((count: number, part: BoardCell[]) => count + part.length, 0)
  boardTimer = window.setTimeout(clearBoard, cells * (flipsLetters.value ? 18 : 45) + 420)
}
// The copy is in one language: a switch mid-replay goes back to the real line.
watch(activeLanguage, clearBoard)
onBeforeUnmount(() => window.clearTimeout(boardTimer))
</script>
