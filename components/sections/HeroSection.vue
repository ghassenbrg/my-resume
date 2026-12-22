<template>
  <section v-if="hero" id="hero" ref="heroRef" class="hero" :class="{ 'is-lit': lit }" tabindex="-1">
    <div class="hero__stars" aria-hidden="true"><i></i><i></i></div>

    <div class="hero__top wrap">
      <p class="eyebrow">
        <span class="live" aria-hidden="true"></span>
        <b>{{ hero.title }}</b>
        <span v-if="current">{{ atlas.hero.at.replace('{company}', current.company) }}</span>
        <i class="eyebrow__sep" aria-hidden="true"></i>
        <span class="eyebrow__where">{{ hero.location }}</span>
      </p>
      <h1 class="hero__name">
        <span class="hero__name-text"><span v-for="(word, index) in nameWords" :key="word">{{ word }}<template v-if="index < nameWords.length - 1 && !word.endsWith('・')">{{ ' ' }}</template></span></span>
        <span v-if="hero.latinName" class="hero__latin" lang="en">{{ hero.latinName }}</span>
      </h1>
      <p v-if="hero.headline" class="hero__headline">
        <template v-for="(part, index) in headlineParts" :key="index"><span v-if="part === '&'" class="hero__amp">&amp;</span><template v-else>{{ part }}</template></template>
      </p>
      <div class="cta">
        <a v-if="cvLink" class="btn btn-primary" :href="cvLink" download @click="trackFollowUpClick(uiCopy.actions.downloadCV, cvLink)">
          <AppIcon name="download" :size="17" />{{ uiCopy.actions.downloadCV }}
        </a>
        <a v-if="email" class="btn btn-ghost" :href="`mailto:${email}`" @click="trackFollowUpClick(uiCopy.actions.email, `mailto:${email}`)">
          <AppIcon name="mail" :size="17" />{{ uiCopy.actions.email }}
        </a>
        <a v-if="social?.linkedin" class="btn btn-ghost" :href="social.linkedin" target="_blank" rel="noopener me" @click="trackFollowUpClick(uiCopy.actions.linkedin, social.linkedin)">
          <AppIcon name="linkedin" :size="16" />{{ uiCopy.actions.linkedin }}
        </a>
        <a v-if="social?.github" class="btn btn-ghost" :href="social.github" target="_blank" rel="noopener me" @click="trackFollowUpClick(uiCopy.actions.github, social.github)">
          <AppIcon name="github" :size="17" />{{ uiCopy.actions.github }}
        </a>
      </div>
    </div>

    <p v-if="hero.tagline" class="hero__tagline">{{ hero.tagline }}</p>

    <div class="hero__stage" @pointermove="onPointerMove" @pointerleave="onPointerLeave">
      <HeroGlobe variant="wide" :clock="clock" />
      <HeroGlobe variant="tall" :clock="clock" />
      <ul class="facts">
        <li v-for="(fact, index) in facts" :key="index" class="fact">
          <p class="fact__figure">
            <span class="fact__value num">{{ fact.value }}</span>
            <span class="fact__unit">{{ fact.unit }}</span>
            <span v-if="index === productFact" class="pips">
              <a
                v-for="product in products"
                :key="product.slug"
                class="pip"
                :href="`#work-${product.slug}`"
                :style="{ '--c': product.accent }"
                :title="product.title"
                :aria-label="product.title"
              ></a>
            </span>
          </p>
          <p class="fact__text">{{ fact.text }}</p>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import HeroGlobe from '~/components/hero/HeroGlobe.vue'
import { languageLocale } from '~/data/resume-ui'
import type { AboutHighlight, Experience, Project } from '~/types/cv'

/* First screen: who, what, where from and where to. The name and the calls
 * to action sit above the arch of the route; the tagline and the four key
 * facts sit under it. On phones and upright tablets the globe becomes a
 * quarter view and the facts move into its night side. */
const { cvData, cvConfig, cvLink, uiCopy, activeLanguage } = useCvData()
const { trackFollowUpClick } = useAnalytics()
const atlas = useAtlas()

const hero = computed(() => cvData.value?.hero)
const email = computed(() => cvConfig.value?.contact.email ?? '')
const social = computed(() => cvConfig.value?.social)
const current = computed(() => cvData.value?.experience.find((entry: Experience) => !entry.endDate))

// The katakana name breaks after its middle dot; other names break at spaces.
const nameWords = computed(() => {
  const name = hero.value?.name ?? ''
  return name.includes('・') ? name.split(/(?<=・)/) : name.split(' ')
})
const headlineParts = computed(() => (hero.value?.headline ?? '').split(/(&)/))

/* The figures come from the résumé data; the short wording beside them from data/atlas.ts. */
const facts = computed(() =>
  (cvData.value?.about.highlights ?? []).map((item: AboutHighlight, index: number) => ({
    value: item.value,
    unit: atlas.value.hero.facts[index]?.unit ?? '',
    text: atlas.value.hero.facts[index]?.text ?? item.label,
  })),
)
// Shortcuts to the product write-ups, as six small lights beside the product count.
const products = computed(() =>
  (cvData.value?.projects ?? []).filter((project: Project) => project.featured && project.slug),
)
const productFact = computed(() =>
  (cvData.value?.about.highlights ?? []).findIndex((item: AboutHighlight) => Number(item.value) === products.value.length),
)

// Local time in Fukuoka, shown beside the current stop once the page is live.
const clock = ref<string | null>(null)
const tick = () => {
  clock.value = new Intl.DateTimeFormat(languageLocale(activeLanguage.value), {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Tokyo',
  }).format(new Date())
}

/* A fine pointer lights the chart where it points: the position feeds a CSS
 * mask on the line work (see atlas-hero.css). */
const heroRef = ref<HTMLElement | null>(null)
const lit = ref(false)
let frame = 0
let pointer: { x: number; y: number } | null = null
const onPointerMove = (event: PointerEvent) => {
  if (event.pointerType !== 'mouse') return
  pointer = { x: event.clientX, y: event.clientY }
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    const globe = heroRef.value?.querySelector<HTMLElement>('.globe--wide')
    if (!globe || !pointer) return
    const box = globe.getBoundingClientRect()
    if (!box.width) return
    globe.style.setProperty('--mx', `${(pointer.x - box.left).toFixed(0)}px`)
    globe.style.setProperty('--my', `${(pointer.y - box.top).toFixed(0)}px`)
    lit.value = true
  })
}
const onPointerLeave = () => {
  lit.value = false
}

let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  tick()
  timer = setInterval(tick, 20_000)
})
watch(activeLanguage, () => {
  if (clock.value) tick()
})
onBeforeUnmount(() => {
  clearInterval(timer)
  cancelAnimationFrame(frame)
})
</script>
