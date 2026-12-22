import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import fixture from '../fixtures/cv-data.json'
import { normalizeCvData } from '~/composables/useCvData'
import type { CVData } from '~/types/cv'

const readSource = (relativePath: string) =>
  readFileSync(resolve(process.cwd(), relativePath), 'utf8')

describe('resume content contract', () => {
  it('passes hero tagline and about highlights through normalization', () => {
    const normalized = normalizeCvData(fixture as CVData)

    expect(normalized.hero.tagline).toBeTruthy()
    expect(normalized.about.highlights?.length).toBeGreaterThan(0)
    expect(normalized.about.highlights?.[0]).toEqual(
      expect.objectContaining({ value: expect.any(String), label: expect.any(String) }),
    )
  })

  it('keeps experience entries renderable with real company logos', () => {
    const data = fixture as CVData

    expect(data.experience.length).toBeGreaterThan(0)
    expect(data.experience.every((entry) => entry.startDate && entry.company)).toBe(true)
  })

  it('publishes the same personal and professional projects in every language', () => {
    const projectsFor = (lang: string) =>
      (JSON.parse(readSource(`public/cv-data-${lang}.json`)) as CVData).projects

    const reference = projectsFor('en')
    const signature = (projects: CVData['projects']) =>
      projects.map((project) => `${project.kind}:${project.link ?? ''}:${project.repo ?? ''}`)

    expect(reference.some((project) => project.kind === 'personal')).toBe(true)
    expect(reference.every((project) => project.kind === 'personal' || project.kind === 'professional')).toBe(true)

    for (const lang of ['fr', 'jp', 'ar']) {
      expect(signature(projectsFor(lang))).toEqual(signature(reference))
    }
  })
})

