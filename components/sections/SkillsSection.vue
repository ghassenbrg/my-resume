<template>
  <section v-if="groups.length" id="skills" class="sec" tabindex="-1" aria-labelledby="skills-title">
    <SectionHead id="skills" :title="uiCopy.sections.skillsTitle" :lead="uiCopy.sections.skillsLead" />
    <div ref="stackRef" class="stack" :class="{ 'is-filtered': Boolean(filter) }">
      <!-- Choose a role or a product: the skills it names light up where they sit in the stack. -->
      <div class="tile sk-filter reveal" role="group" :aria-label="bento.skills.stackFor">
        <p class="sk-filter__lead">
          <span class="fl-settle" aria-hidden="true"><AppIcon name="layers" :size="19" /></span>
          {{ bento.skills.stackFor }}
        </p>
        <div ref="stripRef" class="sk-filter__strip" :data-pill="pill.on ? '' : undefined" :style="{ '--pill-at': `${pill.at}ms` }">
          <!-- One dark pill glides to the button that is on. -->
          <span class="sk-filter__pill" :style="pillStyle" aria-hidden="true" />
          <button class="sk-filter__btn" type="button" :aria-pressed="!filter" @click="choose('', $event)">
            {{ bento.skills.all }}
          </button>
          <template v-for="stack in stacks" :key="stack.href">
            <i v-if="stack.first" class="sk-filter__sep" aria-hidden="true" />
            <button class="sk-filter__btn" type="button" :aria-pressed="filter === stack.href" @click="choose(stack.href, $event)">
              <img v-if="stack.image" :class="stack.kind" :src="stack.image" alt="" width="22" height="22" loading="lazy" decoding="async">
              <bdi>{{ stack.label }}</bdi>
            </button>
          </template>
        </div>
        <p class="sk-filter__count">
          <!-- The number on screen counts from the old value to the new one;
               the sentence that is read out changes once. -->
          <span class="sk-count">
            <span aria-hidden="true">{{ countParts[0] }}<span ref="countNumber" class="sk-count__n">{{ matched }}</span>{{ countParts[1] }}</span>
            <span class="sr-only" aria-live="polite">{{ count }}</span>
          </span>
          <span class="sk-legend"><i aria-hidden="true" />{{ uiCopy.meta.highlighted }}</span>
        </p>
      </div>

      <!-- The skill groups of the résumé, drawn as the layers of a system:
           clients on top, the services they call, the data under those, the
           platform everything runs on, and two groups that cut across them.
           Every skill is plain text; the order in the page is the résumé's. -->
      <article
        v-for="(group, index) in groups"
        :key="group.name"
        class="tile sk reveal"
        :class="[`sk--${group.slot.area}`, group.tone]"
        :style="{ '--i': index }"
      >
        <header class="sk__head">
          <p class="sk__layer">
            <span class="glyph" :data-layer="group.slot.layer" aria-hidden="true"><i /><i /><i /><i /></span>
            {{ bento.skills.layers[group.slot.layer] }}
          </p>
          <h3>{{ group.name }}</h3>
        </header>
        <ul class="chips sk__chips seq fl-pops">
          <li
            v-for="skill in group.skills"
            :key="skill.name"
            class="chip"
            :class="[{ 'is-core': skill.highlight }, stateOf(skill.name)]"
            :style="orderOf(skill.name)"
          >
            <span v-if="skill.highlight" class="sr-only">{{ uiCopy.meta.highlighted }}: </span><bdi>{{ skill.name }}</bdi>
          </li>
        </ul>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { countUp } from '~/composables/useCountUp'
import { prefersReducedMotion } from '~/composables/useMotion'
import AppIcon from '~/components/ui/AppIcon.vue'
import SectionHead from '~/components/ui/SectionHead.vue'
import { jobAnchor } from '~/composables/usePlaces'
import { SKILL_SLOTS, fill, getBentoCopy } from '~/data/bento'
import type { SkillSlot } from '~/data/bento'
import type { Experience, Project, Skill } from '~/types/cv'

