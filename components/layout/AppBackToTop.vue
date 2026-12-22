<template>
  <button
    class="back-top no-print"
    :class="{ show }"
    type="button"
    :aria-label="uiCopy.actions.backToTop"
    :tabindex="show ? 0 : -1"
    @click="scrollToTop"
  >
    <AppIcon name="up" :size="18" />
  </button>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'

const { uiCopy } = useCvData()
const show = ref(false)

// Shown only while scrolling back up, so it never sits on the text being read.
let lastY = 0
const onScroll = () => {
  const y = window.scrollY
  if (y < 700) show.value = false
  else if (y < lastY - 4) show.value = true
  else if (y > lastY + 4) show.value = false
  lastY = y
}

const scrollToTop = () => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
  document.getElementById('hero')?.focus({ preventScroll: true })
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
})
</script>
