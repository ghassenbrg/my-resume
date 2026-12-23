<template>
  <article
    :id="project.slug ? `work-${project.slug}` : undefined"
    class="tile tile--c prod reveal"
    :class="[`prod--${size}`, `prod--${look}`]"
    tabindex="-1"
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
         Each one opens the full set in the viewer. -->
    <div v-if="shots.length" class="prod__shots" :data-count="shots.length">
      <button
        v-for="(shot, n) in shots"
        :key="shot.image.src"
        class="shot"
        :class="`shot--${shot.image.frame}`"
        type="button"
        :style="{ '--n': n }"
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
        <span v-else-if="shot.image.frame === 'phone'" class="phone">
          <img
            :src="shot.image.src"
            :alt="shot.image.alt"
            :width="shot.image.width"
            :height="shot.image.height"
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
      <!-- Sidefolk's companions stand in front of their window. -->
      <img
        v-if="look === 'sidefolk'"
        class="prod__folk"
        src="/work/sidefolk/family.webp"
        alt=""
        width="640"
        height="592"
        loading="lazy"
        decoding="async"
      >
    </div>

    <p v-if="project.summary" class="prod__sum">{{ project.summary }}</p>

    <!-- Playtime's own detail: its three counts. -->
    <ul v-if="look === 'playtime'" class="stats">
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
import { PLAYTIME_STATS, PRODUCT_LAYOUTS, PRODUCT_SHOTS, PRODUCT_SIZES, fill, getBentoCopy } from '~/data/bento'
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
const { open } = useScreenshotViewer()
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
/* The pictures drawn on the tile, each with its place in the full set. */
const shots = computed(() => {
  const images: ProjectImage[] = props.project.images ?? []
  const names = PRODUCT_SHOTS[props.project.slug ?? ''] ?? []
  const picked = names
    .map((name: string) => images.findIndex((image: ProjectImage) => image.src.endsWith(`/${name}.webp`)))
    .filter((index: number) => index >= 0)
  const list = picked.length ? picked : images.length ? [0] : []
  return list.map((index: number) => ({ index, image: images[index] }))
})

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
