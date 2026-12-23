<template>
  <header ref="barRef" class="bar no-print">
    <a class="brand" href="#hero" :aria-label="`${name} — ${uiCopy.actions.backToTop}`" @click="onNav('hero')">
      <span class="brand__mark" aria-hidden="true">{{ monogram }}</span>
      <span class="brand__full">{{ name }}</span>
      <span class="brand__short">{{ firstName }}</span>
    </a>

    <nav ref="linksRef" class="bar__links" :aria-label="uiCopy.a11y.primaryNav">
      <span class="bar__glider" :style="gliderStyle" aria-hidden="true" />
      <a
        v-for="link in links"
        :key="link.id"
        class="bar__link"
        :href="`#${link.id}`"
        :aria-current="link.id === current ? 'true' : undefined"
        @click="onNav(link.id)"
      >{{ link.label }}</a>
    </nav>

    <div class="bar__tools">
      <!-- Each language is an ordinary link to its own page; the click handler
           swaps the content in place and keeps the section in view. -->
      <nav ref="langRef" class="lang" :aria-label="uiCopy.languageLabel" :data-glide="chip.on ? '' : undefined">
        <!-- One light chip glides to the language that is on. -->
        <span class="lang__chip" :style="chipStyle" aria-hidden="true" />
        <a
          v-for="language in languages"
          :key="language.code"
          :href="language.href"
          :hreflang="language.tag"
          :lang="language.tag"
          :title="language.name"
          :aria-current="language.code === activeLanguage ? 'true' : undefined"
          @click.prevent="selectLanguage(language.code)"
        >{{ language.short }}</a>
      </nav>
      <button
        ref="langButton"
        class="lang-compact"
        type="button"
        :aria-label="languageButtonLabel"
        :aria-expanded="menuOpen"
        aria-controls="lang-menu"
        @click="menuOpen = !menuOpen"
      >
        <AppIcon name="globe" :size="17" />
        <span :lang="languageTag(activeLanguage)">{{ compactLabel }}</span>
      </button>
      <nav v-if="menuOpen" id="lang-menu" ref="menuRef" class="lang-menu" :aria-label="uiCopy.languageLabel">
        <a
          v-for="language in languages"
          :key="language.code"
          :href="language.href"
          :hreflang="language.tag"
          :lang="language.tag"
          :aria-current="language.code === activeLanguage ? 'true' : undefined"
          @click.prevent="selectLanguage(language.code)"
        >
          {{ language.name }}
          <AppIcon v-if="language.code === activeLanguage" name="check" :size="18" :stroke-width="2.4" />
        </a>
      </nav>
      <button class="round-btn theme-btn" type="button" :aria-label="themeLabel" :title="themeLabel" @click="toggleTheme($event)">
        <AppIcon name="moon" :size="19" />
        <AppIcon name="sun" :size="19" />
      </button>
      <a
        class="btn btn--ink bar__cv"
        :href="cvLink"
        download
        :aria-label="uiCopy.actions.downloadCV"
        @click="trackFollowUpClick(uiCopy.actions.downloadCV, cvLink)"
      >
        <AppIcon name="download" :size="18" />
        <bdi>{{ uiCopy.actions.downloadShort }}</bdi>
      </a>
    </div>
  </header>
</template>

<script setup lang="ts">
import { prefersReducedMotion } from '~/composables/useMotion'
import AppIcon from '~/components/ui/AppIcon.vue'
import { fill, getBentoCopy } from '~/data/bento'
import { languageDirection, languageNativeLabels, languagePath, languageTag, languageVisuals } from '~/data/resume-ui'
import type { AvailableLanguage } from '~/types/cv'

/* The top bar: the name, the section links (on wide screens), the language
 * switch, the theme button and the CV. On phones the languages move into a
 * small menu and the section links into the tab bar. */
const { cvData, cvLink, uiCopy, activeLanguage, availableLanguages, loadAvailableLanguages, setActiveLanguage } = useCvData()
const { theme, toggleTheme } = useTheme()
const { trackEvent, trackFollowUpClick } = useAnalytics()
const { active } = useActiveSection()
const bento = computed(() => getBentoCopy(activeLanguage.value))

