<template>
  <!-- Decoration: one pop-up card per city, riding beside the roles held there.
       The city, years and employer are real text in each entry. -->
  <div class="stations" aria-hidden="true">
    <div
      v-for="station in stations"
      :key="`${station.city}-${station.from}`"
      class="station-track"
      :class="{ 'is-up': reached >= station.first && active <= station.last, 'is-ahead': reached < station.first }"
      :data-place="station.city"
      :style="{ '--from': station.from, '--span': station.span }"
    >
      <div class="station">
        <div class="station__card">
          <img :src="`/art/${station.city}-384.webp`" :srcset="`/art/${station.city}-384.webp 384w, /art/${station.city}-768.webp 768w`" sizes="(min-width: 2200px) 246px, 192px" alt="" width="768" height="512" loading="lazy" decoding="async">
        </div>
        <p class="station__label">
          <span class="station__no">{{ station.number }}</span>
          <span class="station__name">{{ station.name }}</span>
          <span class="station__years">{{ station.years }}</span>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PlaceCity } from '~/composables/usePlaces'

/* A station is a run of consecutive roles in the same city, so a city that
 * holds two roles gets one card that rides across both. */
export interface Station {
  city: PlaceCity
  name: string
  number: string
  years: string
  /** Row of the first role, counted from 1, and how many roles it covers. */
  from: number
  span: number
  /** Index of the first and the last role it covers. */
  first: number
  last: number
}

/* `reached` is the last role that has come into view from below, `active`
 * the role being read. A card stands from the moment its first role arrives
 * until the reader has moved on to the next city. */
defineProps<{ stations: Station[]; active: number; reached: number }>()
</script>
