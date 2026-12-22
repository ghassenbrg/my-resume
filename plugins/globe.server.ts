import { GLOBE_LINES } from '~/data/globe/lines.generated'

/* The globe's line work is about 60 kB of path data. It is written into the
 * page by the server and never shipped as script: this plugin exists on the
 * server only, and the browser reads the drawing back from the page it was
 * given (see components/hero/HeroGlobe.vue). */
export default defineNuxtPlugin(() => ({
  provide: { globeLines: GLOBE_LINES },
}))