const name = computed(() => cvData.value?.hero.name ?? 'Ghassen Bargougui')
// The first word of the name, in the page's own script, for narrow bars.
const firstName = computed(() => name.value.split(/[\s・]/)[0] ?? name.value)
// Initials always come from the Latin spelling.
const monogram = computed(() =>
  (cvData.value?.hero.latinName ?? cvData.value?.hero.name ?? 'Ghassen Bargougui')
    .split(/\s+/)
    .map((word: string) => word[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase(),
)

const links = computed(() =>
  (['experience', 'projects', 'skills', 'education', 'contact'] as const).map((id) => ({ id, label: uiCopy.value.nav[id] })),
)
// The first screen and Profile have no link of their own.
const current = computed(() => (links.value.some((link: { id: string }) => link.id === active.value) ? active.value : ''))

// Japanese and Arabic show their own name; a two-letter Latin code would not be read as theirs.
const OWN_SCRIPT: Record<string, string> = { jp: '日本語', ar: 'العربية' }
const languages = computed(() =>
  availableLanguages.value.map(({ code }: AvailableLanguage) => ({
    code,
    tag: languageTag(code),
    href: languagePath(code),
    name: languageNativeLabels[code] ?? code.toUpperCase(),
    short: OWN_SCRIPT[code] ?? languageVisuals[code]?.shortLabel ?? code.toUpperCase(),
  })),
)
const compactLabel = computed(() => OWN_SCRIPT[activeLanguage.value] ?? languageVisuals[activeLanguage.value]?.shortLabel ?? activeLanguage.value.toUpperCase())
const languageButtonLabel = computed(() =>
  fill(bento.value.bar.languageButton, { language: languageNativeLabels[activeLanguage.value] ?? activeLanguage.value }),
)
// Until the page is hydrated the server cannot know the theme: the neutral label is used.
const mounted = ref(false)
const themeLabel = computed(() =>
  !mounted.value ? uiCopy.value.a11y.toggleTheme : theme.value === 'dark' ? bento.value.bar.toLight : bento.value.bar.toDark,
)

/* Swap the content, then put the language in the address bar so the page can
 * be shared and reloaded in that language. The section in view is kept. */
const menuOpen = ref(false)
const langButton = ref<HTMLButtonElement | null>(null)
const menuRef = ref<HTMLElement | null>(null)
const barRef = ref<HTMLElement | null>(null)
/* Where the reader is: the innermost block with an id that the reading line
 * (a third of the way down the screen) crosses, and how far through it the line
 * sits. Ids are the same in every language, so the spot can be found again. */
const READING_LINE = 0.3
type Place = { id: string; ratio: number }
const readPlace = (): Place | null => {
  const line = window.innerHeight * READING_LINE
  let place: Place | null = null
  for (const element of document.querySelectorAll<HTMLElement>('main [id]')) {
    const rect = element.getBoundingClientRect()
    if (rect.height > 0 && rect.top <= line && rect.bottom >= line) {
      place = { id: element.id, ratio: (line - rect.top) / rect.height }
    }
  }
  return place
}
const restorePlace = (place: Place) => {
  const element = document.getElementById(place.id)
  if (!element) return
  const rect = element.getBoundingClientRect()
  const top = window.scrollY + rect.top + place.ratio * rect.height - window.innerHeight * READING_LINE
  window.scrollTo({ top: Math.max(0, top), behavior: 'instant' })
}
/* The new language's text, fonts and pictures settle over a moment (longer on
 * a slow connection): each time the page's height changes, put the reader back
 * on their spot, until they move the page themselves. */
const keepPlace = (place: Place) => {
  let moved = false
  const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const
  const main = document.querySelector('main')
  const sizes = main && 'ResizeObserver' in window ? new ResizeObserver(() => restore()) : null
  const end = () => {
    moved = true
    sizes?.disconnect()
    for (const event of events) window.removeEventListener(event, end)
  }
  const restore = () => { if (!moved) restorePlace(place) }
  for (const event of events) window.addEventListener(event, end, { passive: true, once: true })
  if (main) sizes?.observe(main)
  restore()
  requestAnimationFrame(restore)
  void document.fonts?.ready.then(restore)
  window.setTimeout(end, 4000)
}
const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))
const selectLanguage = async (code: string) => {
  const wasOpen = menuOpen.value
  menuOpen.value = false
  if (wasOpen) langButton.value?.focus({ preventScroll: true })
  if (code === activeLanguage.value) return
  const root = document.documentElement
  const place = window.scrollY > 0 ? readPlace() : null
  const hash = active.value === 'hero' ? '' : `#${active.value}`
  // The text dissolves across (motion-core.css). While `data-swap` is on, tiles
  // that are shown again skip their entrance (useReveal.ts).
  const animated = !prefersReducedMotion()
  root.setAttribute('data-swap', 'out')
  root.setAttribute('data-swapped', '')
  try {
    if (animated) await wait(140)
    await setActiveLanguage(code)
    // The page does not scroll on a language change (see pages/index.vue).
    await navigateTo({ path: languagePath(code), hash }, { replace: true })
    await nextTick()
    if (place) keepPlace(place)
  } finally {
    root.setAttribute('data-swap', 'in')
    window.setTimeout(() => {
      if (root.getAttribute('data-swap') === 'in') root.removeAttribute('data-swap')
    }, 360)
  }
}

