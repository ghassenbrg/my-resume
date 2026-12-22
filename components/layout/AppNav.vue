<template>
  <header
    ref="barRef"
    class="topbar no-print"
    :class="{ 'is-scrolled': scrolled, 'is-open': menuOpen, 'is-away': away && !menuOpen, 'is-night': overNight && !menuOpen }"
  >
    <div class="container topbar__inner">
      <a class="brand" href="#hero" @click="handleNavClick('hero')">
        <span class="brand__mark" aria-hidden="true">GB</span>
        <span class="brand__name">{{ name }}</span>
      </a>

      <nav ref="navRef" class="topnav" :class="{ 'topnav--pill': pill.ready }" :aria-label="uiCopy.a11y.primaryNav">
        <span class="topnav__pill" aria-hidden="true" :style="pillStyle"></span>
        <a
          v-for="id in navIds"
          :key="id"
          class="topnav__link"
          :class="{ 'is-active': activeSection === id }"
          :href="`#${id}`"
          :aria-current="activeSection === id ? 'true' : undefined"
          @click="handleNavClick(id)"
        >
          {{ uiCopy.nav[id] }}
        </a>
      </nav>

      <div class="topbar__tools">
        <!-- Language switch: real links to each translated page. -->
        <nav v-if="availableLanguages.length > 1" class="lang-menu" :aria-label="uiCopy.languageLabel">
          <a
            v-for="language in availableLanguages"
            :key="language.code"
            class="lang-menu__item"
            :href="languagePath(language.code)"
            :hreflang="languageTag(language.code)"
            :lang="languageTag(language.code)"
            :title="language.label"
            :aria-current="language.code === activeLanguage ? 'true' : undefined"
            @click.prevent="selectLanguage(language.code)"
          >
            {{ shortLabel(language.code) }}
          </a>
        </nav>

        <!-- Narrow screens: one button names the current language; the list is in the menu. -->
        <button
          v-if="availableLanguages.length > 1"
          class="lang-toggle"
          type="button"
          :aria-label="uiCopy.languageLabel"
          :aria-expanded="menuOpen"
          aria-controls="mobile-navigation"
          @click="toggleLanguages"
        >
          <AppIcon name="globe" :size="15" />
          <span :lang="languageTag(activeLanguage)">{{ compactLabel(activeLanguage) }}</span>
        </button>

        <button
          class="icon-button"
          type="button"
          :aria-label="uiCopy.a11y.toggleTheme"
          :aria-pressed="theme === 'dark'"
          @click="toggleTheme"
        >
          <AppIcon :name="theme === 'dark' ? 'sun' : 'moon'" :size="17" />
        </button>

        <a
          v-if="cvLink"
          class="button button--primary button--sm"
          :href="cvLink"
          download
          :aria-label="uiCopy.actions.downloadCV"
          @click="trackFollowUpClick(uiCopy.actions.downloadCV, cvLink)"
        >
          <AppIcon name="download" :size="14" />
          <span class="button__label">{{ uiCopy.actions.downloadShort }}</span>
        </a>

        <button
          ref="toggleRef"
          class="icon-button menu-toggle"
          type="button"
          :aria-label="menuOpen ? uiCopy.a11y.closeMenu : uiCopy.a11y.openMenu"
          :aria-expanded="menuOpen"
          aria-controls="mobile-navigation"
          @click="menuOpen = !menuOpen"
        >
          <span aria-hidden="true"><i></i><i></i></span>
        </button>
      </div>
    </div>
  </header>

  <div
    id="mobile-navigation"
    ref="menuRef"
    class="mobile-menu no-print"
    :class="{ 'is-open': menuOpen }"
    :inert="!menuOpen"
  >
    <nav class="mobile-menu__links" :aria-label="uiCopy.a11y.primaryNav">
      <a
        v-for="id in navIds"
        :key="id"
        :href="`#${id}`"
        :aria-current="activeSection === id ? 'true' : undefined"
        @click="handleNavClick(id)"
      >
        {{ uiCopy.nav[id] }}
      </a>
    </nav>
    <!-- The same language links as the bar, with full names, for screens where the bar has no room. -->
    <nav v-if="availableLanguages.length > 1" class="mobile-menu__langs" :aria-label="uiCopy.languageLabel">
      <a
        v-for="language in availableLanguages"
        :key="language.code"
        class="mobile-menu__lang"
        :href="languagePath(language.code)"
        :hreflang="languageTag(language.code)"
        :lang="languageTag(language.code)"
        :aria-current="language.code === activeLanguage ? 'true' : undefined"
        @click.prevent="selectLanguageFromMenu(language.code)"
      >
        {{ language.label }}
      </a>
    </nav>
    <div class="mobile-menu__foot">
      <a v-if="cvLink" class="button button--primary" :href="cvLink" download @click="onMobileCvClick">
        <AppIcon name="download" :size="16" />
        {{ uiCopy.actions.downloadCV }}
      </a>
      <a v-if="email" class="button button--secondary" :href="`mailto:${email}`" @click="menuOpen = false">
        <AppIcon name="mail" :size="16" />
        {{ uiCopy.actions.email }}
      </a>
    </div>
  </div>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import { NAV_SECTION_IDS, SECTION_IDS, languagePath, languageTag, languageVisuals, type NavSectionId } from '~/data/resume-ui'

