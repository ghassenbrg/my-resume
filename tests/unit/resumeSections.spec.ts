import { existsSync, readdirSync, readFileSync } from 'node:fs'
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

    expect(source).toContain('t-contact')
    expect(source).toContain('mailto:')
    expect(source).toContain(':href="cvLink"')
    expect(source).toContain(':href="profile.url"')
    expect(source).not.toMatch(/<form/)
    expect(source).not.toMatch(/<textarea/)
    expect(source).not.toMatch(/<input/)
    expect(source).not.toMatch(/emailjs/i)
    // The phone number is not printed on the page.
    expect(source).not.toMatch(/contact\.phone|tel:/)
  })

  it('renders experience entries from the company logo asset, with dates as <time>', () => {
    const source = readSource('components/sections/ExperienceEntry.vue')

    expect(source).toContain('exp.logo')
    expect(source).toContain('company-logo')
    expect(source).toContain('/${exp.logo}')
    expect(source).toContain('<time :datetime="exp.startDate.slice(0, 7)">')
    expect(source).toContain('exp.technologies')
    // The logo is named by its company and sits on a white tile in both themes.
    expect(source).toContain(':alt="exp.company"')
    expect(readSource('assets/css/main.css')).toMatch(/\.logo \{[^}]*background: #fff;/)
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

  it('shows the role and period of each product, and the summary of each company project', () => {
    const tile = readSource('components/work/ProductTile.vue')
    const entry = readSource('components/sections/ExperienceEntry.vue')

    for (const field of ['project.title', 'project.platforms', 'project.status', 'project.summary', 'project.role', 'project.period']) {
      expect(tile).toContain(`{{ ${field} }}`)
    }
    for (const field of ['project.title', 'project.role', 'project.period', 'project.summary']) {
      expect(entry).toContain(`{{ ${field} }}`)
    }
    expect(entry).toContain('v-for="outcome in project.outcomes"')
  })

  it('preloads the first-screen fonts by path, and keeps each display font to its own language', () => {
    const app = readSource('app.vue')
    const css = readSource('assets/css/main.css')

    // In the browser an imported asset is a full address; left as it is, the
    // preload tag would be written twice and each font fetched twice.
    expect(app).toMatch(/href: href\.replace\(/)
    const stack = (selector: string) => css.match(new RegExp(`${selector} \\{[^}]*--round: ([^;]+);`))?.[1] ?? ''
    expect(stack(':root')).toContain('"Open Runde"')
    expect(stack(':root')).not.toMatch(/M PLUS|Rubik/)
    expect(stack('html\\[lang="ja"\\]')).toContain('"M PLUS Rounded 1c"')
    expect(stack('html\\[lang="ar"\\]')).toContain('"Rubik"')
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
    const tile = readSource('components/work/ProductTile.vue')
    const viewer = readSource('components/work/ScreenshotViewer.vue')

    expect(tile).toMatch(/<button[\s\S]*?class="shot"[\s\S]*?@click="open\(project, shot\.index\)"/)
    expect(tile).toContain('project.outcomes')
    expect(tile).toContain(':alt="shot.image.alt"')
    expect(viewer).toContain('<dialog')
    expect(viewer).toContain(':alt="current.alt"')
    // Arrow keys and a swipe both turn the page.
    expect(viewer).toContain("event.key === 'ArrowLeft'")
    expect(viewer).toContain('@pointerdown="onSwipeStart"')
  })

  it('drives the hero from the data-driven tagline and headline, with fact tiles in place of a portrait', () => {
    const source = readSource('components/sections/HeroSection.vue')

    expect(source).toContain('hero.tagline')
    expect(source).toContain('hero.headline')
    expect(source).toContain('uiCopy.actions.downloadCV')
    expect(source).toContain('<FukuokaClock')
    // One heading holds the name; the Latin spelling stays beside it on /ja and /ar.
    expect(source.match(/<h1/g)?.length).toBe(1)
    expect(source).toContain('v-if="hero.latinName"')
    // No portrait, and nothing drawn on a canvas.
    expect(source).not.toMatch(/photo|portrait/i)
    expect(source).not.toContain('<canvas')
    // Shortcuts to the product write-ups come from the data.
    expect(source).toContain('`#work-${product.slug}`')
    // The numbers on the tiles are counted from the résumé data.
    expect(source).toContain('{{ places.length }}')
    expect(source).toContain('{{ products.length }}')
    expect(source).toContain('about.highlights?.[0]?.value')
  })

  it('keeps the live clock safe to render on the server: a fixed placeholder first, the time after mount', () => {
    const source = readSource('components/hero/FukuokaClock.vue')

    // The server and the first client render agree: no time is read before mount.
    expect(source).toContain("const hours = ref('--')")
    expect(source).toContain("const minutes = ref('--')")
    expect(source).toContain('onMounted(tick)')
    expect(source.replace(/const tick = \(\) => \{[\s\S]*?\n\}\n/, '')).not.toMatch(/new Date\(|Date\.now\(/)
    // One update a minute, cleared when the clock leaves the page.
    expect(source).toContain('window.setTimeout(tick')
    expect(source).toContain('window.clearTimeout(timer)')
    // The time is real text in a <time>, named for screen readers.
    expect(source).toContain('<time class="clock__time"')
    expect(source).toContain(':aria-label="label"')
    // No part of the résumé depends on it, and it draws nothing with WebGL.
    expect(source).not.toMatch(/three|<canvas|requestAnimationFrame/)
  })

  it('derives the places from the experience entries and links them to their roles', () => {
    const places = readSource('composables/usePlaces.ts')
    const hero = readSource('components/sections/HeroSection.vue')
    const entry = readSource('components/sections/ExperienceEntry.vue')
    const timeline = readSource('components/experience/CareerTimeline.vue')

    expect(places).toContain('cvData.value?.experience')
    expect(hero).toContain('usePlaces()')
    expect(hero).toContain(':href="`#${place.anchor}`"')
    expect(entry).toContain(':id="anchor"')
    // The timeline is a list of real links to the same anchors.
    expect(timeline).toMatch(/<ol[\s\S]*?<a[\s\S]*?:href="`#\$\{segment\.anchor\}`"/)
  })

  it('renders skills as plain text on the server; choosing a role or product only lights them up', () => {
    const source = readSource('components/sections/SkillsSection.vue')

    // Every skill of every group is in the list, whatever is chosen.
    expect(source).toContain('v-for="skill in group.skills"')
    expect(source).not.toMatch(/v-if="[^"]*(filter|matches)[^"]*"|v-show|\.slice\(|\.filter\(\(skill/)
    // The choices are real buttons that say which one is on, and the count is announced.
    expect(source).toMatch(/<button class="sk-filter__btn" type="button" :aria-pressed="filter === stack\.href"/)
    expect(source).toContain('aria-live="polite"')
    // Core strengths are marked in text too, not by colour alone.
    expect(source).toContain('<span v-if="skill.highlight" class="sr-only">')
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

  it('keeps education, the certification and languages together in one section', () => {
    const source = readSource('components/sections/CredentialsSection.vue')

    expect(source).toContain('id="education"')
    expect(source).toContain('cvData.value?.education')
    expect(source).toContain('cvData.value?.certifications')
    expect(source).toContain('cvData.value?.languages')
  })

  it('serves its own fonts and links the machine-readable résumé files', () => {
    const app = readSource('app.vue')
    const stylesheets = readdirSync(resolve(process.cwd(), 'assets/css')).filter((name) => name.endsWith('.css'))

    expect(app).not.toMatch(/fonts\.googleapis|fonts\.gstatic/)
    expect(stylesheets.length).toBeGreaterThan(0)
    for (const name of stylesheets) {
      expect(readSource(`assets/css/${name}`), name).not.toMatch(/https?:\/\//)
    }
    expect(app).toContain("href: '/llms-full.txt'")
    expect(app).toContain("href: '/resume.json'")
    expect(readSource('nginx.conf')).not.toMatch(/fonts\.googleapis|fonts\.gstatic/)
  })

  it('ships each web font with its licence, and names no font that is not in the repository', () => {
    const fonts = readdirSync(resolve(process.cwd(), 'assets/fonts'))
    const css = readSource('assets/css/main.css')
    const used = [...css.matchAll(/url\("\.\.\/fonts\/([^"]+)"\)/g)].map((match) => match[1])

    expect(used.length).toBeGreaterThan(0)
    for (const file of used) expect(fonts, file).toContain(file)
    for (const licence of ['OFL-Inter.txt', 'OFL-Open-Runde.txt', 'OFL-M-PLUS-Rounded-1c.txt', 'OFL-Rubik.txt']) {
      expect(fonts, licence).toContain(licence)
    }
    // Every font file in the folder is one a stylesheet or the PDF script uses.
    const pdf = readSource('scripts/generate-resume.mjs')
    for (const file of fonts.filter((name) => name.endsWith('.woff2'))) {
      expect(css.includes(file) || pdf.includes(file), file).toBe(true)
    }
  })

  it('keeps the navigation theme toggle and language switch wired, on every screen size', () => {
    const source = readSource('components/layout/AppBar.vue')

    expect(source).toContain('toggleTheme')
    expect(source).toContain('setActiveLanguage')
    expect(source).toContain('lang-menu')
    // One bar serves phones too: nothing in it is rendered for wide screens only.
    expect(source).not.toMatch(/v-if="[^"]*(isDesktop|isMobile|width)[^"]*"/)
    // The theme button is named, and its name says what it will do.
    expect(source).toContain(':aria-label="themeLabel"')
    const tabs = readSource('components/layout/TabBar.vue')
    expect(tabs).toMatch(/<nav[\s\S]*?:href="`#\$\{/)
  })
})
