<template>
  <div class="app-shell">
    <a class="skip-link" href="#main-content">{{ uiCopy.a11y.skipToContent }}</a>
    <AppNav />
    <main id="main-content" tabindex="-1">
      <slot />
    </main>
    <AppFooter />
    <AppBackToTop />
    <ScreenshotViewer />
    <SubtitleStrip />
    <AppToast />
  </div>
</template>

<script setup lang="ts">
import AppNav from '~/components/layout/AppNav.vue'
import AppFooter from '~/components/layout/AppFooter.vue'
import AppBackToTop from '~/components/layout/AppBackToTop.vue'
import ScreenshotViewer from '~/components/work/ScreenshotViewer.vue'
import AppToast from '~/components/fx/AppToast.vue'
import SubtitleStrip from '~/components/fx/SubtitleStrip.vue'

const { uiCopy, activeLanguage, cvData, cvConfig, loadConfig } = useCvData()
const { theme, hasStoredPreference } = useTheme()
const { revealVersion } = useRevealController()

// Re-scan reveal targets when the rendered content changes (data arrives,
// language or theme switches re-render sections, or a feature swaps content).
useRevealObserver(
  () =>
    `${activeLanguage.value}-${theme.value}-${cvData.value ? '1' : '0'}-${revealVersion.value}`,
)

// Load the shared config after the first paint.
usePointerFx()
// The Downshelf and Sidefolk notes (see composables/useFxNotes.ts).
useFxNotes()

onMounted(async () => {
  await loadConfig()

  // Without a saved choice the system setting decides (see useTheme); a dark
  // default in the config still applies, but is not recorded as a choice.
  if (!hasStoredPreference.value && cvConfig.value?.theme.default === 'dark') {
    theme.value = 'dark'
  }
})
</script>
