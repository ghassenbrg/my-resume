<template>
  <section v-if="groups.length" id="skills" class="block" tabindex="-1">
    <div class="wrap">
      <SectionHead :title="uiCopy.sections.skillsTitle" :lead="uiCopy.sections.skillsLead" :step="4" />
      <p class="sky-key reveal">
        <span class="sky-key__mark"><span class="sky-key__star" aria-hidden="true"></span>{{ uiCopy.meta.highlighted }}</span>
        <span v-if="ready" class="sky-key__hint">{{ uiCopy.meta.skillsHint }}</span>
      </p>

      <!-- Each group is a constellation: one star per skill, the core ones brighter. -->
      <div class="sky">
        <section v-for="(group, order) in groups" :key="group.name" class="sky__group reveal" :class="`sky__group--${order + 1}`" :style="{ '--i': order % 3 }" @pointerleave="hot = null">
          <div class="sky__stars" aria-hidden="true">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false"><polyline :points="group.line" /></svg>
            <b v-for="(speck, index) in group.dust" :key="index" :style="{ left: `${speck.x}%`, top: `${speck.y}%`, opacity: speck.o }"></b>
            <i
              v-for="star in group.stars"
              :key="star.key"
              class="star"
              :class="{ 'is-core': star.core, 'is-hot': hot === star.key }"
              :style="{ left: `${star.x}%`, top: `${star.y}%`, '--s': star.size }"
              @pointerenter="hot = star.key"
            ></i>
          </div>
          <h3>{{ group.name }}</h3>
          <ul class="sky__list">
            <li v-for="(skill, index) in group.skills" :key="skill.name" @pointerenter="hot = group.stars[index]?.key ?? null">
              <!-- A skill that a role or a product names is a button that lists them. -->
              <button
                v-if="ready && usesOf(skill.name).length"
                class="chip chip--button"
                :class="{ 'is-core': skill.highlight, 'is-hot': hot === group.stars[index]?.key, 'is-open': open === skill.name }"
                type="button"
                :aria-expanded="open === skill.name"
                :aria-controls="open === skill.name ? panelId : undefined"
                @click="toggle(skill.name)"
              >
                {{ skill.name }}<span v-if="skill.highlight" class="sr-only"> ({{ uiCopy.meta.highlighted }})</span>
              </button>
              <span v-else class="chip" :class="{ 'is-core': skill.highlight, 'is-hot': hot === group.stars[index]?.key }">
                {{ skill.name }}<span v-if="skill.highlight" class="sr-only"> ({{ uiCopy.meta.highlighted }})</span>
              </span>
            </li>
          </ul>
          <p v-if="open && hasSkill(group.skills, open)" :id="panelId" class="sky__uses">
            <span><strong>{{ open }}</strong> {{ uiCopy.meta.usedIn }}</span>
            <a v-for="use in usesOf(open)" :key="use.href" :href="use.href" @click="trackEvent('navigation_click', { section: use.href.slice(1) })">{{ use.label }}</a>
          </p>
        </section>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import SectionHead from '~/components/ui/SectionHead.vue'
import { jobAnchor } from '~/composables/usePlaces'
import type { Experience, Project, RuntimeSkill } from '~/types/cv'

/* Skills as a star chart. The groups and their order are the résumé data's;
 * every skill is a line of text. Above each group its skills are drawn as a
 * constellation, one star per skill in the same order, so the picture is
 * only ever a second view of the list. Pointing at a star lights its skill
 * and the other way round.
 *
 * In the browser, a skill that a role or a product names in its own tools
 * becomes a button: it lists those roles and products as links. The server
 * renders plain text only. */
const { cvData, uiCopy } = useCvData()
const { trackEvent } = useAnalytics()
const hot = ref<string | null>(null)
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
    // "VERMEG for Banking and Insurance" reads as "VERMEG" on a link.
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
const hasSkill = (skills: RuntimeSkill[], name: string) => skills.some((skill: RuntimeSkill) => skill.name === name)
const toggle = (name: string) => {
  open.value = open.value === name ? '' : name
}

// The same position always lands at the same place, on every render.
const seedOf = (text: string) => {
  let hash = 2166136261
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return ((hash >>> 0) % 1000) / 1000
}
const round = (value: number) => Number(value.toFixed(1))

const groups = computed(() =>
  Object.entries(cvData.value?.skills ?? {}).map(([name, skills], groupIndex: number) => {
    const list = skills as RuntimeSkill[]
    // Group and position are the same in every language, so the figure is too.
    const seed = (label: string, index: number) => seedOf(`${label}-${groupIndex}-${index}`)
    // Uneven steps along the chart and a slow wander up and down: a figure, not a graph.
    const steps = list.map((_: RuntimeSkill, index: number) => (index === 0 ? 0 : 0.55 + seed('step', index) * 0.9))
    const span = steps.reduce((total: number, step: number) => total + step, 0) || 1
    const phase = seed('phase', 0) * Math.PI * 2
    const turns = 0.9 + seed('turns', 0) * 0.9
    let travelled = 0
    const stars = list.map((skill: RuntimeSkill, index: number) => {
      travelled += steps[index]
      const along = list.length === 1 ? 0.5 : travelled / span
      const wave = Math.sin(phase + along * Math.PI * 2 * turns) * 0.3
      const jitter = (seed('y', index) - 0.5) * 0.34
      return {
        key: `${groupIndex}-${index}`,
        x: round(5 + along * 90),
        y: round(Math.min(88, Math.max(12, (0.5 + wave + jitter) * 100))),
        size: skill.highlight ? 1 : round(0.5 + seed('size', index) * 0.35),
        core: skill.highlight,
      }
    })
    // A few faint stars that belong to no skill, so the figure sits in a sky.
    const dust = Array.from({ length: 7 }, (_: unknown, index: number) => ({
      x: round(2 + seed('dust-x', index) * 96),
      y: round(4 + seed('dust-y', index) * 92),
      o: round(0.18 + seed('dust-o', index) * 0.3),
    }))
    return { name, skills: list, stars, dust, line: stars.map((star) => `${star.x},${star.y}`).join(' ') }
  }),
)
</script>
