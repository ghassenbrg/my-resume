<template>
  <!-- The section links on phones and tablets: a floating tab bar, like an app. -->
  <nav class="tabbar no-print" :aria-label="uiCopy.a11y.primaryNav" :style="{ '--tab': index }" :data-moved="moved ? '' : undefined">
    <span class="tabbar__glider" aria-hidden="true" />
    <a
      v-for="tab in tabs"
      :key="tab.id"
      :href="`#${tab.id}`"
      :aria-current="tab.id === currentTab ? 'true' : undefined"
      @click="onNav(tab.id)"
    >
      <AppIcon :name="tab.icon" :size="21" />
      <span>{{ tab.label }}</span>
    </a>
  </nav>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import { getBentoCopy } from '~/data/bento'

const { uiCopy, activeLanguage } = useCvData()
const { trackEvent } = useAnalytics()
const { active } = useActiveSection()
const bento = computed(() => getBentoCopy(activeLanguage.value))

const tabs = computed(() => [
  { id: 'hero', icon: 'home', label: bento.value.bar.home },
  { id: 'experience', icon: 'case', label: uiCopy.value.nav.experience },
  { id: 'projects', icon: 'apps', label: uiCopy.value.nav.projects },
  { id: 'skills', icon: 'layers', label: uiCopy.value.nav.skills },
  { id: 'contact', icon: 'mail', label: uiCopy.value.nav.contact },
])
// Profile belongs to the first tab, Education to Skills.
const TAB_OF: Record<string, string> = { about: 'hero', education: 'skills' }
const currentTab = computed(() => TAB_OF[active.value] ?? active.value)
const index = computed(() => Math.max(0, tabs.value.findIndex((tab: { id: string }) => tab.id === currentTab.value)))
// Once the reader has changed tab, the icon of each new tab hops as the marker
// lands on it (motion-flow.css); not on the tab the page opens with.
const moved = ref(false)
watch(currentTab, () => {
  moved.value = true
})

const onNav = (id: string) => {
  active.value = id
  trackEvent('navigation_click', { section: id })
  void nextTick(() => document.getElementById(id)?.focus({ preventScroll: true }))
}
</script>
