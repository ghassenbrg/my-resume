<template>
  <div class="globe" :class="`globe--${variant}`" :style="boxStyle">
    <!-- Decoration: the planet, its engraved land and the lit route. -->
    <figure class="globe__art" aria-hidden="true">
      <svg class="globe__sky" :viewBox="viewBox" focusable="false">
        <defs>
          <clipPath :id="`${id}-disc`"><circle :cx="g.centre[0]" :cy="g.centre[1]" :r="g.radius" /></clipPath>
          <radialGradient :id="`${id}-body`" gradientUnits="userSpaceOnUse" :cx="g.sun[0]" :cy="g.sun[1]" :r="g.radius * 1.9">
            <stop offset="0" class="s-lit" /><stop offset=".28" class="s-mid" /><stop offset=".7" class="s-dark" /><stop offset="1" class="s-dark" />
          </radialGradient>
          <radialGradient :id="`${id}-dawn`" gradientUnits="userSpaceOnUse" :cx="g.sun[0]" :cy="g.sun[1]" :r="g.radius * 0.62">
            <stop offset="0" class="s-dawn" stop-opacity=".55" /><stop offset=".35" class="s-dawn" stop-opacity=".16" /><stop offset="1" class="s-dawn" stop-opacity="0" />
          </radialGradient>
          <radialGradient :id="`${id}-sun`" gradientUnits="userSpaceOnUse" :cx="g.sun[0]" :cy="g.sun[1]" :r="g.radius * 0.2">
            <stop offset="0" class="s-hot" stop-opacity=".9" /><stop offset=".5" class="s-dawn" stop-opacity=".25" /><stop offset="1" class="s-dawn" stop-opacity="0" />
          </radialGradient>
          <radialGradient :id="`${id}-rim`" gradientUnits="userSpaceOnUse" :cx="g.sun[0]" :cy="g.sun[1]" :r="g.radius * 1.35">
            <stop offset="0" class="s-hot" /><stop offset=".22" class="s-dawn" stop-opacity=".85" /><stop offset=".6" class="s-far" /><stop offset="1" class="s-far" stop-opacity=".4" />
          </radialGradient>
        </defs>
        <circle class="g-halo" :cx="g.sun[0]" :cy="g.sun[1]" :r="g.radius * 0.62" :fill="`url(#${id}-dawn)`" />
        <circle :cx="g.centre[0]" :cy="g.centre[1]" :r="g.radius" :fill="`url(#${id}-body)`" />
        <circle class="g-halo" :clip-path="`url(#${id}-disc)`" :cx="g.sun[0]" :cy="g.sun[1]" :r="g.radius * 0.62" :fill="`url(#${id}-dawn)`" />
        <circle class="g-rim" :cx="g.centre[0]" :cy="g.centre[1]" :r="g.radius" :stroke="`url(#${id}-rim)`" />
        <circle class="g-halo g-sun" :cx="g.sun[0]" :cy="g.sun[1]" :r="g.radius * 0.2" :fill="`url(#${id}-sun)`" />
      </svg>
      <!-- eslint-disable-next-line vue/no-v-html -- path data generated at build time by scripts/globe/build-globe.mjs -->
      <svg class="globe__lines" :viewBox="viewBox" focusable="false" :data-globe-lines="variant" v-html="lines" />
      <svg class="globe__live" :viewBox="viewBox" focusable="false">
        <defs>
          <linearGradient :id="`${id}-route`" gradientUnits="userSpaceOnUse" :x1="g.cities.luxembourg[0]" :y1="g.cities.luxembourg[1]" :x2="g.cities.fukuoka[0]" :y2="g.cities.fukuoka[1]">
            <stop offset="0" class="s-moon" /><stop offset=".55" class="s-route" /><stop offset="1" class="s-hot" />
          </linearGradient>
          <radialGradient :id="`${id}-now`" gradientUnits="userSpaceOnUse" :cx="g.cities.fukuoka[0]" :cy="g.cities.fukuoka[1]" :r="nowRadius">
            <stop offset="0" class="s-hot" stop-opacity=".95" /><stop offset=".25" class="s-dawn" stop-opacity=".5" /><stop offset="1" class="s-dawn" stop-opacity="0" />
          </radialGradient>
          <filter :id="`${id}-blur`" filterUnits="userSpaceOnUse" x="-50" y="-50" :width="g.width + 100" :height="g.height + 100">
            <feGaussianBlur :stdDeviation="g.radius * 0.012" />
          </filter>
        </defs>
        <path class="g-ground" :d="g.legs.ground" />
        <path class="g-glow" :d="g.legs.second" :stroke="`url(#${id}-route)`" :filter="`url(#${id}-blur)`" />
        <path class="g-leg g-leg--first" :d="g.legs.first" pathLength="1" />
        <path class="g-leg g-leg--second" :d="g.legs.second" pathLength="1" :stroke="`url(#${id}-route)`" />
        <path class="g-comet" :d="g.legs.whole" pathLength="1" />
        <g v-for="city in pastCities" :key="city" class="g-stop" :class="`g-stop--${city}`">
          <circle class="g-city-ring" :cx="g.cities[city][0]" :cy="g.cities[city][1]" r="8" />
          <circle class="g-city" :cx="g.cities[city][0]" :cy="g.cities[city][1]" r="3.2" />
        </g>
        <g class="g-stop g-stop--fukuoka">
          <circle class="g-now-glow" :cx="g.cities.fukuoka[0]" :cy="g.cities.fukuoka[1]" :r="nowRadius" :fill="`url(#${id}-now)`" />
          <circle class="g-now-ripple" :cx="g.cities.fukuoka[0]" :cy="g.cities.fukuoka[1]" r="11" />
          <circle class="g-now-ring" :cx="g.cities.fukuoka[0]" :cy="g.cities.fukuoka[1]" r="11" />
          <circle class="g-now" :cx="g.cities.fukuoka[0]" :cy="g.cities.fukuoka[1]" r="4.2" />
        </g>
      </svg>
      <span class="globe__veil"></span>
    </figure>
    <!-- Content: the three places, each a link to the most recent role there. -->
    <nav class="stops" :aria-label="uiCopy.sections.placesTitle">
      <a
        v-for="place in places"
        :key="place.city"
        class="stop"
        :class="[`stop--${place.city}`, { 'is-now': place.current }]"
        :href="`#${place.anchor}`"
        :style="position(place.city)"
        :title="place.employers.join(' · ')"
        @click="trackEvent('navigation_click', { section: place.anchor })"
      >
        <b>{{ cityName(place.city) }}</b>
        <span class="stop__years num"><bdi><span class="stop__part">{{ rangeOf(place.years)[0] }}</span> <span class="stop__part">{{ rangeOf(place.years)[1] }}</span></bdi></span>
        <span v-if="place.current && clock" class="stop__time num">{{ uiCopy.hero.localTime }} <bdi>{{ clock }}</bdi></span>
      </a>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { GLOBE_GEOMETRY, type GlobeCity } from '~/data/globe/geometry.generated'
