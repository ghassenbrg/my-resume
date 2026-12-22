<template>
  <header class="bar no-print" :class="{ 'is-scrolled': scrolled, 'is-away': away && !langOpen }">
    <div class="wrap bar__in">
      <a class="brand" href="#hero" :aria-label="brandName" @click="onNav('hero')">
        <svg viewBox="0 0 22 22" fill="none" aria-hidden="true">
          <path class="brand__arc" d="M3.5 16.5C5.5 6.5 15 4.5 18.5 11" stroke-width="1.4" stroke-linecap="round" />
          <circle class="brand__from" cx="3.5" cy="16.5" r="1.7" />
          <circle cx="18.5" cy="11" r="2.6" fill="#ff6a3d" />
        </svg>
        <span lang="en" dir="ltr">{{ brandName }}</span>
      </a>

      <nav class="bar__nav" :aria-label="uiCopy.a11y.primaryNav">
        <a
          v-for="id in navIds"
          :key="id"
          :href="`#${id}`"
          :aria-current="activeSection === id ? 'true' : undefined"
          @click="onNav(id)"
        >{{ uiCopy.nav[id] }}</a>
      </nav>

      <div class="bar__tools">
        <!-- Language switch: real links to each translated page. -->
        <nav v-if="availableLanguages.length > 1" class="lang-menu" :aria-label="uiCopy.languageLabel">
          <a
            v-for="language in availableLanguages"
            :key="language.code"
            :href="languagePath(language.code)"
            :hreflang="languageTag(language.code)"
            :lang="languageTag(language.code)"
            :title="language.label"
            :aria-current="language.code === activeLanguage ? 'true' : undefined"
            @click.prevent="selectLanguage(language.code)"
          >{{ shortLabel(language.code) }}</a>
        </nav>
        <!-- Where the four links do not fit: one button that opens the same list. -->
        <div v-if="availableLanguages.length > 1" ref="popRef" class="lang-pop" :class="{ 'is-open': langOpen }">
          <button
            class="lang-pop__btn"
            type="button"
            :aria-label="`${uiCopy.languageLabel}: ${currentLabel}`"
            :aria-expanded="langOpen"
            aria-controls="language-list"
            @click="langOpen = !langOpen"
          >
            <span :lang="languageTag(activeLanguage)">{{ shortLabel(activeLanguage) }}</span>
            <AppIcon name="chevron" :size="13" />
          </button>
          <ul id="language-list" class="lang-pop__list" :inert="!langOpen">
            <li v-for="language in availableLanguages" :key="language.code">
              <a
                :href="languagePath(language.code)"
                :hreflang="languageTag(language.code)"
                :lang="languageTag(language.code)"
                :aria-current="language.code === activeLanguage ? 'true' : undefined"
                @click.prevent="selectLanguage(language.code)"
              >{{ language.label }}</a>
            </li>
          </ul>
        </div>
        <button
          class="icon-btn theme-btn"
          type="button"
          :aria-label="uiCopy.a11y.toggleTheme"
          :aria-pressed="theme === 'dark'"
          @click="toggleTheme"
        >
          <AppIcon :name="theme === 'dark' ? 'sun' : 'moon'" :size="17" />
        </button>
        <a
          v-if="cvLink"
          class="cv-mini"
          :href="cvLink"
          download
          :aria-label="uiCopy.actions.downloadCV"
          @click="trackFollowUpClick(uiCopy.actions.downloadCV, cvLink)"
        >
          {{ uiCopy.actions.downloadShort }}
          <AppIcon name="download" :size="14" />
        </a>
      </div>
    </div>
    <div class="bar__route" aria-hidden="true"><span class="route-fill"></span></div>
  </header>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import { NAV_SECTION_IDS, languagePath, languageTag, languageVisuals, type NavSectionId } from '~/data/resume-ui'

/* Fixed top bar: the name, section links, language switch, theme switch and
 * the CV. Its lower edge is the route so far: it fills as the page is read.
 * Below 1000px the section links move to the dock (AppDock.vue). */
const navIds = [...NAV_SECTION_IDS] as NavSectionId[]
const { cvData, cvLink, uiCopy, activeLanguage, availableLanguages, loadAvailableLanguages, loadConfig, setActiveLanguage } = useCvData()
const { theme, toggleTheme } = useTheme()
const { trackEvent, trackFollowUpClick } = useAnalytics()
const { activeSection, scrolled, away } = useFlight()

// The bar keeps the Latin spelling, so it reads the same in every edition.
const brandName = computed(() => cvData.value?.hero.latinName ?? cvData.value?.hero.name ?? 'Ghassen Bargougui')

// Japanese and Arabic show their own name; a two-letter Latin code would not be read as theirs.
const OWN_SCRIPT_LABELS: Record<string, string> = { jp: '日本語', ar: 'العربية' }
const shortLabel = (code: string) => OWN_SCRIPT_LABELS[code] ?? languageVisuals[code]?.shortLabel ?? code.toUpperCase()
const currentLabel = computed(
  () => availableLanguages.value.find((language: { code: string }) => language.code === activeLanguage.value)?.label ?? '',
)

const langOpen = ref(false)
const popRef = ref<HTMLElement | null>(null)

// Swap the content, then put the language in the address bar so the page can
// be shared and reloaded in that language. The section in view is kept.
const selectLanguage = async (code: string) => {
  langOpen.value = false
  if (code === activeLanguage.value) return
  const hash = activeSection.value === 'hero' ? '' : `#${activeSection.value}`
  await setActiveLanguage(code)
  await navigateTo({ path: languagePath(code), hash }, { replace: true })
}

const onNav = (id: string) => {
  // Native hash navigation scrolls and updates the address.
  activeSection.value = id
  trackEvent('navigation_click', { section: id })
  void nextTick(() => document.getElementById(id)?.focus({ preventScroll: true }))
}

const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && langOpen.value) {
    langOpen.value = false
    popRef.value?.querySelector<HTMLElement>('button')?.focus()
  }
}
const onPointerDown = (event: PointerEvent) => {
  if (langOpen.value && !popRef.value?.contains(event.target as Node)) langOpen.value = false
}
watch(langOpen, (open: boolean) => {
  if (open) void nextTick(() => popRef.value?.querySelector<HTMLElement>('a[aria-current]')?.focus())
})

onMounted(() => {
  void loadAvailableLanguages()
  void loadConfig()
  window.addEventListener('keydown', onKeydown)
  document.addEventListener('pointerdown', onPointerDown)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  document.removeEventListener('pointerdown', onPointerDown)
})
</script>
