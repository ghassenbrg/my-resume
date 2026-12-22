<template>
  <section v-if="groups.length" id="skills" class="sec" tabindex="-1" aria-labelledby="skills-title">
    <SectionHead id="skills" :title="uiCopy.sections.skillsTitle" :lead="uiCopy.sections.skillsLead" />
    <div class="stack" :class="{ 'is-filtered': Boolean(filter) }">
      <!-- Choose a role or a product: the skills it names light up where they sit in the stack. -->
      <div class="tile sk-filter reveal" role="group" :aria-label="bento.skills.stackFor">
        <p class="sk-filter__lead">
          <AppIcon name="layers" :size="19" />
          {{ bento.skills.stackFor }}
        </p>
        <div class="sk-filter__strip">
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
          <span aria-live="polite">{{ count }}</span>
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
        <ul class="chips sk__chips">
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
 * in its own tools are lit, the rest fade, and a counter says how many.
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
/* Skills the chosen role or product names, with their place in reading order. */
const matches = computed(() => {
  const found = new Map<string, number>()
  const chosen = stacks.value.find((stack: Stack) => stack.href === filter.value)
  if (!chosen) return found
  for (const skill of allSkills.value) {
    if (keysOf(skill.name).some((key: string) => chosen.tools.has(key))) found.set(skill.name, found.size)
  }
  return found
})
const stateOf = (name: string): string => (!filter.value ? '' : matches.value.has(name) ? 'is-match' : 'is-dim')
/* Matching skills light up one after another, the first eight 40 ms apart. */
const orderOf = (name: string): Record<string, string> | undefined => {
  const order = matches.value.get(name)
  return order === undefined ? undefined : { '--o': String(Math.min(order, 8)) }
}
const count = computed(() => {
  const total = allSkills.value.length
  return fill(bento.value.skills.count, { n: filter.value ? matches.value.size : total, total })
})

const choose = (href: string, event: Event) => {
  filter.value = href
  // On narrow screens the row scrolls sideways: bring the chosen button to the middle.
  const button = event.currentTarget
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
