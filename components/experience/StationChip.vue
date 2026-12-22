<template>
  <!-- Decoration for small screens: says which city and employer the reader is
       in while the entries scroll under the top bar. Not a control. -->
  <div v-if="stop" class="station-chip" aria-hidden="true" :data-place="stop.city">
    <span class="station-chip__crop">
      <Transition name="chip-crop">
        <img :key="stop.city" :src="`/art/${stop.city}-384.webp`" :srcset="`/art/${stop.city}-384.webp 384w, /art/${stop.city}-768.webp 768w`" sizes="48px" alt="" width="768" height="512" loading="lazy" decoding="async">
      </Transition>
    </span>
    <span class="station-chip__text">
      <Transition name="chip-flip" mode="out-in">
        <span :key="index" class="station-chip__line">
          <span class="station-chip__city">{{ stop.name }}</span>
          <span class="station-chip__dot"> · </span>
          <bdi>{{ stop.company }}</bdi>
        </span>
      </Transition>
    </span>
    <bdi class="station-chip__count">{{ position }}</bdi>
  </div>
</template>

<script setup lang="ts">
import type { PlaceCity } from '~/composables/usePlaces'
import { fillFx, getExperienceFxCopy } from '~/data/fx/experience'

export interface Stop {
  city: PlaceCity
  name: string
  company: string
}

const props = defineProps<{ stops: Stop[]; active: number }>()

const { activeLanguage } = useCvData()

// Before the first role reaches the top bar the chip names the first one.
const index = computed(() => Math.min(Math.max(props.active, 0), Math.max(props.stops.length - 1, 0)))
const stop = computed((): Stop | null => props.stops[index.value] ?? null)
const position = computed(() =>
  fillFx(getExperienceFxCopy(activeLanguage.value).position, { i: index.value + 1, n: props.stops.length }),
)
</script>