/* Skills as an architecture drawing. Each group of the résumé is one layer of
 * a system (data/bento.ts says which), so the section shows how the skills fit
 * together and not only what they are called.
 *
 * "Light up the stack of": choose a role or a product and the skills it names
 * in its own tools are lit, the rest fade, and a counter says how many. The
 * light runs down the drawing like a request: layer by layer from the top
 * (the stylesheet gives each group its layer, `--ly`), chip by chip inside a
 * group (`--o`).
 * Nothing is reordered, hidden or removed, and the server renders plain text. */
const { cvData, uiCopy, activeLanguage } = useCvData()
const bento = computed(() => getBentoCopy(activeLanguage.value))

const TONES: Partial<Record<SkillSlot['area'], string>> = { backend: 'tile--c', ai: 'tile--c', cloud: 'tile--contrast' }
const groups = computed(() =>
  Object.entries(cvData.value?.skills ?? {}).map(([name, skills]: [string, Skill[]], index: number) => {
    // A group the drawing does not know yet is placed with the cross-cutting ones.
    const slot: SkillSlot = SKILL_SLOTS[index] ?? { area: 'quality', layer: 'across' }
    return { name, skills, slot, tone: TONES[slot.area] ?? '' }
  }),
)

/* Names to match a skill against a tool: the whole name, the name without its
 * bracketed part, each bracketed item and each side of a slash. So
 * "Keycloak (OAuth2, OIDC, JWT)" matches a role that lists "Keycloak". */
const ALIASES: [RegExp, string[]][] = [
  // Matched on the Latin part of the name, so the translated names match too.
  [/restful/, ['rest api']],
  [/llm/, ['llm apis', 'claude api']],
]
const aliasesOf = (name: string): string[] =>
  ALIASES.filter(([pattern]: [RegExp, string[]]) => pattern.test(name)).flatMap(([, keys]: [RegExp, string[]]) => keys)
const keysOf = (name: string): string[] => {
  const lower = name.toLowerCase().trim()
  const outside = lower.replace(/\(.*?\)/g, '').trim()
  const inside = [...lower.matchAll(/\((.*?)\)/g)].flatMap((match: RegExpMatchArray) => match[1].split(','))
  return [
    ...new Set(
      [lower, outside, ...inside, ...outside.split(' / '), ...aliasesOf(lower)]
        .map((key: string) => key.trim())
        .filter(Boolean),
    ),
  ]
}

interface Stack {
  label: string
  /** Anchor of the role or product in the page. */
  href: string
  image: string
  kind: 'is-logo' | 'is-app'
  /** First product after the employers: a divider goes before it. */
  first: boolean
  /** Lower-case keys of every tool the role or product names. */
  tools: Set<string>
}
/* Employers, then products, each once, in résumé order. */
const stacks = computed((): Stack[] => {
  const list: Stack[] = []
  const experience: Experience[] = cvData.value?.experience ?? []
  for (const role of experience) {
    const tools = [...(role.technologies ?? []), ...(role.projects ?? []).flatMap((project: Project) => project.technologies ?? [])]
    list.push({
      // "VERMEG for Banking and Insurance" reads as "VERMEG" on a button.
      label: role.company.split(' for ')[0],
      href: `#${jobAnchor(role)}`,
      image: role.logo ? `/${role.logo}` : '',
      kind: 'is-logo',
      first: false,
      tools: new Set(tools.flatMap(keysOf)),
    })
  }
  const employers = list.length
  const projects: Project[] = cvData.value?.projects ?? []
  for (const project of projects) {
    if (!project.featured || !project.slug) continue
    list.push({
      label: project.title,
      href: `#work-${project.slug}`,
      image: project.icon ?? '',
      kind: 'is-app',
      first: list.length === employers && employers > 0,
      tools: new Set(project.technologies.flatMap(keysOf)),
    })
  }
  return list
})

/** The chosen role or product, as the anchor of its entry; empty for all. */
const filter = ref('')
const allSkills = computed((): Skill[] => groups.value.flatMap((group: { skills: Skill[] }) => group.skills))
/* Skills the chosen role or product names, each with its place among the
 * matches of its own group. */
