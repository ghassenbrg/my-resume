<template>
  <!-- A round button that floats in once the reader is well down the page and
       takes them back to the top. It stays a real link, so it also works as a
       plain anchor; hidden, it is out of the tab order and unseen by screen readers. -->
  <a
    class="to-top no-print"
    :class="{ 'is-shown': farDown }"
    href="#hero"
    :aria-label="uiCopy.actions.backToTop"
    :title="uiCopy.actions.backToTop"
    :tabindex="farDown ? undefined : -1"
    :aria-hidden="farDown ? undefined : 'true'"
    @click.prevent="toTop"
  >
    <AppIcon name="arrow-up" :size="22" :stroke-width="2.2" />
  </a>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'

const { uiCopy } = useCvData()
const { trackEvent } = useAnalytics()
const { active, farDown } = useActiveSection()

const toTop = () => {
  active.value = 'hero'
  trackEvent('navigation_click', { section: 'hero', source: 'to_top' })
  // The very top of the page, above the first section; the stylesheet decides
  // whether the way there is smooth (not when the reader asked for less motion).
  window.scrollTo({ top: 0 })
  // The button is about to hide: hand the keyboard focus to the first section.
  document.getElementById('hero')?.focus({ preventScroll: true })
}
</script>