import type { GlobeLines } from '~/data/globe/lines.generated'

/* The hero globe. Everything here is drawn by the server: an SVG planet,
 * the engraved land (line work from Natural Earth, generated by
 * scripts/globe/build-globe.mjs) and the route with its three stops. Motion
 * is CSS only, so the picture is complete without any script.
 *
 * "wide" is the arch under the name; "tall" is the quarter globe for phones
 * and upright tablets. The page renders both and shows one. */
const props = defineProps<{ variant: 'wide' | 'tall'; clock?: string | null }>()

const { uiCopy } = useCvData()
const { trackEvent } = useAnalytics()
const places = usePlaces()

const g = GLOBE_GEOMETRY[props.variant]
const id = `globe-${props.variant}`
const viewBox = `0 0 ${g.width} ${g.height}`
const nowRadius = props.variant === 'wide' ? 44 : 34
const pastCities: GlobeCity[] = ['tunis', 'luxembourg']
// "2019 – 2024" in two parts, so a narrow label breaks after the dash and nowhere else.
const rangeOf = (years: string): [string, string] => {
  const [from = '', to = ''] = years.split(' – ')
  return [`${from} –`, to]
}
// The city's name in the page language.
const cityName = (city: GlobeCity) => uiCopy.value.hero.cities[city]

/* The line work is not in the script bundle. On the server it comes from a
 * server-only plugin; in the browser it is read back from the page the
 * server sent, once, and kept for later visits to this component. */
const lines = useGlobeLines(props.variant)

// Lighting of the line work is a CSS mask; these place it, in units of the box width.
const unit = (value: number) => `${((value / g.width) * 100).toFixed(3)}cqw`
const boxStyle = {
  aspectRatio: `${g.width} / ${g.height}`,
  '--cx': unit(g.centre[0]),
  '--cy': unit(g.centre[1]),
  '--r': unit(g.radius),
  '--sx': unit(g.sun[0]),
  '--sy': unit(g.sun[1]),
}
const position = (city: GlobeCity) => ({
  left: `${((g.cities[city][0] / g.width) * 100).toFixed(2)}%`,
  top: `${((g.cities[city][1] / g.height) * 100).toFixed(2)}%`,
})
</script>

<script lang="ts">
const drawn: Partial<Record<'wide' | 'tall', string>> = {}
const markup = (lines: GlobeLines) =>
  `<path class="g-grat" d="${lines.graticule}"/><path class="g-hatch" d="${lines.hatch}"/><path class="g-coast" d="${lines.coast}"/>`

const useGlobeLines = (variant: 'wide' | 'tall'): string => {
  if (import.meta.server) {
    const provided = useNuxtApp().$globeLines as Record<'wide' | 'tall', GlobeLines> | undefined
    return provided ? markup(provided[variant]) : ''
  }
  drawn[variant] ??= document.querySelector(`[data-globe-lines="${variant}"]`)?.innerHTML ?? ''
  return drawn[variant] ?? ''
}
</script>
