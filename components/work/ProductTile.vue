<template>
  <article
    :id="project.slug ? `work-${project.slug}` : undefined"
    class="tile tile--c prod reveal"
    :class="[`prod--${size}`, `prod--${look}`]"
    tabindex="-1"
    :data-tilt="size === 'small' ? '' : undefined"
    :aria-labelledby="`${uid}-title`"
  >
    <header class="prod__head">
      <span v-if="project.icon" class="app" :class="`app--${look}`">
        <img :src="project.icon" alt="" width="192" height="192" loading="lazy" decoding="async">
      </span>
      <div class="prod__names">
        <h3 :id="`${uid}-title`"><bdi>{{ project.title }}</bdi></h3>
        <p v-if="project.platforms" class="prod__plat">
          <span class="sr-only">{{ uiCopy.meta.platforms }}: </span>{{ project.platforms }}
        </p>
      </div>
    </header>
    <p v-if="project.status" class="pill prod__status">
      <span v-if="live" class="dot" aria-hidden="true" />{{ project.status }}
    </p>

    <!-- The product itself: its screens, framed as the device they run on.
         Each one opens the full set in the viewer. The stage is revealed on
         its own, when the pictures arrive (composables/useWorkStage.ts). -->
    <div v-if="shots.length" ref="stageRef" class="prod__shots reveal" :class="{ hand: isHand }" :data-count="shots.length">
      <button
        v-for="(shot, n) in shots"
        :key="shot.image.src"
        class="shot"
        :class="`shot--${shot.image.frame}`"
        type="button"
        :style="{ '--n': n }"
        :data-shot="shot.image.src"
        :data-when="shot.when"
        :data-slot="isHand ? slot(n) : undefined"
        :aria-hidden="waits(n) ? 'true' : undefined"
        :tabindex="waits(n) ? -1 : undefined"
        :aria-keyshortcuts="isHand ? 'ArrowLeft ArrowRight' : undefined"
        :aria-label="fill(bento.work.openShot, { caption: shot.image.alt })"
        @click="open(project, shot.index)"
      >
        <span v-if="shot.image.frame === 'browser'" class="browser">
          <span class="browser__bar" aria-hidden="true">
            <i /><i /><i /><b v-if="host" dir="ltr">{{ host }}</b>
          </span>
          <img
            :src="shot.image.src"
            :alt="shot.image.alt"
            :width="shot.image.width"
            :height="shot.image.height"
            loading="lazy"
            decoding="async"
          >
        </span>
        <!-- A card waiting at the back of a hand has no picture to fetch
             until the hand is first touched. -->
        <span v-else-if="shot.image.frame === 'phone'" class="phone">
          <img
            :src="waits(n) && !awake ? undefined : shot.image.src"
            :alt="shot.image.alt"
            :width="shot.image.width"
            :height="shot.image.height"
            :draggable="isHand ? 'false' : undefined"
            loading="lazy"
            decoding="async"
          >
        </span>
        <img
          v-else
          class="win"
          :src="shot.image.src"
          :alt="shot.image.alt"
          :width="shot.image.width"
          :height="shot.image.height"
          loading="lazy"
          decoding="async"
        >
      </button>
      <span v-if="size === 'small' && total > 1" class="prod__count" aria-hidden="true">
        <AppIcon name="images" :size="15" />{{ total }}
      </span>
      <!-- Sidefolk's companions stand in front of their window. They lean
           towards the mouse and react to a poke; the picture is decoration. -->
      <span v-if="look === 'sidefolk'" class="prod__folk" aria-hidden="true">
        <img
          src="/work/sidefolk/family.webp"
          alt=""
          width="640"
          height="592"
          draggable="false"
          loading="lazy"
          decoding="async"
        >
      </span>
    </div>

    <p v-if="project.summary" class="prod__sum">{{ project.summary }}</p>

    <!-- Playtime's own detail: its three counts. -->
    <ul v-if="look === 'playtime'" ref="statsRef" class="stats seq reveal">
      <li v-for="stat in PLAYTIME_STATS" :key="stat.key">
        <span class="num">{{ stat.value }}</span>
        <span>{{ bento.work.stats[stat.key] }}</span>
      </li>
    </ul>

    <!-- What was built: every outcome, in the page and in view. Nothing sits
         behind a toggle. -->
    <div class="built">
      <div class="built__head">
        <h4 class="built__title">{{ bento.work.built }}</h4>
        <!-- In what capacity, and when. -->
        <p v-if="project.role || project.period" class="built__who">
          <span class="sr-only">{{ uiCopy.meta.role }}: </span>
          <bdi v-if="project.role">{{ project.role }}</bdi><template v-if="project.role && project.period"> · </template><bdi v-if="project.period">{{ project.period }}</bdi>
        </p>
      </div>
      <ul class="outs">
        <li v-for="outcome in project.outcomes" :key="outcome">{{ outcome }}</li>
      </ul>
    </div>

    <ul class="chips prod__tech" :aria-label="uiCopy.sections.technologies">
      <li v-for="tool in project.technologies" :key="tool" class="chip"><bdi>{{ tool }}</bdi></li>
    </ul>

    <div class="prod__cta">
      <a
        v-for="(link, n) in links"
        :key="link.url"
        class="btn"
        :class="n === 0 ? 'btn--main' : 'btn--line'"
        :href="link.url"
        target="_blank"
        rel="noopener noreferrer"
        @click="trackFollowUpClick(`${project.title}: ${link.label}`, link.url)"
      >
        <AppIcon v-if="link.icon === 'github'" name="github" :size="17" />
        <bdi>{{ link.label }}</bdi>
        <AppIcon v-if="link.icon !== 'github'" name="arrow-ur" :size="17" :stroke-width="2.1" />
      </a>
      <!-- Always named in full; where room is short the eye gets the number. -->
      <button v-if="size !== 'small' && total > 1" class="btn btn--line prod__more" type="button" @click="open(project, 0)">
        <AppIcon name="images" :size="17" />
        <span class="prod__more-label">{{ shotsLabel }}</span>
        <span class="prod__more-n" aria-hidden="true">{{ total }}</span>
      </button>
    </div>
  </article>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import { PLAYTIME_STATS, PRODUCT_HANDS, PRODUCT_LAYOUTS, PRODUCT_SHOTS, PRODUCT_SHOTS_DARK, PRODUCT_SIZES, fill, getBentoCopy } from '~/data/bento'
