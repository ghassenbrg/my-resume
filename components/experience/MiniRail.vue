<template>
  <!-- A role's company projects. On a phone the cards sit in one side-scrolling
       row; the count beside the heading says where the reader is in it. -->
  <div class="company-projects mini-rail">
    <div class="mini-rail__head">
      <h4 class="subhead">{{ title }}</h4>
      <p v-if="count > 1" class="mini-rail__pos" aria-hidden="true">
        <span class="mini-rail__ticks">
          <i v-for="n in count" :key="n" :class="{ 'is-on': n - 1 === current }" />
        </span>
        <bdi>{{ position }}</bdi>
      </p>
    </div>
    <ul ref="list" class="company-projects__grid mini-rail__list">
      <slot />
    </ul>
  </div>
</template>

<script setup lang="ts">
import { fillFx, getExperienceFxCopy } from '~/data/fx/experience'

const props = defineProps<{ title: string; count: number }>()

const { activeLanguage } = useCvData()

const list = ref<HTMLElement | null>(null)
const current = ref(0)
const position = computed(() =>
  fillFx(getExperienceFxCopy(activeLanguage.value).position, { i: current.value + 1, n: props.count }),
)

let observer: IntersectionObserver | null = null

onMounted(() => {
  const root = list.value
  if (!root || !('IntersectionObserver' in window)) return
  const cards: Element[] = Array.from(root.children)
  const shown = new Set<number>()
  // The first card that is mostly in view is the one being read; at the end of the row, the last.
  observer = new IntersectionObserver(
    (entries: IntersectionObserverEntry[]) => {
      for (const entry of entries) {
        const index = cards.indexOf(entry.target)
        if (entry.isIntersecting) shown.add(index)
        else shown.delete(index)
      }
      if (root.scrollWidth <= root.clientWidth + 1 || !shown.size) return
      const atEnd = Math.abs(root.scrollLeft) + root.clientWidth >= root.scrollWidth - 4
      current.value = atEnd ? cards.length - 1 : Math.min(...shown)
    },
    { root, threshold: 0.6 },
  )
  cards.forEach((card: Element) => observer?.observe(card))
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
})
</script>