/* Fixed top bar: section links, language switch, theme toggle and the CV
 * download. Below 1080px the section links move into a menu. */
const navIds = [...NAV_SECTION_IDS] as NavSectionId[]

const {
  cvData,
  cvConfig,
  cvLink,
  uiCopy,
  activeLanguage,
  availableLanguages,
  loadAvailableLanguages,
  loadConfig,
  setActiveLanguage,
} = useCvData()
const { theme, toggleTheme } = useTheme()
const { trackEvent, trackFollowUpClick, trackSectionView } = useAnalytics()

const name = computed(() => cvData.value?.hero.name ?? 'Ghassen Bargougui')
const email = computed(() => cvConfig.value?.contact.email ?? '')

const scrolled = ref(false)
// On short screens (a phone held sideways) the bar slides away while reading down.
const away = ref(false)
// The bar takes night colours while it lies over the dark part of Selected work.
const overNight = ref(false)
const menuOpen = ref(false)
const activeSection = ref<string>('hero')
const barRef = ref<HTMLElement | null>(null)
const navRef = ref<HTMLElement | null>(null)
const menuRef = ref<HTMLElement | null>(null)
const toggleRef = ref<HTMLButtonElement | null>(null)
const trackedSections = new Set<string>()

// Japanese and Arabic show their own name; a two-letter Latin code would not be read as theirs.
const OWN_SCRIPT_LABELS: Record<string, string> = { jp: '日本語', ar: 'العربية' }
const shortLabel = (code: string) => OWN_SCRIPT_LABELS[code] ?? languageVisuals[code]?.shortLabel ?? code.toUpperCase()
// The one-button form: a short code, or the language's own short name.
const COMPACT_LABELS: Record<string, string> = { jp: '日本語', ar: 'عربي' }
const compactLabel = (code: string) => COMPACT_LABELS[code] ?? languageVisuals[code]?.shortLabel ?? code.toUpperCase()

// Swap the content, then put the language in the address bar so the page can
// be shared and reloaded in that language. The section in view is kept.
const selectLanguage = async (code: string) => {
  if (code === activeLanguage.value) {
    return
  }
  const hash = activeSection.value === 'hero' ? '' : `#${activeSection.value}`
  await setActiveLanguage(code)
  await navigateTo({ path: languagePath(code), hash }, { replace: true })
}

const handleNavClick = (id: string) => {
  // Native hash navigation scrolls (scroll-behavior: smooth) and updates the URL.
  menuOpen.value = false
  activeSection.value = id
  trackEvent('navigation_click', { section: id })
  void nextTick(() => document.getElementById(id)?.focus({ preventScroll: true }))
}

// The language button opens the menu with the language list in view and focused.
const toggleLanguages = async () => {
  menuOpen.value = !menuOpen.value
  if (!menuOpen.value) {
    return
  }
  await nextTick()
  const current = menuRef.value?.querySelector<HTMLElement>('.mobile-menu__lang[aria-current="true"]')
  current?.scrollIntoView({ block: 'nearest' })
  current?.focus({ preventScroll: true })
}

const selectLanguageFromMenu = async (code: string) => {
  menuOpen.value = false
  await selectLanguage(code)
}

const onMobileCvClick = () => {
  menuOpen.value = false
  toggleRef.value?.focus()
  trackFollowUpClick(uiCopy.value.actions.downloadCV, cvLink.value)
}