const onNav = (id: string) => {
  // The browser scrolls to the anchor itself; focus follows for keyboard and screen-reader users.
  active.value = id
  trackEvent('navigation_click', { section: id })
  void nextTick(() => document.getElementById(id)?.focus({ preventScroll: true }))
}

// ---------- The highlight that slides between the section links ----------
const linksRef = ref<HTMLElement | null>(null)
const glider = reactive({ x: 0, width: 0, shown: false })
const gliderStyle = computed(() => ({
  width: `${glider.width}px`,
  transform: `translateX(${glider.x}px)`,
  opacity: glider.shown ? 1 : 0,
}))
const placeGlider = () => {
  const row = linksRef.value
  const link = row?.querySelector<HTMLElement>('.bar__link[aria-current="true"]')
  glider.shown = Boolean(link)
  if (!row || !link) return
  // offsetLeft is measured from the left edge in both directions; the glider
  // is anchored at the start edge, which is the right one in Arabic.
  const rtl = getComputedStyle(row).direction === 'rtl'
  glider.x = rtl ? link.offsetLeft + link.offsetWidth - row.offsetWidth : link.offsetLeft
  glider.width = link.offsetWidth
}
watch([current, activeLanguage], () => void nextTick(placeGlider))

// ---------- The chip that slides between the languages ----------
const langRef = ref<HTMLElement | null>(null)
const chip = reactive({ x: 0, width: 0, on: false })
const chipStyle = computed(() => ({ width: `${chip.width}px`, transform: `translateX(${chip.x}px)` }))
let chipFrame = 0
const placeChip = () => {
  const link = langRef.value?.querySelector<HTMLElement>('a[aria-current="true"]')
  // The row is not drawn on phones (the languages are in a menu there).
  if (!link || !link.offsetWidth) {
    chip.on = false
    return
  }
  // Measured from the row's left edge in both directions; the chip sits
  // inside the link's clear border.
  const inset = Number.parseFloat(getComputedStyle(link).borderLeftWidth) || 0
  chip.x = link.offsetLeft + inset
  chip.width = link.offsetWidth - inset * 2
  // Shown one frame after its first place, so it does not slide in from the edge.
  if (!chip.on && !chipFrame) {
    chipFrame = requestAnimationFrame(() => {
      chipFrame = requestAnimationFrame(() => {
        chipFrame = 0
        chip.on = true
      })
    })
  }
}
const placeGliders = () => {
  placeGlider()
  placeChip()
}
/* A new language moves the chip to its link. When the page's direction is
 * about to turn (to or from Arabic) the row mirrors a moment later, once the
 * document's own `dir` has changed: wait for that, and take the place without
 * a glide, since every link has just changed sides. */
watch([activeLanguage, languages], () => {
  void nextTick(() => {
    if ((document.documentElement.dir || 'ltr') === languageDirection(activeLanguage.value)) placeChip()
  })
})
let headWatch: MutationObserver | null = null
let rowSizes: ResizeObserver | null = null
const onHeadChange = (records: MutationRecord[]) => {
  if (records.some((record: MutationRecord) => record.attributeName === 'dir')) chip.on = false
  placeGliders()
}

// ---------- The language menu on phones ----------
const onKeydown = (event: KeyboardEvent) => {
  if (menuOpen.value && event.key === 'Escape') {
    menuOpen.value = false
    langButton.value?.focus()
  }
}
const onPointerDown = (event: PointerEvent) => {
  const target = event.target as Node | null
  if (menuOpen.value && target && !menuRef.value?.contains(target) && !langButton.value?.contains(target)) {
    menuOpen.value = false
  }
}
watch(menuOpen, async (open: boolean) => {
  if (!open) return
  await nextTick()
  menuRef.value?.querySelector<HTMLElement>('a[aria-current="true"]')?.focus()
})

onMounted(() => {
  mounted.value = true
  void loadAvailableLanguages()
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', placeGliders, { passive: true })
  document.addEventListener('pointerdown', onPointerDown)
  void nextTick(placeGliders)
  // Link widths change once the web fonts arrive.
  void document.fonts?.ready.then(placeGliders)
  // The page's language and direction are written on <html> a moment after the
  // content changes, and a language's own display face may arrive later still:
  // both move the links, so the highlights are placed again.
  if ('MutationObserver' in window) {
    headWatch = new MutationObserver(onHeadChange)
    headWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['dir', 'lang'] })
  }
  if ('ResizeObserver' in window) {
    rowSizes = new ResizeObserver(placeGliders)
    if (langRef.value) rowSizes.observe(langRef.value)
    if (linksRef.value) rowSizes.observe(linksRef.value)
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', placeGliders)
  document.removeEventListener('pointerdown', onPointerDown)
  cancelAnimationFrame(chipFrame)
  headWatch?.disconnect()
  rowSizes?.disconnect()
})
</script>