const matches = computed(() => {
  const found = new Map<string, number>()
  const chosen = stacks.value.find((stack: Stack) => stack.href === filter.value)
  if (!chosen) return found
  for (const group of groups.value) {
    let order = 0
    for (const skill of group.skills) {
      if (keysOf(skill.name).some((key: string) => chosen.tools.has(key))) {
        found.set(skill.name, order)
        order += 1
      }
    }
  }
  return found
})
const stateOf = (name: string): string => (!filter.value ? '' : matches.value.has(name) ? 'is-match' : 'is-dim')
/* Inside a group the matches light one after another (the stylesheet turns
 * `--o` into a delay; past the tenth they come together). */
const orderOf = (name: string): Record<string, string> | undefined => {
  const order = matches.value.get(name)
  return order === undefined ? undefined : { '--o': String(Math.min(order, 10)) }
}
const matched = computed(() => (filter.value ? matches.value.size : allSkills.value.length))
const count = computed(() => fill(bento.value.skills.count, { n: matched.value, total: allSkills.value.length }))
// The same sentence around the number, so the number alone can count.
const countParts = computed(() => fill(bento.value.skills.count, { n: '\u0001', total: allSkills.value.length }).split('\u0001'))

/* ---------- The number counts from what is on screen to the new value ---------- */
const countNumber = ref<HTMLElement | null>(null)
let stopCount = () => {}
let countFrom = 0
// Before the page is updated: note the number that is showing (a count may be under way).
watch(matched, () => {
  const showing = Number(countNumber.value?.textContent)
  countFrom = Number.isFinite(showing) ? showing : 0
  stopCount()
})
// After it: count to the number that is now in the page, with a small bump.
watch(
  matched,
  (to: number) => {
    const element = countNumber.value
    if (!element || prefersReducedMotion()) return
    element.textContent = String(to)
    stopCount = countUp(element, { from: countFrom, duration: 520 })
    element.animate([{ transform: 'scale(1.28)' }, { transform: 'none' }], { duration: 450, easing: SPRING })
  },
  { flush: 'post' },
)

/* ---------- The signal: matches bump as the light reaches them ---------- */
const SPRING = 'cubic-bezier(0.3, 1.4, 0.5, 1)'
const LAYER_MS = 130
const CHIP_MS = 22
const stackRef = ref<HTMLElement | null>(null)
let bumps: Animation[] = []
const runSignal = () => {
  for (const bump of bumps) bump.cancel()
  bumps = []
  if (!filter.value || prefersReducedMotion()) return
  stackRef.value?.querySelectorAll<HTMLElement>('.chip.is-match').forEach((chip: HTMLElement) => {
    // The same delay as the ring and the fade of this chip (bento-skills.css).
    const style = getComputedStyle(chip)
    const layer = Number(style.getPropertyValue('--ly')) || 0
    const order = Number(style.getPropertyValue('--o')) || 0
    bumps.push(
      chip.animate(
        [{ transform: 'scale(1)', easing: 'ease-out' }, { transform: 'scale(1.1)', offset: 0.32, easing: SPRING }, { transform: 'scale(1)' }],
        { duration: 440, delay: layer * LAYER_MS + order * CHIP_MS },
      ),
    )
  })
}

/* ---------- The pill under the button that is on ---------- */
const stripRef = ref<HTMLElement | null>(null)
const pill = reactive({ x: 0, y: 0, width: 0, height: 0, on: false, at: 0 })
/* The glide of the pill (bento-skills.css): 0.4 s on the page's "settle" curve. */
const PILL_MS = 400
const SETTLE = [0.2, 0.8, 0.2, 1]
/* How long the pill needs to come within `near` pixels of a button `distance`
 * pixels away. The chips are see-through, so the pill shows under a button's
 * words as it arrives: the button changes to its "on" colours when the pill
 * is half under it, which keeps the moment the words are hard to read as
 * short as one change of colour can. */