describe('section implementation guards', () => {
  it('renders the contact section as links-only (no message form / EmailJS)', () => {
    const source = readSource('components/sections/ContactSection.vue')

    expect(source).toContain('contact-card')
    expect(source).toContain('mailto:')
    expect(source).not.toMatch(/<form/)
    expect(source).not.toMatch(/<textarea/)
    expect(source).not.toMatch(/emailjs/i)
  })

  it('renders experience entries from the company logo asset, with dates as <time>', () => {
    const source = readSource('components/sections/ExperienceEntry.vue')

    expect(source).toContain('exp.logo')
    expect(source).toContain('company-logo')
    expect(source).toContain('/${exp.logo}')
    expect(source).toContain('<time :datetime="exp.startDate.slice(0, 7)">')
    expect(source).toContain('exp.technologies')
  })

  it('renders skills as plain text chips, with the same groups in every language', () => {
    const source = readSource('components/sections/SkillsSection.vue')
    expect(source).toContain('{{ skill.name }}')
    expect(source).toContain('uiCopy.meta.highlighted')
    // No icon font or icon component stands in for a skill name.
    expect(source).not.toMatch(/<Icon|SkillGlyph|iconify/)

    const groupSizes = (lang: string) =>
      Object.values((JSON.parse(readSource(`public/cv-data-${lang}.json`)) as CVData).skills).map((items) => items.length)
    for (const lang of ['fr', 'jp', 'ar']) {
      expect(groupSizes(lang), lang).toEqual(groupSizes('en'))
    }
  })

  it('features six personal products and associates company projects with their roles', () => {
    for (const lang of ['en', 'fr', 'jp', 'ar']) {
      const data = JSON.parse(readSource(`public/cv-data-${lang}.json`)) as CVData
      expect(data.projects.filter(project => project.featured).map(project => project.title)).toEqual([
        'Pockito', 'Slide Agent', 'Playtime', 'Sidefolk', 'SubMate', 'Downshelf',
      ])
      expect(data.projects.every(project => project.kind === 'personal')).toBe(true)
      expect(data.projects.map(project => project.title)).not.toContain('TermLoom')
      expect(data.experience.some(experience => experience.projects?.length)).toBe(true)
    }
  })

  it('ships every screenshot and icon the featured products reference', () => {
    const data = JSON.parse(readSource('public/cv-data-en.json')) as CVData
    const featured = data.projects.filter(project => project.featured)

    for (const project of featured) {
      expect(project.images?.length, project.title).toBeGreaterThanOrEqual(3)
      expect(project.icon, project.title).toMatch(/^\/work\/[a-z-]+\/icon\.webp$/)
      for (const path of [project.icon!, ...project.images!.map(image => image.src)]) {
        expect(existsSync(resolve(process.cwd(), `public${path}`)), path).toBe(true)
      }
    }
  })

  it('shows product screenshots as buttons that open a native dialog viewer', () => {
    const card = readSource('components/work/ProjectCard.vue')
    const viewer = readSource('components/work/ScreenshotViewer.vue')
    const frame = readSource('components/work/ScreenshotFrame.vue')

    expect(card).toContain('<ProjectStage')
    expect(card).toContain('openViewer(')
    expect(card).toContain('project.outcomes')
    expect(viewer).toContain('<dialog')
    expect(viewer).toContain(':alt="current.alt"')
    expect(frame).toContain(':alt="image.alt"')
  })

  it('drives the hero from the data-driven tagline and headline, with the globe in place of a portrait', () => {
    const source = readSource('components/sections/HeroSection.vue')

    expect(source).toContain('hero.tagline')
    expect(source).toContain('hero.headline')
    expect(source).toContain('uiCopy.actions.downloadCV')
    expect(source).toContain('<HeroGlobe')
    // No portrait, and the 3D scene stays inside its own component.
    expect(source).not.toMatch(/photo|portrait/i)
    expect(source).not.toContain('<canvas')
    // Shortcuts to the product write-ups come from the data.
    expect(source).toContain('`#work-${product.slug}`')
  })

  it('draws the globe on the server as SVG: no canvas, no 3D library, places as real links', () => {
    const source = readSource('components/hero/HeroGlobe.vue')
    const packageJson = JSON.parse(readSource('package.json')) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> }

    // The picture is complete in the HTML the server sends; motion is CSS only.
    expect(source).toContain('GLOBE_GEOMETRY')
    expect(source).not.toContain('<canvas')
    expect(source).not.toMatch(/from 'three'|import\('three/)
    expect(Object.keys({ ...packageJson.dependencies, ...packageJson.devDependencies })).not.toContain('three')
    // The line work comes from a server-only plugin and is read back from the page in the browser,
    // so its path data is never part of the script bundle.
    expect(source).toContain('import.meta.server')
    expect(source).toContain('v-html="lines"')
    expect(source).not.toMatch(/^import \{ GLOBE_LINES/m)
    expect(existsSync(resolve(process.cwd(), 'plugins/globe.server.ts'))).toBe(true)
    // The drawing is decoration; the three places are links with text.
    expect(source).toMatch(/<figure class="globe__art" aria-hidden="true">/)
    expect(source).toContain(':href="`#${place.anchor}`"')
    expect(source).toContain('{{ cityName(place.city) }}')
    expect(source).toContain('place.employers')
  })

  it('derives the places from the experience entries and links them to their roles', () => {
    const places = readSource('composables/usePlaces.ts')
    const globe = readSource('components/hero/HeroGlobe.vue')
    const strip = readSource('components/sections/ExperienceSection.vue')
    const entry = readSource('components/sections/ExperienceEntry.vue')

    expect(places).toContain('cvData.value?.experience')
    expect(globe).toContain('usePlaces()')
    // The time strip is drawn from the same entries and links to the same anchors.
    expect(strip).toContain('usePlaces()')
    expect(strip).toContain(':href="`#${stay.anchor}`"')
    expect(strip).toContain(':href="`#${leg.anchor}`"')
    expect(strip).toContain('monthsOf(role.startDate, role.endDate)')
    expect(entry).toContain(':id="anchor"')
  })

  it('renders skills as plain text on the server and adds the where-used buttons in the browser', () => {
    const source = readSource('components/sections/SkillsSection.vue')

    expect(source).toContain('v-if="ready && usesOf(skill.name).length"')
    expect(source).toContain('<span v-else class="chip"')
    expect(source).toContain(':aria-expanded="open === skill.name"')
    expect(source).toMatch(/onMounted\(\(\) => \{\s*ready\.value = true/)
  })

  it('composes the page with the combined credentials section in design order', () => {
    const source = readSource('pages/index.vue')

    expect(source).toContain('HeroSection')
    expect(source).toContain('CredentialsSection')
    expect(source).not.toContain('LazySectionMount')
    expect(source).not.toContain('LanguagesSection')
  })

  it('orders the page as profile, experience, work, skills, credentials, contact', () => {
    const source = readSource('pages/index.vue')
    const order = ['<HeroSection', '<AboutSection', '<ExperienceSection', '<ProjectsSection', '<SkillsSection', '<CredentialsSection', '<ContactSection']
      .map((tag) => source.indexOf(tag))

    expect(order.every((index) => index >= 0)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
  })

  it('serves its own fonts and links the machine-readable résumé files', () => {
    const app = readSource('app.vue')
    const styles = readSource('assets/css/main.css')

    expect(app).not.toMatch(/fonts\.googleapis|fonts\.gstatic/)
    expect(styles).not.toMatch(/https?:\/\//)
    expect(app).toContain("href: '/llms-full.txt'")
    expect(app).toContain("href: '/resume.json'")
    expect(readSource('nginx.conf')).not.toMatch(/fonts\.googleapis|fonts\.gstatic/)
  })

  it('keeps the navigation theme toggle and language switch wired', () => {
    const source = readSource('components/layout/AppNav.vue')

    expect(source).toContain('toggleTheme')
    expect(source).toContain('setActiveLanguage')
    expect(source).toContain('lang-menu')
  })
})
