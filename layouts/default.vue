<template>
  <div class="app-shell">
    <a class="skip-link" href="#main-content">{{ uiCopy.a11y.skipToContent }}</a>
    <div class="wrap">
      <AppBar />
      <main id="main-content" tabindex="-1">
        <slot />
      </main>
      <AppFooter />
    </div>
    <TabBar />
    <ToTop />
    <ScreenshotViewer />
  </div>
</template>

<script setup lang="ts">
import AppBar from '~/components/layout/AppBar.vue'
import AppFooter from '~/components/layout/AppFooter.vue'
import TabBar from '~/components/layout/TabBar.vue'
import ToTop from '~/components/layout/ToTop.vue'
import ScreenshotViewer from '~/components/work/ScreenshotViewer.vue'

const { uiCopy, activeLanguage, cvData, cvConfig, loadConfig } = useCvData()
const { theme, hasStoredPreference } = useTheme()

// One scroll listener says which section is in view (top bar, tab bar, analytics).
useActiveSectionWatcher()
// Tiles below the first screen settle in as they arrive; re-scan when the
// content is rendered again (language change).
useRevealObserver(() => `${activeLanguage.value}-${cvData.value ? '1' : '0'}`)
// Tiles marked `data-tilt` lean towards the pointer or the finger (one set of listeners).
useTilePress()

onMounted(async () => {
  await loadConfig()

  // Without a saved choice the system setting decides (see useTheme); a dark
  // default in the config still applies, but is not recorded as a choice.
  if (!hasStoredPreference.value && cvConfig.value?.theme.default === 'dark') {
    theme.value = 'dark'
  }
})
</script>
