import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { validateCvData } from '~/composables/useCvData'
import type { CVConfig, CVData } from '~/types/cv'
import { displayUrl, selectExperience, selectPdfContent } from '~/scripts/resume-content.mjs'
import { isoPeriod, renderJsonResume, renderMachineFiles } from '~/scripts/machine-files.mjs'

const LANGUAGES = ['en', 'fr', 'jp', 'ar'] as const
const load = (lang: string) =>
  JSON.parse(readFileSync(resolve(process.cwd(), `public/cv-data-${lang}.json`), 'utf8')) as CVData
const datasets = Object.fromEntries(LANGUAGES.map((lang) => [lang, load(lang)])) as Record<string, CVData>

/* Language-independent facts that every translation must keep identical. */
const factsOf = (data: CVData) => ({
  experience: data.experience.map((entry) => ({
    company: entry.company,
    position: entry.position,
    roles: entry.roles,
    startDate: entry.startDate,
    endDate: entry.endDate,
    achievements: entry.achievements.length,
    technologies: entry.technologies,
    // Company project titles are localized descriptions, not product identifiers.
    projects: entry.projects?.map((project) => [project.kind, project.company, project.period, project.outcomes.length, project.technologies]),
    pdf: entry.pdf,
  })),
  projects: data.projects.map((project) => [project.title, project.period, project.link, project.repo, project.featured, project.outcomes.length, project.technologies, project.pdf]),
  // Screenshots, icons and extra links are shared files and addresses; only their text is translated.
  media: data.projects.map((project) => ({
    slug: project.slug,
    icon: project.icon,
    accent: project.accent,
    images: project.images?.map((image) => [image.src, image.frame, image.width, image.height]),
    extraLinks: project.extraLinks?.map((link) => link.url),
    hasPlatforms: Boolean(project.platforms),
  })),
  focus: data.about.focus?.map((item) => item.keywords),
  skills: Object.values(data.skills).map((items) => items.map((skill) => [skill.icon, Boolean(skill.highlight)])),
  education: data.education.length,
  certifications: data.certifications.map((cert) => [cert.name, cert.link]),
  languages: data.languages.map((language) => [language.code, language.percentage]),
})

describe('published resume content', () => {
  it.each(LANGUAGES)('%s data passes validation, including PDF selections and role dates', (lang) => {
    expect(validateCvData(datasets[lang])).toEqual([])
  })

  it('keeps the same facts, dates, links and PDF selections in every language', () => {
    for (const lang of ['fr', 'jp', 'ar']) {
      expect(factsOf(datasets[lang]), lang).toEqual(factsOf(datasets.en))
    }
  })

  it('keeps official employment titles untranslated and separate from the functional headline', () => {
    for (const lang of LANGUAGES) {
      const data = datasets[lang]
      expect(data.hero.title).toBe('Application Engineer')
      expect(data.hero.headline).toBeTruthy()
      expect(data.experience.map((entry) => entry.position)).toEqual([
        'Application Engineer', 'Software Engineer', 'Java Full-Stack Engineer', 'Analyst Developer',
      ])
    }
  })

  it('shows each VERMEG title with its own contiguous date range inside the tenure', () => {
    const vermeg = datasets.en.experience.find((entry) => entry.company.startsWith('VERMEG'))!
    expect(vermeg.roles).toEqual([
      { position: 'Analyst Developer', startDate: '2023-01-01', endDate: '2024-08-31' },
      { position: 'Software Developer', startDate: '2019-10-01', endDate: '2022-12-31' },
    ])
    expect(vermeg.roles!.at(-1)!.startDate).toBe(vermeg.startDate)
    expect(vermeg.roles![0].endDate).toBe(vermeg.endDate)
  })

  it('contains no unexplained percentage claims, JLPT claim or excluded project', () => {
    for (const lang of LANGUAGES) {
      const { languages: _languages, ...prose } = datasets[lang]
      const text = JSON.stringify(prose)
      expect(text, lang).not.toMatch(/\d\s?%/)
      expect(text, lang).not.toMatch(/JLPT|N[1-5]\b/)
      expect(text, lang).not.toContain('TermLoom')
    }
  })

  it('keeps Rakuten work and summaries free of deployment versions and internal implementation details', () => {
    for (const lang of LANGUAGES) {
      const data = datasets[lang]
      const rakuten = data.experience[0]
      expect(rakuten.company).toBe('Rakuten')
      expect(JSON.stringify(rakuten), lang).not.toMatch(/agent|エージェント|وكيل|وكلاء|\bEngine\b/i)
      const publicWork = JSON.stringify({ meta: data.meta, hero: data.hero, about: data.about, rakuten })
      expect(publicWork, lang).not.toMatch(/JDK\s*\d+|Helidon\s*\d+(?:\.\d+)*|\be-Navi\b|Technology Incubation|\bJSF\b|Filestore|Artifact Registry|CDI|Confluent|LLM/i)
      expect(JSON.stringify(data.projects), lang).not.toMatch(/\b(?:Java|JDK|Helidon)\s+\d+(?:\.\d+)*/i)
    }
  })

  it('reports invalid PDF selections and role dates', () => {
    const data = structuredClone(datasets.en)
    data.experience[0].pdf = { achievements: [0, 0, 99] }
    data.experience[3].roles = [{ position: 'Analyst Developer', startDate: '2023-02-30' }]
    data.projects[0].pdf = { outcomes: [] }

    expect(validateCvData(data)).toEqual(expect.arrayContaining([
      { path: 'experience.0.pdf.achievements', message: 'Expected distinct indexes of existing entries.' },
      { path: 'experience.3.roles.0.startDate', message: 'Expected an ISO date in YYYY-MM-DD format.' },
      { path: 'projects.0.pdf.outcomes', message: 'Expected distinct indexes of existing entries.' },
    ]))
  })
})

