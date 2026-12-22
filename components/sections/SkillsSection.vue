<template>
  <section v-if="groups.length" id="skills" class="section" tabindex="-1" aria-labelledby="skills-title">
    <div class="container">
      <SectionHead id="skills" index="04" :title="uiCopy.sections.skillsTitle" :lead="uiCopy.sections.skillsLead" />
      <!-- "Stack for…": which of these skills one role or one product names.
           It arrives in the browser; the space is kept so nothing moves. -->
      <div class="stack-for">
        <template v-if="ready && stacks.length">
          <p id="stack-for-label" class="stack-for__label">{{ voice.stack.label }}</p>
          <div
            ref="strip"
            class="stack-for__strip"
            role="group"
            aria-labelledby="stack-for-label"
            :data-more-start="more.start ? '' : undefined"
            :data-more-end="more.end ? '' : undefined"
            @scroll.passive="onStripScroll"
          >
            <button
              class="stack-for__item"
              :class="{ 'is-on': !filter }"
              type="button"
              :aria-pressed="!filter"
              @click="choose('', $event)"
            >
              {{ voice.stack.all }}
            </button>
            <template v-for="stack in stacks" :key="stack.href">
              <span v-if="stack.first" class="stack-for__sep" aria-hidden="true" />
              <button
                class="stack-for__item"
                :class="{ 'is-on': filter === stack.href }"
                type="button"
                :aria-pressed="filter === stack.href"
                @click="choose(stack.href, $event)"
              >
                <bdi>{{ stack.label }}</bdi>
              </button>
            </template>
          </div>
          <p class="stack-for__count" aria-live="polite">
            <template v-for="(part, index) in count" :key="index">
              <bdi v-if="part.code" dir="ltr">{{ part.text }}</bdi>
              <template v-else>{{ part.text }}</template>
            </template>
            <span class="sr-only">{{ ` ${voice.stack.unit}` }}</span>
          </p>
        </template>
      </div>
      <div class="skills skills--fx" :class="{ 'is-filtered': Boolean(filter) }">
        <div v-for="[category, skills] in groups" :key="category" class="skill-group reveal">
          <h3 class="skill-group__title">{{ category }}</h3>
          <div class="skill-group__body">
            <ul class="chips">
              <li v-for="skill in skills" :key="skill.name">
                <!-- A skill that a role or product names is a button that lists them. -->
                <button
                  v-if="ready && usesOf(skill.name).length"
                  class="chip chip--button"
                  :class="[{ 'chip--core': skill.highlight, 'is-open': open === skill.name }, stateOf(skill.name)]"
                  :style="orderOf(skill.name)"
                  type="button"
                  :aria-expanded="open === skill.name"
                  :aria-controls="panelId"
                  @click="toggle(skill.name)"
                >
                  {{ skill.name }}<span v-if="skill.highlight" class="sr-only"> ({{ uiCopy.meta.highlighted }})</span>
                </button>
                <span v-else class="chip" :class="[{ 'chip--core': skill.highlight }, stateOf(skill.name)]">
                  {{ skill.name }}<span v-if="skill.highlight" class="sr-only"> ({{ uiCopy.meta.highlighted }})</span>
                </span>
              </li>
            </ul>
            <p v-if="open && hasSkill(skills, open)" :id="panelId" class="skill-uses">
              <span class="skill-uses__lead"><strong>{{ open }}</strong> {{ uiCopy.meta.usedIn }}</span>
              <a
                v-for="use in usesOf(open)"
                :key="use.href"
                class="skill-uses__link"
                :class="{ 'is-current': use.href === filter }"
                :href="use.href"
              >
                {{ use.label }}
              </a>
            </p>
          </div>
        </div>
        <!-- The key sits in the grid, in the cell the last row leaves empty. -->
        <p class="skills__legend skills__key">
          <span class="skills__key-mark">
            <span class="chip chip--core" aria-hidden="true">Java</span>
            {{ uiCopy.meta.highlighted }}
          </span>
          <span v-if="ready" class="skills__hint">{{ uiCopy.meta.skillsHint }}</span>
        </p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import SectionHead from '~/components/ui/SectionHead.vue'
import { jobAnchor } from '~/composables/usePlaces'
import { fillVoice, getVoiceCopy } from '~/data/fx/voice'
import type { VoicePart } from '~/data/fx/voice'
import type { Experience, Project, Skill } from '~/types/cv'

/* Skills as plain text grouped by area, so people and parsers read the same
 * list. Core strengths are marked visually and for screen readers.
 *
 * In the browser, a skill that a role or a product names in its own tools
 * becomes a button: it lists those roles and products as links. The server
 * renders plain text only.
 *
 * The same map read the other way is the "Stack for…" row: choose a role or a
 * product and the skills it names are tinted, the rest fade, and a counter
 * says how many. Nothing is reordered, hidden or removed. */
const { cvData, uiCopy, activeLanguage } = useCvData()
const voice = computed(() => getVoiceCopy(activeLanguage.value))
const groups = computed(() => Object.entries(cvData.value?.skills ?? {}))
const panelId = 'skill-uses'

interface Use {
  label: string
  href: string
}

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

