<template>
  <section v-if="groups.length" id="skills" class="section" tabindex="-1" aria-labelledby="skills-title">
    <div class="container">
      <SectionHead id="skills" index="04" :title="uiCopy.sections.skillsTitle" :lead="uiCopy.sections.skillsLead" />
      <div class="skills">
        <div v-for="[category, skills] in groups" :key="category" class="skill-group reveal">
          <h3 class="skill-group__title">{{ category }}</h3>
          <div class="skill-group__body">
            <ul class="chips">
              <li v-for="skill in skills" :key="skill.name">
                <!-- A skill that a role or product names is a button that lists them. -->
                <button
                  v-if="ready && usesOf(skill.name).length"
                  class="chip chip--button"
                  :class="{ 'chip--core': skill.highlight, 'is-open': open === skill.name }"
                  type="button"
                  :aria-expanded="open === skill.name"
                  :aria-controls="panelId"
                  @click="toggle(skill.name)"
                >
                  {{ skill.name }}<span v-if="skill.highlight" class="sr-only"> ({{ uiCopy.meta.highlighted }})</span>
                </button>
                <span v-else class="chip" :class="{ 'chip--core': skill.highlight }">
                  {{ skill.name }}<span v-if="skill.highlight" class="sr-only"> ({{ uiCopy.meta.highlighted }})</span>
                </span>
              </li>
            </ul>
            <p v-if="open && hasSkill(skills, open)" :id="panelId" class="skill-uses">
              <span class="skill-uses__lead"><strong>{{ open }}</strong> {{ uiCopy.meta.usedIn }}</span>
              <a v-for="use in usesOf(open)" :key="use.href" class="skill-uses__link" :href="use.href">
                {{ use.label }}
              </a>
            </p>
          </div>
        </div>
      </div>
      <p class="skills__legend">
        <span class="chip chip--core" aria-hidden="true">Java</span>
        {{ uiCopy.meta.highlighted }}
        <span v-if="ready" class="skills__hint">· {{ uiCopy.meta.skillsHint }}</span>
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import SectionHead from '~/components/ui/SectionHead.vue'
import { jobAnchor } from '~/composables/usePlaces'
import type { Experience, Project, Skill } from '~/types/cv'

/* Skills as plain text grouped by area, so people and parsers read the same
 * list. Core strengths are marked visually and for screen readers.
 *
 * In the browser, a skill that a role or a product names in its own tools
 * becomes a button: it lists those roles and products as links. The server
 * renders plain text only. */
const { cvData, uiCopy } = useCvData()
const groups = computed(() => Object.entries(cvData.value?.skills ?? {}))
const panelId = 'skill-uses'

interface Use {
  label: string
  href: string
}

/* Names to match a skill against a tool: the whole name, the name without its
 * bracketed part, each bracketed item and each side of a slash. So
 * "Keycloak (OAuth2, OIDC, JWT)" matches a role that lists "Keycloak". */
const ALIASES: Record<string, string[]> = {
  'restful api design': ['rest api'],
  'llm api integration': ['llm apis', 'claude api'],
}
const keysOf = (name: string): string[] => {
  const lower = name.toLowerCase().trim()
  const outside = lower.replace(/\(.*?\)/g, '').trim()
  const inside = [...lower.matchAll(/\((.*?)\)/g)].flatMap((match: RegExpMatchArray) => match[1].split(','))
  return [
    ...new Set(
      [lower, outside, ...inside, ...outside.split(' / '), ...(ALIASES[lower] ?? [])]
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
    const use = { label: role.company, href: `#${jobAnchor(role)}` }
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
// A skill name belongs to one language.
watch(
  () => cvData.value,
  () => {
    open.value = ''
  },
)
</script>