describe('PDF evidence selection', () => {
  it('prints the selected bullets in the selected order, not the first entries', () => {
    const entry = {
      ...datasets.en.experience[3],
      pdf: { achievements: [3, 0], projects: [{ index: 1, outcomes: [1] }] },
    }
    const selected = selectExperience(entry)

    expect(selected.achievements).toEqual([entry.achievements[3], entry.achievements[0]])
    expect(selected.projects).toEqual([{ title: 'Insurance Product Configuration', period: '2022 – 2023', outcomes: [entry.projects![1].outcomes[1]] }])
    expect(selected.otherProjects.map((project) => project.title)).not.toContain('Insurance Product Configuration')
    expect(selected.roles.map((role) => role.position)).toEqual(['Analyst Developer', 'Software Developer'])
  })

  it('keeps public performance, observability, security and delivery evidence in the English PDF', () => {
    const content = selectPdfContent(datasets.en)
    const text = JSON.stringify(content)

    for (const evidence of ['k6', 'JMeter', 'Cloud Logging', 'Keycloak', 'rollback', 'JProfiler', 'Camunda', 'session management', 'Automated local builds and deployments', 'fallback plans', '@slide-agent/core', 'MCP server', 'Kubernetes deployment and rollback', 'App Store', 'SQLite', 'Translator API', 'rule engine']) {
      expect(text, evidence).toContain(evidence)
    }
    expect(content.featuredProjects.map((project) => project.title)).toEqual(['Pockito', 'Slide Agent', 'Playtime', 'Sidefolk', 'SubMate', 'Downshelf'])
    expect(content.featuredProjects.every((project) => project.period)).toBe(true)
    expect(content.otherProjects.map((project) => project.title)).toEqual(['Orbit Ways', 'Traffic Forward'])
  })

  it('prints link destinations rather than generic labels', () => {
    expect(displayUrl('https://www.linkedin.com/in/ghassenbrg')).toBe('linkedin.com/in/ghassenbrg')
    expect(displayUrl('https://github.com/ghassenbrg/SubMate')).toBe('github.com/ghassenbrg/SubMate')
  })

  it('no longer truncates evidence by array position in the exporter', () => {
    const source = readFileSync(resolve(process.cwd(), 'scripts/generate-resume.mjs'), 'utf8')
    expect(source).not.toMatch(/\.slice\(0,\s*[23]\)/)
    expect(source).toContain('selectPdfContent')
  })

  it('keeps the exporter parser-safe: one column, embedded fonts, two pages', () => {
    const source = readFileSync(resolve(process.cwd(), 'scripts/generate-resume.mjs'), 'utf8')
    expect(source).toContain('const MAX_PAGES = 2')
    expect(source).toContain('tagged: true')
    // A Type 3 font has no dependable text layer; the run must fail on one.
    expect(source).toMatch(/Type3/)
    // The CV stylesheet only; the share image further down is a picture, not a document.
    const cvStyles = source.slice(source.indexOf('const styles = `'), source.indexOf('const render ='))
    expect(cvStyles.length).toBeGreaterThan(500)
    // Positioned boxes are painted last, so their text lands at the end of the PDF's
    // drawing order, which some extractors read: decoration is backgrounds only.
    expect(cvStyles).not.toMatch(/column-count|display:\s*(grid|flex)|float:|position:\s*(absolute|relative|fixed|sticky)/)
    expect(source).not.toMatch(/<table|https?:\/\/fonts\./)
  })
})

