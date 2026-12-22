<script lang="ts">
import { defineComponent, h, type PropType } from 'vue'

/* Inline SVG icons, drawn with the current text colour. Rounded caps and
 * joins, to sit beside the rounded display face. */

type IconChild = [tag: string, attrs: Record<string, string | number>]
type IconDef = { filled?: boolean; children: IconChild[] }

const ICONS: Record<string, IconDef> = {
  github: {
    filled: true,
    children: [
      ['path', { d: 'M12 .5C5.37.5 0 5.87 0 12.5c0 5.3 3.44 9.8 8.21 11.39.6.11.82-.26.82-.58v-2.03c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5.99.11-.78.42-1.3.76-1.6-2.67-.3-5.47-1.34-5.47-5.95 0-1.31.47-2.39 1.24-3.23-.13-.3-.54-1.52.12-3.17 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6.01 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.65.25 2.87.12 3.17.77.84 1.23 1.92 1.23 3.23 0 4.62-2.81 5.64-5.49 5.94.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.83.58A12.01 12.01 0 0 0 24 12.5C24 5.87 18.63.5 12 .5Z' }],
    ],
  },
  linkedin: {
    filled: true,
    children: [
      ['path', { d: 'M5.2 3.6a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4ZM3.4 9.7H7v10.8H3.4V9.7Zm5.9 0h3.4v1.5h.1c.5-.9 1.7-1.8 3.3-1.8 3.5 0 4.2 2.2 4.2 5.2v5.9h-3.6v-5.2c0-1.3 0-2.9-1.8-2.9s-2 1.4-2 2.8v5.3H9.3V9.7Z' }],
    ],
  },
  mail: {
    children: [
      ['rect', { x: 3, y: 5, width: 18, height: 14, rx: 4 }],
      ['path', { d: 'm4.5 8 7.5 5 7.5-5' }],
    ],
  },
  download: {
    children: [['path', { d: 'M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5M5 19.5h14' }]],
  },
  arrow: {
    children: [['path', { d: 'M5 12h14m0 0-5.5-5.5M19 12l-5.5 5.5' }]],
  },
  'arrow-ur': {
    children: [['path', { d: 'M7.5 16.5 16.5 7.5M9 7.5h7.5V15' }]],
  },
  'arrow-up': {
    children: [['path', { d: 'M12 19V5m0 0-5.5 5.5M12 5l5.5 5.5' }]],
  },
  'chevron-right': {
    children: [['path', { d: 'm9 6 6 6-6 6' }]],
  },
  'chevron-left': {
    children: [['path', { d: 'm15 6-6 6 6 6' }]],
  },
  'chevron-down': {
    children: [['path', { d: 'm6 9 6 6 6-6' }]],
  },
  sun: {
    children: [
      ['circle', { cx: 12, cy: 12, r: 4.2, fill: 'currentColor' }],
      ['path', { d: 'M12 2.8v2.4m0 13.6v2.4M2.8 12h2.4m13.6 0h2.4M5.5 5.5l1.7 1.7m9.6 9.6 1.7 1.7m0-13-1.7 1.7m-9.6 9.6-1.7 1.7' }],
    ],
  },
  moon: {
    children: [['path', { d: 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z' }]],
  },
  globe: {
    children: [
      ['circle', { cx: 12, cy: 12, r: 9 }],
      ['path', { d: 'M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18' }],
    ],
  },
  close: {
    children: [['path', { d: 'M6 6l12 12M18 6 6 18' }]],
  },
  check: {
    children: [['path', { d: 'm5 12.5 4.5 4.5L19 7.5' }]],
  },
  copy: {
    children: [
      ['rect', { x: 8.5, y: 8.5, width: 11.5, height: 11.5, rx: 3 }],
      ['path', { d: 'M15.5 5.5V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h.5' }],
    ],
  },
  images: {
    children: [
      ['rect', { x: 3, y: 6, width: 15, height: 13, rx: 3 }],
      ['path', { d: 'M7 3.5h11.5A2.5 2.5 0 0 1 21 6v9.5' }],
      ['path', { d: 'm6 16 3.5-3.5 3 3 2-2 3.5 3.5' }],
    ],
  },
  zoom: {
    children: [
      ['circle', { cx: 10.5, cy: 10.5, r: 6.5 }],
      ['path', { d: 'm15.5 15.5 5 5M7.5 10.5h6M10.5 7.5v6' }],
    ],
  },
  'zoom-out': {
    children: [
      ['circle', { cx: 10.5, cy: 10.5, r: 6.5 }],
      ['path', { d: 'm15.5 15.5 5 5M7.5 10.5h6' }],
    ],
  },
  /* Tabs */
  home: {
    children: [['path', { d: 'M4 11 12 4l8 7v7.5a1.5 1.5 0 0 1-1.5 1.5H15v-5.5H9V20H5.500A1.5 1.5 0 0 1 4 18.5V11Z' }]],
  },
  case: {
    children: [
      ['rect', { x: 3, y: 7.5, width: 18, height: 12, rx: 3.5 }],
      ['path', { d: 'M8.5 7.5V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v1.5M3 13h18' }],
    ],
  },
  apps: {
    children: [
      ['rect', { x: 3.5, y: 3.5, width: 7, height: 7, rx: 2.2 }],
      ['rect', { x: 13.5, y: 3.5, width: 7, height: 7, rx: 2.2 }],
      ['rect', { x: 3.5, y: 13.5, width: 7, height: 7, rx: 2.2 }],
      ['rect', { x: 13.5, y: 13.5, width: 7, height: 7, rx: 2.2 }],
    ],
  },
  layers: {
    children: [
      ['path', { d: 'm12 3.5 8.500 4.500-8.500 4.500-8.500-4.500L12 3.500Z' }],
      ['path', { d: 'm3.500 12 8.500 4.500 8.500-4.500M3.500 16l8.500 4.500 8.500-4.500' }],
    ],
  },
  /* Areas of work */
  api: {
    children: [['path', { d: 'M8.5 5 3.5 12l5 7m7-14 5 7-5 7M13.5 6.5l-3 11' }]],
  },
  cloud: {
    children: [['path', { d: 'M7 18.5a4.5 4.5 0 0 1-.6-8.960 6 6 0 0 1 11.500 1.300A3.900 3.900 0 0 1 17.500 18.500H7Z' }]],
  },
  gauge: {
    children: [
      ['path', { d: 'M4 17a8.5 8.5 0 1 1 16 0M12 14l4-5' }],
      ['circle', { cx: 12, cy: 14.5, r: 1.3, fill: 'currentColor' }],
    ],
  },
  spark: {
    children: [['path', { d: 'M12 3.500c.600 4.400 2.300 6.100 6.700 6.700-4.400.600-6.100 2.300-6.700 6.700-.600-4.400-2.300-6.100-6.700-6.700 4.400-.600 6.100-2.300 6.700-6.700ZM18.500 15.500c.300 1.900 1 2.600 2.900 2.900-1.900.300-2.600 1-2.900 2.900-.300-1.900-1-2.600-2.900-2.900 1.900-.300 2.600-1 2.900-2.900Z' }]],
  },
  cap: {
    children: [
      ['path', { d: 'm2.500 9 9.500-4.500L21.500 9 12 13.500 2.500 9Z' }],
      ['path', { d: 'M6.500 11.500v4.200c0 1.300 2.500 2.800 5.500 2.800s5.500-1.500 5.500-2.800v-4.200M21.500 9v5' }],
    ],
  },
  pin: {
    children: [
      ['path', { d: 'M12 21s7-5.500 7-11a7 7 0 0 0-14 0c0 5.500 7 11 7 11Z' }],
      ['circle', { cx: 12, cy: 10, r: 2.4 }],
    ],
  },
}

export default defineComponent({
  name: 'AppIcon',
  props: {
    name: { type: String as PropType<keyof typeof ICONS | string>, required: true },
    size: { type: Number, default: 20 },
    strokeWidth: { type: Number, default: 1.9 },
  },
  render() {
    const def = ICONS[this.name]

    if (!def) {
      return null
    }

    const base = {
      // The name is a hook for the stylesheet (arrows are mirrored in right-to-left pages).
      class: `icon icon--${this.name}`,
      width: this.size,
      height: this.size,
      viewBox: '0 0 24 24',
      'aria-hidden': 'true',
    }

    const attrs = def.filled
      ? { ...base, fill: 'currentColor' }
      : {
          ...base,
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': this.strokeWidth,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        }

    return h(
      'svg',
      attrs,
      def.children.map(([tag, childAttrs]) => h(tag, childAttrs)),
    )
  },
})
</script>