const pillArrival = (distance: number, near: number): number => {
  const [x1, y1, x2, y2] = SETTLE
  if (distance <= near) return 0
  for (let s = 0; s <= 1; s += 0.02) {
    const a = 3 * (1 - s) * (1 - s) * s
    const b = 3 * (1 - s) * s * s
    const c = s * s * s
    if ((1 - (a * y1 + b * y2 + c)) * distance <= near) return Math.round((a * x1 + b * x2 + c) * PILL_MS)
  }
  return PILL_MS
}
/* Half of the colour change's own length (bento-skills.css), so its middle falls on that moment. */
const HALF_CHANGE_MS = 40
const pillStyle = computed(() => ({
  width: `${pill.width}px`,
  height: `${pill.height}px`,
  transform: `translate(${pill.x}px, ${pill.y}px)`,
}))
let pillFrame = 0
const placePill = () => {
  const strip = stripRef.value
  const button = strip?.querySelector<HTMLElement>('.sk-filter__btn[aria-pressed="true"]')
  if (!button || !button.offsetWidth) {
    pill.on = false
    return
  }
  // Offsets are in the strip's own pixels, from its left edge in both
  // directions: right under the page's zoom and in Arabic, and while the
  // row is scrolled sideways on a phone.
  pill.x = button.offsetLeft
  pill.y = button.offsetTop
  pill.width = button.offsetWidth
  pill.height = button.offsetHeight
  // Shown one frame after its first place, so it does not fly in from the corner.
  if (!pill.on && !pillFrame) {
    pillFrame = requestAnimationFrame(() => {
      pillFrame = requestAnimationFrame(() => {
        pillFrame = 0
        pill.on = true
      })
    })
  }
}
watch(
  filter,
  () => {
    placePill()
    runSignal()
  },
  { flush: 'post' },
)
watch(activeLanguage, () => void nextTick(placePill))
let stripSizes: ResizeObserver | null = null
let arrival: MutationObserver | null = null
onMounted(() => {
  window.addEventListener('resize', placePill, { passive: true })
  void nextTick(placePill)
  // Button widths change once the web fonts arrive, or when the page's
  // language is written on <html> (each language has its own display face).
  void document.fonts?.ready.then(placePill)
  if (stripRef.value && 'ResizeObserver' in window) {
    stripSizes = new ResizeObserver(placePill)
    stripSizes.observe(stripRef.value)
  }
  // The first time the bar comes into view, the number counts up to all the skills
  // (not when the page is drawn again for another language: `data-still`).
  const tile = stripRef.value?.closest('.reveal')
  if (tile && !tile.hasAttribute('data-in') && 'MutationObserver' in window) {
    arrival = new MutationObserver(() => {
      if (!tile.hasAttribute('data-in')) return
      arrival?.disconnect()
      if (countNumber.value && !tile.hasAttribute('data-still')) stopCount = countUp(countNumber.value, { from: 0 })
    })
    arrival.observe(tile, { attributes: true, attributeFilter: ['data-in'] })
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', placePill)
  stripSizes?.disconnect()
  arrival?.disconnect()
  cancelAnimationFrame(pillFrame)
  stopCount()
  for (const bump of bumps) bump.cancel()
})

const choose = (href: string, event: Event) => {
  const button = event.currentTarget
  // Set before the choice, so the page gets the wait and the pressed state in one update.
  if (button instanceof HTMLElement) {
    const distance = Math.hypot(button.offsetLeft - pill.x, button.offsetTop - pill.y)
    pill.at = pill.on ? Math.max(0, pillArrival(distance, Math.min(button.offsetWidth, button.offsetHeight) / 2) - HALF_CHANGE_MS) : 0
  }
  filter.value = href
  // On narrow screens the row scrolls sideways: bring the chosen button to the middle.
  const strip = button instanceof HTMLElement ? button.parentElement : null
  if (strip && button instanceof HTMLElement && strip.scrollWidth > strip.clientWidth) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const delta = button.getBoundingClientRect().left + button.offsetWidth / 2 - (strip.getBoundingClientRect().left + strip.clientWidth / 2)
    strip.scrollBy({ left: delta, behavior: reduced ? 'auto' : 'smooth' })
  }
}

// The anchors of roles and products are the same in every language; keep the choice when it still exists.
watch(
  () => cvData.value,
  () => {
    if (filter.value && !stacks.value.some((stack: Stack) => stack.href === filter.value)) filter.value = ''
  },
)
</script>
