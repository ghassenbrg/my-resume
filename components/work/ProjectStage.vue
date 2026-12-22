<template>
  <div class="pane">
    <!-- The pane is the lit window; the button inside it is the picture. -->
    <button
      v-bind="$attrs"
      class="stage"
      :class="`stage--${composition.layout}`"
      type="button"
      :aria-label="openLabel"
      @click="onClick"
      @pointerdown="onSwipeStart"
      @pointerup="onSwipeEnd"
      @pointercancel="swipeFrom = null"
      @keydown.left.prevent="emit('step', -1)"
      @keydown.right.prevent="emit('step', 1)"
    >
      <span
        v-for="(slot, slotIndex) in composition.slots"
        :key="slotIndex"
        class="slot"
        :class="[`slot--${slot.role}`, { 'is-focus': slotIndex === focus }]"
        :style="{ '--ratio': ratios[slotIndex].toFixed(4), '--w': widths[slotIndex].toFixed(4) }"
      >
        <!-- Every capture stays in the page; a slot shows one at a time. -->
        <Transition v-for="imageIndex in slot.images" :key="images[imageIndex].src" name="shot">
          <ScreenshotFrame
            v-show="shown[slotIndex] === imageIndex"
            :image="images[imageIndex]"
            :variant="slot.role === 'main' || slot.role === 'float' ? slot.role : undefined"
            :fit="fits[imageIndex].width"
            :crop="fits[imageIndex].crop"
          />
        </Transition>
      </span>
    </button>
  </div>
</template>

<script setup lang="ts">
import ScreenshotFrame from '~/components/work/ScreenshotFrame.vue'
import type { ProjectImage } from '~/types/cv'
import { fitFrame, frameRatio, slotOfImage, slotWidths } from '~/utils/projectMedia'
import type { FrameFit, StageComposition, StageSlot } from '~/utils/projectMedia'

/* Lead composition for a project (see utils/projectMedia.ts). One button:
 * a click or a tap anywhere on it opens the screenshot viewer, a sideways
 * swipe or the arrow keys ask for the next or previous capture. Attributes
 * given to the component (the pointer effect) go to the button. */
defineOptions({ inheritAttrs: false })

const props = defineProps<{
  images: ProjectImage[]
  composition: StageComposition
  /** The image each slot shows now (indexes into `images`). */
  shown: number[]
  /** The slot holding the capture in focus. */
  focus: number
  openLabel: string
}>()
const emit = defineEmits<{ open: []; step: [delta: number] }>()

// A slot keeps the proportions of its first capture.
const ratios = computed((): number[] =>
  props.composition.slots.map((slot: StageSlot) => frameRatio(props.images[slot.images[0]])),
)
const widths = computed((): number[] => slotWidths(props.composition, props.images))
const fits = computed((): FrameFit[] =>
  props.images.map((image: ProjectImage, index: number) =>
    fitFrame(image, ratios.value[slotOfImage(props.composition, index)] ?? frameRatio(image)),
  ),
)

// A sideways swipe of at least 40px changes the capture instead of opening the viewer.
const swipeFrom = ref<{ x: number; y: number } | null>(null)
let swiped = false
const onSwipeStart = (event: PointerEvent) => {
  swiped = false
  swipeFrom.value = event.pointerType === 'mouse' ? null : { x: event.clientX, y: event.clientY }
}
const onSwipeEnd = (event: PointerEvent) => {
  const from = swipeFrom.value
  swipeFrom.value = null
  if (!from || props.images.length < 2) return
  const dx = event.clientX - from.x
  const dy = event.clientY - from.y
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    swiped = true
    emit('step', dx < 0 ? 1 : -1)
  }
}
const onClick = () => {
  if (swiped) {
    swiped = false
    return
  }
  emit('open')
}
</script>