/* One highlight slides between the section links instead of each link
 * switching its own background. */
const pill = reactive({ left: 0, width: 0, shown: false, ready: false })
const pillStyle = computed(() => ({
  width: `${pill.width}px`,
  transform: `translateX(${pill.left}px)`,
  opacity: pill.shown ? 1 : 0,
}))
const placePill = () => {
  const active = navRef.value?.querySelector<HTMLElement>('.topnav__link.is-active')
  pill.shown = Boolean(active)
  if (active) {
    pill.left = active.offsetLeft
    pill.width = active.offsetWidth
  }
  pill.ready = true
}
watch([activeSection, activeLanguage], () => void nextTick(placePill))

// Hysteresis keeps the bar background from flickering around one threshold.
const SCROLL_ON = 48
const SCROLL_OFF = 12
let scrollFrame = 0

const updateActiveSection = () => {
  const y = window.scrollY + window.innerHeight * 0.32
  let current = SECTION_IDS[0] as string

  for (const id of SECTION_IDS) {
    const element = document.getElementById(id)

    if (element && element.offsetTop <= y) {
      current = id
    }
  }

  activeSection.value = current

  if (!trackedSections.has(current) && trackSectionView(current)) {
    trackedSections.add(current)
  }
}

let lastY = 0
const SHORT_SCREEN = '(max-height: 500px)'

const evaluateScroll = () => {
  scrollFrame = 0
  const y = window.scrollY

  const nightStart = document.querySelector<HTMLElement>('#projects.night-desk .section__head')
  const nightEnd = document.getElementById('projects')
  const barBottom = barRef.value?.offsetHeight ?? 64
  overNight.value = Boolean(
    nightStart &&
      nightEnd &&
      nightStart.getBoundingClientRect().top < barBottom &&
      nightEnd.getBoundingClientRect().bottom > barBottom + 140,
  )

  // Short screens only: away when moving down past the first screen, back on any move up.
  if (Math.abs(y - lastY) > 6) {
    away.value = y > lastY && y > 160 && window.matchMedia(SHORT_SCREEN).matches
    lastY = y
  }

  if (!scrolled.value && y > SCROLL_ON) {
    scrolled.value = true
  } else if (scrolled.value && y < SCROLL_OFF) {
    scrolled.value = false
  }

  updateActiveSection()
}

const onScroll = () => {
  if (!scrollFrame) {
    scrollFrame = requestAnimationFrame(evaluateScroll)
  }
}

const onKeydown = (event: KeyboardEvent) => {
  if (!menuOpen.value) {
    return
  }

  if (event.key === 'Escape') {
    menuOpen.value = false
    toggleRef.value?.focus()
    return
  }

  if (event.key === 'Tab') {
    // Keep keyboard focus within the bar and the open menu.
    const roots: (HTMLElement | null)[] = [barRef.value, menuRef.value]
    const focusable = roots.flatMap((root) =>
      Array.from(root?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? [])
        .filter((element) => element.tabIndex >= 0 && element.getClientRects().length > 0),
    )
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last?.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first?.focus()
    }
  }
}

watch(menuOpen, (open: boolean) => {
  if (import.meta.client) {
    document.body.style.overflow = open ? 'hidden' : ''
  }
})

// On tablets the menu is a small panel: a press anywhere else closes it.
const onPointerDown = (event: PointerEvent) => {
  if (!menuOpen.value) {
    return
  }
  const target = event.target as Node | null
  if (target && !barRef.value?.contains(target) && !menuRef.value?.contains(target)) {
    menuOpen.value = false
  }
}

const onResize = () => {
  if (menuOpen.value && window.matchMedia('(min-width: 1181px)').matches) {
    menuOpen.value = false
  }
  updateActiveSection()
  placePill()
}

onMounted(() => {
  void loadAvailableLanguages()
  void loadConfig()
  evaluateScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onResize)
  window.addEventListener('keydown', onKeydown)
  document.addEventListener('pointerdown', onPointerDown)
  void nextTick(placePill)
  // Link widths change once the web fonts arrive.
  void document.fonts?.ready.then(placePill)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onResize)
  window.removeEventListener('keydown', onKeydown)
  document.removeEventListener('pointerdown', onPointerDown)
  cancelAnimationFrame(scrollFrame)

  if (import.meta.client) {
    document.body.style.overflow = ''
  }
})
</script>