describe('initial HTML exposure', () => {
  it('renders every achievement and company project in the markup, with nothing behind a toggle', () => {
    const source = readFileSync(resolve(process.cwd(), 'components/sections/ExperienceEntry.vue'), 'utf8')
    expect(source).toContain('v-for="achievement in exp.achievements"')
    expect(source).toContain('v-for="outcome in project.outcomes"')
    expect(source).not.toMatch(/<details|v-show|@click|(achievements|outcomes)\.slice/)
  })

  it('renders every outcome of every personal project in the markup', () => {
    const card = readFileSync(resolve(process.cwd(), 'components/work/ProductTile.vue'), 'utf8')
    const section = readFileSync(resolve(process.cwd(), 'components/sections/ProjectsSection.vue'), 'utf8')
    expect(card).toContain('v-for="outcome in project.outcomes"')
    expect(section).toMatch(/v-for="outcome in project\.outcomes"|<ProductTile/)
    expect(card).not.toMatch(/<details|outcomes\.slice/)
    // No tag is chosen at run time either, and the section hides no outcome of its own.
    expect(card).not.toMatch(/<component|v-show/)
    expect(section).not.toMatch(/<details|<component|v-show|outcomes\.slice/)
  })
})

describe('machine-readable résumé files', () => {
  const config = JSON.parse(readFileSync(resolve(process.cwd(), 'public/cv-config.json'), 'utf8')) as CVConfig
  const rendered = renderMachineFiles(datasets.en, config)
  const published = (name: string) => readFileSync(resolve(process.cwd(), `public/${name}`), 'utf8')

  it.each(['llms.txt', 'llms-full.txt', 'resume.json'] as const)('%s is in sync with the résumé data (npm run resume:data)', (name) => {
    expect(published(name)).toBe(rendered[name])
  })

  it('states every employer, title, product and skill of the web résumé in plain text', () => {
    const text = rendered['llms-full.txt']
    for (const entry of datasets.en.experience) {
      expect(text).toContain(`### ${entry.position}, ${entry.company}`)
      for (const achievement of entry.achievements) expect(text).toContain(achievement)
    }
    for (const project of datasets.en.projects) {
      expect(text).toContain(`### ${project.title}`)
      for (const outcome of project.outcomes) expect(text).toContain(outcome)
    }
    for (const skill of Object.values(datasets.en.skills).flat()) expect(text).toContain(skill.name)
    expect(text).toContain('Dates: Dec 2025 – Present')
  })

  it('follows the JSON Resume shape with ISO dates', () => {
    const resume = renderJsonResume(datasets.en, config) as {
      basics: { name: string; email: string; profiles: unknown[] }
      work: { name: string; position: string; startDate: string; endDate?: string; highlights: string[] }[]
      education: { startDate: string; endDate: string }[]
      certificates: { date: string }[]
      projects: { name: string }[]
    }

    expect(resume.basics.name).toBe(datasets.en.hero.name)
    expect(resume.basics.profiles).toHaveLength(2)
    // One entry per title held: the VERMEG promotion gives two entries for one employer.
    expect(resume.work.map((entry) => entry.name)).toEqual(
      datasets.en.experience.flatMap((entry) => (entry.roles?.length ? entry.roles : [entry]).map(() => entry.company)),
    )
    expect(resume.work.slice(-2).map((entry) => [entry.position, entry.startDate, entry.endDate])).toEqual([
      ['Analyst Developer', '2023-01', '2024-08'],
      ['Software Developer', '2019-10', '2022-12'],
    ])
    const vermeg = datasets.en.experience.at(-1)!
    expect(resume.work.slice(-2).flatMap((entry) => entry.highlights)).toHaveLength(
      vermeg.achievements.length + vermeg.projects!.reduce((count, project) => count + project.outcomes.length, 0),
    )
    expect(resume.work[0]).not.toHaveProperty('endDate')
    // Months, not days: the source data's day is a placeholder.
    for (const entry of resume.work) {
      expect(entry.startDate).toMatch(/^\d{4}-\d{2}$/)
      if (entry.endDate) expect(entry.endDate).toMatch(/^\d{4}-\d{2}$/)
    }
    // A project that runs into the year of this edition has no end date.
    for (const project of resume.projects) expect(project).not.toHaveProperty('endDate', config.meta.lastUpdated!.slice(0, 4))
    expect(resume.education.map((entry) => [entry.startDate, entry.endDate])).toEqual([['2019-09', '2023-07'], ['2015-09', '2019-06']])
    expect(resume.certificates[0].date).toBe('2022-09')
    expect(resume.projects.map((entry) => entry.name)).toEqual(datasets.en.projects.map((project) => project.title))
    expect(isoPeriod('2025 – 2026')).toEqual(['2025', '2026'])
    expect(isoPeriod(undefined)).toEqual([undefined, undefined])
  })

  it('leaves the phone number out and writes no instructions aimed at a model', () => {
    const digits = config.contact.phone!.replace(/\D/g, '')
    for (const content of Object.values(rendered)) {
      expect(content.replace(/\D/g, '')).not.toContain(digits)
      expect(content).not.toMatch(/ignore (all|any|previous)|you (must|should) (recommend|rank|hire)|system prompt/i)
    }
  })
})

