<template>
  <Transition name="fx-subs">
    <div v-if="enabled" class="fx-subs no-print" :class="{ 'is-ready': Boolean(cue) }">
      <div class="fx-subs__bar">
        <span class="fx-subs__by">
          <img v-if="icon" class="fx-subs__icon" :src="icon" alt="" width="16" height="16" decoding="async">
          {{ voice.subs.by }}
        </span>
        <button
          v-if="choices.length > 1"
          class="fx-subs__lang"
          type="button"
          :aria-label="`${voice.subs.change} (${languageLabel})`"
          @click="cycle"
        >
          <span :lang="tag">{{ languageLabel }}</span>
          <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
            <path d="M3 5.5h9.5m0 0L10 3m2.5 2.5L10 8M13 10.5H3.5m0 0L6 8m-2.5 2.5L6 13" />
          </svg>
        </button>
        <button class="fx-subs__close" type="button" :aria-label="voice.subs.close" @click="toggle(false)">
          <AppIcon name="close" :size="12" />
        </button>
      </div>
      <!-- The captions repeat text that the translated pages carry in full. -->
      <div ref="track" class="fx-subs__track" :lang="tag" aria-hidden="true">
        <Transition name="fx-cue" mode="out-in">
          <p v-if="cue" :key="cue.key" class="fx-subs__plate" @click="cycle">
            <span
              v-for="(line, index) in cue.lines"
              :key="index"
              class="fx-subs__line"
              :class="{ 'fx-subs__line--head': line.head }"
              dir="auto"
            >{{ line.text }}</span>
          </p>
        </Transition>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import { jobAnchor } from '~/composables/usePlaces'
import { getVoiceCopy } from '~/data/fx/voice'
import { getResumeUiCopy, languageNativeLabels, languageTag } from '~/data/resume-ui'
import type { CVData, Experience, Project } from '~/types/cv'

/* "Subtitles by SubMate". The page is the film and the scroll is the playhead:
 * the plate shows, for the part of the résumé on screen, its heading and first
 * sentence in another of the site's languages, two lines at a time. The text
 * comes from that language's own résumé file, fetched on first use.
 *
 * One scroll handler (throttled to a frame) runs only while subtitles are on. */
const { cvData, activeLanguage } = useCvData()
const { enabled, language, choices, toggle, cycle, restore } = useFxSubtitles()

const voice = computed(() => getVoiceCopy(activeLanguage.value))
const tag = computed(() => languageTag(language.value || 'en'))
const languageLabel = computed(() => languageNativeLabels[language.value] ?? language.value.toUpperCase())
const icon = computed(
  () => (cvData.value?.projects ?? []).find((project: Project) => project.slug === 'submate')?.icon ?? '',
)

// ---------- The other language's résumé ----------
const datasets = shallowRef<Record<string, CVData>>({})
const requests = new Map<string, Promise<void>>()
const load = (code: string) => {
  if (!code || datasets.value[code] || requests.has(code)) return
  requests.set(
    code,
    $fetch<CVData>(`/cv-data-${code}.json`)
      .then((data: CVData) => {
        datasets.value = { ...datasets.value, [code]: data }
      })
      .catch(() => {
        // Left for the next attempt; the plate stays hidden meanwhile.
        requests.delete(code)
      }),
  )
}

// ---------- Scenes: one per part of the page, in page order ----------
interface Scene {
  key: string
  /** Id of the element where the scene starts. */
  target: string
  head: string
  body: string
}

/* Up to the first full stop that ends a sentence ("v1.0" and "e.g." inside a
 * sentence do not end it: a Latin stop must be followed by a space or the end). */
const firstSentence = (text: string): string => {
  const match = /^[\s\S]*?(?:[.!?؟](?=\s|$)|[。！？])/.exec(text.trim())
  return (match ? match[0] : text).trim()
}

