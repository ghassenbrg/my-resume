<template>
  <nav class="dock no-print" :class="{ 'is-away': away }" :aria-label="uiCopy.a11y.primaryNav">
    <span class="dock__route" aria-hidden="true"><span class="route-fill"></span></span>
    <a
      v-for="id in dockIds"
      :key="id"
      :href="`#${id}`"
      :aria-current="isCurrent(id) ? 'true' : undefined"
      @click="onNav(id)"
    >{{ uiCopy.nav[id] }}</a>
    <a
      v-if="cvLink"
      class="dock__cv"
      :href="cvLink"
      download
      :aria-label="uiCopy.actions.downloadCV"
      @click="trackFollowUpClick(uiCopy.actions.downloadCV, cvLink)"
    >
      {{ uiCopy.actions.downloadShort }}
      <AppIcon name="download" :size="14" />
    </a>
  </nav>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import type { NavSectionId } from '~/data/resume-ui'

/* Phones and tablets: the section links sit in a dock within reach of the
 * thumb, with the CV beside them. On an upright phone or a tablet it stays
 * put; on a phone held sideways it steps aside while reading down and returns
 * on the way up (the rule is in the stylesheet). The four stops are the ones that fit a 360px screen
 * in every language; Profile and Education are reached by reading on. */
const dockIds: NavSectionId[] = ['experience', 'projects', 'skills', 'contact']
const { cvLink, uiCopy } = useCvData()
const { trackEvent, trackFollowUpClick } = useAnalytics()
const { activeSection, away } = useFlight()

// A section without its own stop lights the stop before it.
const OWNER: Record<string, NavSectionId> = { education: 'skills' }
const isCurrent = (id: NavSectionId) => (OWNER[activeSection.value] ?? activeSection.value) === id

const onNav = (id: string) => {
  activeSection.value = id
  trackEvent('navigation_click', { section: id })
  void nextTick(() => document.getElementById(id)?.focus({ preventScroll: true }))
}
</script>