const uses = computed(() => {
  const map = new Map<string, Use[]>()
  const add = (tool: string, use: Use) => {
    for (const key of keysOf(tool)) {
      const list = map.get(key) ?? []
      if (!list.some((item: Use) => item.href === use.href)) list.push(use)
      map.set(key, list)
    }
  }
  const experience: Experience[] = cvData.value?.experience ?? []
  for (const role of experience) {
    // "VERMEG for Banking and Insurance" reads as "VERMEG" on a button.
    const use = { label: role.company.split(' for ')[0], href: `#${jobAnchor(role)}` }
    const tools = [
      ...(role.technologies ?? []),
      ...(role.projects ?? []).flatMap((project: Project) => project.technologies ?? []),
    ]
    tools.forEach((tool: string) => add(tool, use))
  }
  const projects: Project[] = cvData.value?.projects ?? []
  for (const project of projects) {
    if (!project.featured || !project.slug) continue
    const use = { label: project.title, href: `#work-${project.slug}` }
    project.technologies.forEach((tool: string) => add(tool, use))
  }
  return map
})

const usesOf = (name: string): Use[] => {
  const found: Use[] = []
  for (const key of keysOf(name)) {
    for (const use of uses.value.get(key) ?? []) {
      if (!found.some((item: Use) => item.href === use.href)) found.push(use)
    }
  }
  return found
}

// Buttons appear after hydration; before that every skill is plain text.
const ready = ref(false)
onMounted(() => {
  ready.value = true
})

const open = ref('')
const hasSkill = (skills: Skill[], name: string) => skills.some((skill: Skill) => skill.name === name)
const toggle = (name: string) => {
  open.value = open.value === name ? '' : name
}

// ---------- Stack for… ----------
interface Stack extends Use {
  /** First product after the employers: a divider goes before it. */
  first: boolean
}
/* Employers, then products, each once, in résumé order. */
const stacks = computed((): Stack[] => {
  const list: Stack[] = []
  const experience: Experience[] = cvData.value?.experience ?? []
  for (const role of experience) {
    const href = `#${jobAnchor(role)}`
    if (!list.some((item: Stack) => item.href === href)) {
      list.push({ label: role.company.split(' for ')[0], href, first: false })
    }
  }
  const employers = list.length
  const projects: Project[] = cvData.value?.projects ?? []
  for (const project of projects) {
    if (!project.featured || !project.slug) continue
    list.push({ label: project.title, href: `#work-${project.slug}`, first: list.length === employers && employers > 0 })
  }
  return list
})

/** The chosen role or product, as the anchor of its entry; empty for all. */
const filter = ref('')
const allSkills = computed((): Skill[] => groups.value.flatMap((group: [string, Skill[]]) => group[1]))
/* Skills the chosen role or product names, with their place in reading order. */
const matches = computed(() => {
  const found = new Map<string, number>()
  if (!filter.value) return found
  for (const skill of allSkills.value) {
    if (usesOf(skill.name).some((use: Use) => use.href === filter.value)) found.set(skill.name, found.size)
  }
  return found
})
const stateOf = (name: string): string => (!filter.value ? '' : matches.value.has(name) ? 'is-match' : 'is-dim')
/* Matching skills light up one after another: 45 ms apart, the first six. */
const orderOf = (name: string): Record<string, string> | undefined => {
  const order = matches.value.get(name)
  return order === undefined ? undefined : { '--i': String(Math.min(order, 6)) }
}
const count = computed((): VoicePart[] => {
  const total = allSkills.value.length
  return fillVoice(voice.value.stack.count, {
    n: String(filter.value ? matches.value.size : total),
    total: String(total),
  })
})

// On narrow screens the row scrolls sideways: fade the side that has more.
const strip = ref<HTMLElement | null>(null)
const more = reactive({ start: false, end: false })
let stripFrame = 0
const readStrip = () => {
  stripFrame = 0
  const element = strip.value
  if (!element) return
  // Right to left, the scroll position counts down from zero.
  const offset = Math.abs(element.scrollLeft)
  const room = element.scrollWidth - element.clientWidth
  more.start = offset > 4
  more.end = offset < room - 4
}
const onStripScroll = () => {
  if (!stripFrame) stripFrame = requestAnimationFrame(readStrip)
}
const choose = (href: string, event: Event) => {
  filter.value = href
  // Bring the chosen button to the middle of the strip.
  const element = strip.value
  const button = event.currentTarget
  if (element && button instanceof HTMLElement && element.scrollWidth > element.clientWidth) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    element.scrollTo({
      left: button.offsetLeft - (element.clientWidth - button.offsetWidth) / 2,
      behavior: reduced ? 'auto' : 'smooth',
    })
  }
}
watch(ready, async () => {
  await nextTick()
  readStrip()
  window.addEventListener('resize', onStripScroll, { passive: true })
})
onBeforeUnmount(() => {
  if (!import.meta.client) return
  window.removeEventListener('resize', onStripScroll)
  if (stripFrame) cancelAnimationFrame(stripFrame)
})

// A skill name belongs to one language; the anchors of roles and products do not.
watch(
  () => cvData.value,
  async () => {
    open.value = ''
    if (filter.value && !stacks.value.some((item: Stack) => item.href === filter.value)) filter.value = ''
    await nextTick()
    readStrip()
  },
)
</script>
