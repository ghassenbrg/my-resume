<template>
  <!-- Decoration: the place and years of a role as a postmark. The same facts
       are real text in the entry's dates and location. -->
  <span class="postmark" :class="{ 'postmark--flat': flat }" aria-hidden="true">
    <span v-if="flat" class="postmark__plate">
      <span class="postmark__place">{{ location }}</span>
      <span class="postmark__flat-years">{{ years }}</span>
    </span>
    <svg v-else class="postmark__svg" viewBox="0 0 100 100" focusable="false">
      <defs>
        <path :id="arcId" d="M 32.5 80.3 A 35 35 0 1 1 67.5 80.3" />
      </defs>
      <circle cx="50" cy="50" r="47.6" />
      <circle cx="50" cy="50" r="44.6" class="postmark__thin" />
      <circle cx="50" cy="50" r="27.6" class="postmark__thin" />
      <text class="postmark__ring">
        <textPath :href="`#${arcId}`" startOffset="50%" text-anchor="middle">{{ ring }}</textPath>
      </text>
      <path class="postmark__thin" d="M 26 41.5 H 74 M 26 58.5 H 74" />
      <text class="postmark__years" x="50" y="53.6" text-anchor="middle">{{ years }}</text>
      <circle class="postmark__dot" cx="50" cy="86" r="1.5" />
      <circle class="postmark__dot" cx="41.6" cy="85" r="1.1" />
      <circle class="postmark__dot" cx="58.4" cy="85" r="1.1" />
    </svg>
  </span>
</template>

<script setup lang="ts">
import { postmarkParts, postmarkYears } from '~/data/fx/experience'

const props = defineProps<{
  /** Unique per role; names the arc the ring text sits on. */
  id: string
  location: string
  startDate: string
  endDate?: string
  /** Straight lines instead of a ring: joined scripts do not survive a curved path everywhere. */
  flat?: boolean
}>()

const arcId = computed(() => `postmark-arc-${props.id}`)
const ring = computed(() => postmarkParts(props.location).join(' · '))
const years = computed(() => postmarkYears(props.startDate, props.endDate))
</script>