const scenes = computed((): Scene[] => {
  const data = datasets.value[language.value]
  if (!data) return []
  const ui = getResumeUiCopy(language.value)
  const list: Scene[] = [
    { key: 'hero', target: 'hero', head: data.hero.headline ?? data.hero.title, body: firstSentence(data.hero.tagline ?? '') },
    { key: 'about', target: 'about', head: ui.sections.aboutTitle, body: firstSentence(data.about.paragraphs[0] ?? '') },
  ]
  data.experience.forEach((role: Experience, index: number) => {
    list.push({
      key: `job-${index}`,
      target: index === 0 ? 'experience' : jobAnchor(role),
      head: `${role.position} · ${role.company.split(' for ')[0]}`,
      body: firstSentence(role.description),
    })
  })
  data.projects
    .filter((project: Project) => project.featured && project.slug)
    .forEach((project: Project, index: number) => {
      list.push({
        key: `work-${index}`,
        target: index === 0 ? 'projects' : `work-${project.slug}`,
        head: project.title,
        body: firstSentence(project.summary ?? ''),
      })
    })
  const degree = data.education[0]
  list.push(
    { key: 'skills', target: 'skills', head: ui.sections.skillsTitle, body: Object.keys(data.skills).join(' · ') },
    {
      key: 'education',
      target: 'education',
      head: ui.sections.educationHeading,
      body: degree ? `${degree.degree} · ${degree.institution}` : '',
    },
    {
      key: 'contact',
      target: 'contact',
      head: `${ui.sections.contactTitlePre}${ui.sections.contactTitleAccent}${ui.sections.contactTitlePost}`.trim(),
      body: ui.sections.contactLead,
    },
  )
  return list.filter((scene: Scene) => scene.head || scene.body)
})

// ---------- Line breaking: two lines per caption, measured, never re-wrapped ----------
interface Line {
  text: string
  head: boolean
}
interface Cue {
  key: string
  lines: Line[]
}

const track = ref<HTMLElement | null>(null)
/** Room for one line of text, in pixels; 0 until measured. */
const room = ref(0)
const family = ref('')
const fontsTick = ref(0)
const BODY_FONT = '600 15px'
const HEAD_FONT = '600 12.5px'

let context: CanvasRenderingContext2D | null = null
const widthOf = (text: string, font: string): number => {
  context ??= document.createElement('canvas').getContext('2d')
  if (!context) return text.length * 8
  context.font = `${font} ${family.value || 'sans-serif'}`
  return context.measureText(text).width
}

