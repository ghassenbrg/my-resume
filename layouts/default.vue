<template>
  <div class="app-shell">
    <a class="skip-link" href="#main-content">{{ uiCopy.a11y.skipToContent }}</a>
    <AppNav />
    <main id="main-content" tabindex="-1">
      <slot />
    </main>
    <AppFooter />
    <AppDock />
    <ScreenshotViewer />
  </div>
</template>

<script setup lang="ts">
import AppNav from '~/components/layout/AppNav.vue'
import AppDock from '~/components/layout/AppDock.vue'
import AppFooter from '~/components/layout/AppFooter.vue'
import ScreenshotViewer from '~/components/work/ScreenshotViewer.vue'

const { uiCopy, activeLanguage, cvData, cvConfig, loadConfig } = useCvData()
const { theme, hasStoredPreference } = useTheme()
const { revealVersion } = useRevealController()

// Section in view, bar state and the route line's progress.
useFlightTracker()
// Rows that scroll sideways on small screens stay reachable from the keyboard.
useScrollers(() => `${activeLanguage.value}-${cvData.value ? '1' : '0'}`)

// Re-scan reveal targets when the rendered content changes (data arrives,
// or a language or theme switch re-renders the sections).
useRevealObserver(
  () => `${activeLanguage.value}-${theme.value}-${cvData.value ? '1' : '0'}-${revealVersion.value}`,
)

onMounted(async () => {
  await loadConfig()

  // Without a saved choice the system setting decides (see useTheme); a dark
  // default in the config still applies, but is not recorded as a choice.
  if (!hasStoredPreference.value && cvConfig.value?.theme.default === 'dark') {
    theme.value = 'dark'
  }
})
</script>