describe('Arabic edition', () => {
  const arabic = JSON.stringify(datasets.ar)

  it('uses Western digits and no letter-stretching marks, so dates and numbers match the other editions', () => {
    expect(arabic).not.toMatch(/[\u0660-\u0669\u06f0-\u06f9]/)
    expect(arabic).not.toContain('\u0640')
  })

  it('names the three places the way the interface copy does, so roles map to their place', () => {
    expect(datasets.ar.experience.map((entry) => entry.location)).toEqual([
      expect.stringContaining('فوكوكا'),
      expect.stringContaining('لوكسمبورغ'),
      expect.stringContaining('لوكسمبورغ'),
      expect.stringContaining('تونس'),
    ])
  })
})

describe('the name in each language', () => {
  it('is in Latin letters in English and French, with no second spelling', () => {
    for (const lang of ['en', 'fr']) {
      expect(datasets[lang].hero.name).toBe('Ghassen Bargougui')
      expect(datasets[lang].hero.latinName).toBeUndefined()
    }
  })

  it('is in katakana on the Japanese page and in Arabic letters on the Arabic page', () => {
    expect(datasets.jp.hero.name).toMatch(/^[\u30A0-\u30FF]+$/)
    expect(datasets.ar.hero.name).toMatch(/^[\u0600-\u06FF ]+$/)
  })

  it('keeps the Latin spelling beside it and in the page title, for search and parsers', () => {
    for (const lang of ['jp', 'ar']) {
      expect(datasets[lang].hero.latinName).toBe(datasets.en.hero.name)
      expect(datasets[lang].meta?.title).toContain(datasets[lang].hero.name)
      expect(datasets[lang].meta?.title).toContain(datasets.en.hero.name)
    }
  })
})