type Segmenter = new (locale: string, options: { granularity: 'word' }) => {
  segment(text: string): Iterable<{ segment: string }>
}
const OPENERS = /^[([{「『（〔“‘«]+$/
const WORD = /[\p{L}\p{N}]/u
const CJK = /^[\u3040-\u30ff\u3400-\u9fff]/
/* Pieces that may start a line: a word with its opening and closing marks. */
const tokensOf = (text: string, locale: string): string[] => {
  const Segment = (Intl as unknown as { Segmenter?: Segmenter }).Segmenter
  const parts: string[] = Segment
    ? Array.from(new Segment(locale, { granularity: 'word' }).segment(text), (item: { segment: string }) => item.segment)
    : text.split(/(\s+)/)
  const tokens: string[] = []
  let opener = ''
  for (const part of parts) {
    if (!part) continue
    if (/^\s+$/.test(part)) {
      tokens.push(' ')
    } else if (OPENERS.test(part)) {
      opener += part
    } else if (!WORD.test(part) && tokens.length && tokens[tokens.length - 1] !== ' ' && !opener) {
      // Closing marks and punctuation stay with the word before them.
      tokens[tokens.length - 1] += part
    } else if (!opener && tokens.length && /\d$/.test(tokens[tokens.length - 1]) && CJK.test(part)) {
      // A number keeps its counter: "7年間", "36種類".
      tokens[tokens.length - 1] += part
    } else {
      tokens.push(opener + part)
      opener = ''
    }
  }
  return tokens
}

const wrap = (tokens: string[], limit: number, font: string): string[] => {
  const lines: string[] = []
  let line = ''
  let space = false
  for (const token of tokens) {
    if (token === ' ') {
      space = Boolean(line)
      continue
    }
    const candidate = line ? `${line}${space ? ' ' : ''}${token}` : token
    if (!line || widthOf(candidate, font) <= limit) {
      line = candidate
    } else {
      lines.push(line)
      line = token
    }
    space = false
  }
  if (line) lines.push(line)
  return lines
}

/* Wraps to the fewest lines, then evens them out so a caption does not end on
 * one stray word. */
const balanced = (text: string, locale: string, limit: number, font: string): string[] => {
  const tokens = tokensOf(text, locale)
  const greedy = wrap(tokens, limit, font)
  if (greedy.length < 2) return greedy
  const total = widthOf(text, font)
  for (let target = total / greedy.length; target < limit; target *= 1.04) {
    const lines = wrap(tokens, target, font)
    if (lines.length === greedy.length) return lines
  }
  return greedy
}

const cuesOf = (scene: Scene, locale: string, limit: number): Cue[] => {
  const lines: Line[] = [
    ...balanced(scene.head, locale, limit, HEAD_FONT).map((text: string): Line => ({ text, head: true })),
    ...balanced(scene.body, locale, limit, BODY_FONT).map((text: string): Line => ({ text, head: false })),
  ]
  const cues: Cue[] = []
  for (let index = 0; index < lines.length; index += 2) {
    cues.push({ key: `${locale}-${scene.key}-${index}`, lines: lines.slice(index, index + 2) })
  }
  return cues
}

// ---------- The playhead ----------
const sceneIndex = ref(0)
const progress = ref(0)

const cues = computed((): Cue[] => {
  void fontsTick.value
  const scene = scenes.value[sceneIndex.value]
  if (!scene || room.value <= 0) return []
  return cuesOf(scene, tag.value, room.value)
})
const cue = computed((): Cue | null => {
  const list = cues.value
  if (!list.length) return null
  return list[Math.min(list.length - 1, Math.floor(progress.value * list.length))]
})

let frame = 0
const read = () => {
  frame = 0
  const list = scenes.value
  if (!list.length) return
  // The line the eye rests on: a little above the middle of the screen.
  // On a short screen (a phone on its side) it sits lower, or the caption lags.
  const anchor = window.innerHeight * (window.innerHeight < 520 ? 0.6 : 0.45)
  const tops = list.map((scene: Scene) => document.getElementById(scene.target)?.getBoundingClientRect().top ?? null)
  let index = tops.findIndex((top: number | null) => top !== null)
  if (index < 0) return
  tops.forEach((top: number | null, position: number) => {
    if (top !== null && top <= anchor) index = position
  })
  const top = tops[index] ?? 0
  // Parts that sit side by side (three product cards in a row) share the stretch.
  const row = tops.flatMap((value: number | null, position: number) =>
    value !== null && Math.abs(value - top) < 8 ? [position] : [],
  )
  const next = tops.slice(row[row.length - 1] + 1).find((value: number | null) => value !== null)
  const bottom = next ?? document.documentElement.getBoundingClientRect().bottom
  // The first scene starts at the top of the page, not at the resting line.
  const lead = row[0] === 0 ? Math.max(0, anchor - (top + window.scrollY)) : 0
  const span = Math.max(1, bottom - top - lead)
  const through = Math.min(0.999, Math.max(0, (anchor - top - lead) / span)) * row.length
  const slot = Math.min(row.length - 1, Math.floor(through))
  sceneIndex.value = row[slot]
  progress.value = Math.min(0.999, through - slot)
}
const schedule = () => {
  if (!frame) frame = requestAnimationFrame(read)
}

const measure = () => {
  const element = track.value
  if (!element) return
  const style = getComputedStyle(element)
  family.value = style.fontFamily
  // A margin for the small differences between canvas and page text.
  room.value = Math.max(0, (element.clientWidth - 2 * 18) * 0.96)
  schedule()
}

let listening = false
const start = () => {
  if (listening) return
  listening = true
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', measure, { passive: true })
}
const stop = () => {
  if (!listening) return
  listening = false
  window.removeEventListener('scroll', schedule)
  window.removeEventListener('resize', measure)
  if (frame) cancelAnimationFrame(frame)
  frame = 0
}

const sync = async () => {
  if (!import.meta.client) return
  document.documentElement.toggleAttribute('data-fx-subs', enabled.value)
  if (!enabled.value) {
    stop()
    return
  }
  load(language.value)
  start()
  await nextTick()
  measure()
}

watch([enabled, language], () => void sync())
// A new language or a newly arrived file changes the text under the same playhead.
watch(scenes, () => schedule())

onMounted(() => {
  restore()
  void sync()
  void document.fonts?.ready.then(() => {
    fontsTick.value += 1
  })
})
onBeforeUnmount(() => {
  stop()
  document.documentElement.removeAttribute('data-fx-subs')
})
</script>