import type { ProductLayout } from '~/data/bento'
import type { Project, ProjectImage } from '~/types/cv'

/* One product, as a tile in its own colour: icon, where it runs, its status,
 * its real screens, the pitch, what was built, the tools and the links.
 * The slug picks the colours and the composition of the pictures; the order
 * in the page is the same for every product, so a reader, a screen reader
 * and a parser all get: name, pictures, summary, outcomes, tools, links. */
const props = defineProps<{ project: Project }>()

const { uiCopy, activeLanguage } = useCvData()
const { trackFollowUpClick } = useAnalytics()
const { open, project: viewed, index: viewedIndex, settled } = useScreenshotViewer()
const bento = computed(() => getBentoCopy(activeLanguage.value))

const uid = computed(() => `prod-${props.project.slug ?? props.project.title.toLowerCase().replace(/\W+/g, '-')}`)
const look = computed((): ProductLayout | 'plain' =>
  PRODUCT_LAYOUTS.includes(props.project.slug as ProductLayout) ? (props.project.slug as ProductLayout) : 'plain',
)
const size = computed(() => PRODUCT_SIZES[props.project.slug ?? ''] ?? 'small')
// The larger tiles carry a status light beside the status.
const live = computed(() => size.value !== 'small')

const total = computed(() => props.project.images?.length ?? 0)
const shotsLabel = computed(() => uiCopy.value.gallery.open.replace('{n}', String(total.value)))
/* The pictures drawn on the tile, each with its place in the full set. A
 * screen that also exists in the product's dark theme is drawn twice; the
 * stylesheet shows the one that matches the page (`data-when`). */
interface TileShot {
  index: number
  image: ProjectImage
  when?: 'light' | 'dark'
}
const ring = computed((): readonly string[] | null => PRODUCT_HANDS[props.project.slug ?? ''] ?? null)
const shots = computed((): TileShot[] => {
  const images: ProjectImage[] = props.project.images ?? []
  const slug = props.project.slug ?? ''
  const at = (name: string) => images.findIndex((image: ProjectImage) => image.src.endsWith(`/${name}.webp`))
  const dark = PRODUCT_SHOTS_DARK[slug] ?? {}
  const list: TileShot[] = []
  for (const name of ring.value ?? PRODUCT_SHOTS[slug] ?? []) {
    const index = at(name)
    if (index < 0) continue
    const twin = dark[name] ? at(dark[name]) : -1
    list.push({ index, image: images[index], when: twin >= 0 ? 'light' : undefined })
    if (twin >= 0) list.push({ index: twin, image: images[twin], when: 'dark' })
  }
  if (!list.length && images.length) list.push({ index: 0, image: images[0] })
  return list
})

/* Playtime's pictures are a hand of cards (composables/useCardsHand.ts):
 * three fanned out, the rest behind them until the hand is turned. */
const stageRef = ref<HTMLElement | null>(null)
const statsRef = ref<HTMLElement | null>(null)
const isHand = computed(() => Boolean(ring.value) && shots.value.length > 3)
const { awake, slot, bring } = useCardsHand(stageRef, { count: () => shots.value.length, start: 1, enabled: () => isHand.value })
const waits = (place: number) => isHand.value && slot(place).startsWith('back')
/* While the viewer shows this product, the picture it is on waits at the
 * front of the hand, so that is where it flies back to. The cards move
 * behind the viewer's backdrop, once the picture that was tapped has left. */
watch([viewed, viewedIndex, settled], () => {
  if (!isHand.value || !settled.value || viewed.value?.slug !== props.project.slug) return
  bring(shots.value.findIndex((shot: TileShot) => shot.index === viewedIndex.value))
})

useWorkArrival(stageRef, statsRef, { hint: () => isHand.value && !awake.value })
useWorkFolk(stageRef, () => look.value === 'sidefolk')

// The address in the browser frame. Only Pockito's capture is a page of its
// own site; the extensions' captures are settings pages.
const host = computed(() => {
  if (look.value !== 'pockito') return ''
  try {
    return new URL(props.project.link ?? '').hostname
  } catch {
    return ''
  }
})

interface TileLink {
  url: string
  label: string
  icon: 'out' | 'github'
}
const links = computed((): TileLink[] => {
  const list: TileLink[] = []
  const project = props.project
  if (project.link) list.push({ url: project.link, label: project.linkLabel ?? uiCopy.value.actions.viewProject, icon: 'out' })
  if (project.repo) list.push({ url: project.repo, label: uiCopy.value.actions.github, icon: 'github' })
  for (const extra of project.extraLinks ?? []) list.push({ url: extra.url, label: extra.label, icon: 'out' })
  return list
})
</script>
