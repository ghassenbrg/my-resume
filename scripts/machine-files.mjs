// Text and JSON forms of the résumé for assistants, crawlers and résumé
// parsers. Pure functions over the English cv-data and the shared config, so
// the committed files can be checked against their source in a unit test.
//
// - llms.txt       index in the llmstxt.org layout: who this is and where to read more
// - llms-full.txt  the whole résumé as Markdown, in reading order
// - resume.json    the same facts in the JSON Resume schema (jsonresume.org)
//
// Everything here restates what the website shows. The phone number is left
// out on purpose: it is printed on the PDF only.

const MONTHS = { jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06', jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12' }
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "2025-12-01" -> "Dec 2025". */
export const monthYear = (iso) => `${MONTH_NAMES[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`
const dateRange = (start, end) => `${monthYear(start)} – ${end ? monthYear(end) : 'Present'}`

/** "Sep 2019" -> "2019-09", "2026" -> "2026"; anything else -> undefined. */
export const isoMonth = (text = '') => {
  const named = text.trim().match(/^([A-Za-z]{3})[a-z]*\.?\s+(\d{4})$/)
  if (named && MONTHS[named[1].toLowerCase()]) return `${named[2]}-${MONTHS[named[1].toLowerCase()]}`
  return /^\d{4}$/.test(text.trim()) ? text.trim() : undefined
}
/** "Sep 2019 – Jul 2023" -> ["2019-09", "2023-07"]; "2026" -> ["2026", "2026"]. */
export const isoPeriod = (period = '') => {
  const [start, end = start] = period.split(/\s[–-]\s/)
  return [isoMonth(start), isoMonth(end)]
}

const siteOf = (config) => config.meta.siteUrl.replace(/\/$/, '')
const projectLinks = (project) => [
  ...(project.link ? [{ label: project.linkLabel ?? 'Link', url: project.link }] : []),
  ...(project.repo ? [{ label: 'Source code', url: project.repo }] : []),
  ...(project.extraLinks ?? []),
]
const featured = (data) => data.projects.filter((project) => project.featured)
const others = (data) => data.projects.filter((project) => !project.featured)
const pdfUrl = (config, code) => `${siteOf(config)}${config.cvLinks?.[code] ?? config.cvLink}`

export const renderLlmsTxt = (data, config) => {
  const site = siteOf(config)
  const current = data.experience.find((entry) => !entry.endDate)
  return `# ${data.hero.name}

> ${data.meta.description}

This is the personal résumé site of ${data.hero.name}, ${data.hero.title}${current ? ` at ${current.company}` : ''}, based in ${data.hero.location}. The pages below hold the same content in different forms. For questions about experience, skills or projects, read the full plain-text résumé first.

## Résumé

- [Full résumé as plain text](${site}/llms-full.txt): every section in Markdown, in reading order
- [Résumé as JSON](${site}/resume.json): the same facts in the JSON Resume schema
- [Résumé as PDF, English](${pdfUrl(config, 'en')}): two pages, selectable text
- [Web résumé, English](${site}/): with screenshots of the personal projects
- [Web résumé, French](${site}/fr)
- [Web résumé, Japanese](${site}/ja)
- [Web résumé, Arabic](${site}/ar)

## Personal projects

${featured(data).map((project) => `- [${project.title}](${project.link ?? project.repo}): ${project.summary}`).join('\n')}

## Contact

- [Email](mailto:${config.contact.email})
- [LinkedIn](${config.social.linkedin})
- [GitHub](${config.social.github})

## Optional

- [Résumé as PDF, French](${pdfUrl(config, 'fr')})
- [Résumé as PDF, Japanese](${pdfUrl(config, 'jp')})
- [Résumé as PDF, Arabic](${pdfUrl(config, 'ar')})
`
}

export const renderLlmsFullTxt = (data, config) => {
  const site = siteOf(config)
  const lines = []
  const push = (...items) => lines.push(...items)
  const list = (items) => items.map((item) => `- ${item}`)

  push(`# ${data.hero.name}`, '', `**${data.hero.title}** | ${data.hero.headline}`, '', `> ${data.hero.tagline}`, '')
  push(
    ...list([
      `Location: ${data.hero.location}`,
      `Email: ${config.contact.email}`,
      `Website: ${site}/`,
      `LinkedIn: ${config.social.linkedin}`,
      `GitHub: ${config.social.github}`,
      `Résumé (PDF): ${pdfUrl(config, 'en')}`,
      `Also in French (${site}/fr), Japanese (${site}/ja) and Arabic (${site}/ar)`,
      ...(config.meta.lastUpdated ? [`Last updated: ${config.meta.lastUpdated}`] : []),
    ]),
    '',
  )

  push('## Profile', '', ...data.about.paragraphs.flatMap((paragraph) => [paragraph, '']))

  if (data.about.focus?.length) {
    push('## Areas of work', '')
    push(...list(data.about.focus.map((item) => `**${item.title}:** ${item.text}${item.keywords?.length ? ` (${item.keywords.join(', ')})` : ''}`)), '')
  }

  push('## Skills', '')
  push(...list(Object.entries(data.skills).map(([category, items]) => `**${category}:** ${items.map(({ name }) => name).join(', ')}`)), '')
  const core = Object.values(data.skills).flat().filter((skill) => skill.highlight).map((skill) => skill.name)
  if (core.length) push(`Core strengths: ${core.join(', ')}.`, '')

  push('## Professional experience', '')
  for (const entry of data.experience) {
    push(`### ${entry.position}, ${entry.company}`, '')
    push(
      ...list([
        `Dates: ${dateRange(entry.startDate, entry.endDate)}`,
        `Location: ${entry.location}`,
        ...(entry.assignment ? [`Assignment: ${entry.assignment}`] : []),
        ...(entry.roles?.length ? [`Titles held: ${entry.roles.map((role) => `${role.position} (${dateRange(role.startDate, role.endDate)})`).join('; ')}`] : []),
      ]),
      '',
    )
    push(entry.description, '', ...list(entry.achievements), '')
    if (entry.technologies?.length) push(`Technologies: ${entry.technologies.join(', ')}`, '')
    for (const project of entry.projects ?? []) {
      push(`#### ${project.title}`, '', [project.role, project.period].filter(Boolean).join(', '), '', ...list(project.outcomes), '')
      if (project.technologies?.length) push(`Technologies: ${project.technologies.join(', ')}`, '')
    }
  }

  push('## Personal projects', '')
  for (const project of [...featured(data), ...others(data)]) {
    push(`### ${project.title}`, '')
    push(
      ...list([
        `Role: ${project.role}`,
        ...(project.period ? [`Period: ${project.period}`] : []),
        ...(project.status ? [`Status: ${project.status}`] : []),
        ...(project.platforms ? [`Platforms: ${project.platforms}`] : []),
        ...projectLinks(project).map(({ label, url }) => `${label}: ${url}`),
      ]),
      '',
    )
    push(project.summary, '', ...list(project.outcomes), '')
    if (project.technologies?.length) push(`Technologies: ${project.technologies.join(', ')}`, '')
  }

  push('## Education', '')
  push(...list(data.education.map((entry) => `**${entry.degree}**, ${entry.institution}, ${entry.location} (${entry.period})`)), '')

  push('## Certification', '')
  push(...list(data.certifications.map((cert) => `**${cert.name}**, ${cert.issuer}, ${cert.date}${cert.link ? ` (verify: ${cert.link})` : ''}`)), '')

  push('## Languages', '')
  push(...list(data.languages.map((entry) => `${entry.language}: ${entry.level}`)), '')

  return `${lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`
}

export const renderJsonResume = (data, config) => {
  const site = siteOf(config)
  const [city, country] = data.hero.location.split(',').map((part) => part.trim())
  const username = (url) => url.replace(/\/$/, '').split('/').pop()
  // Month precision: the day in the source data is a placeholder, not a fact.
  const month = (iso) => iso?.slice(0, 7)
  const updatedYear = config.meta.lastUpdated?.slice(0, 4)
  // A project whose period runs into the year of this edition is still going: no end date.
  const projectDates = (period) => {
    const [startDate, endDate] = isoPeriod(period)
    return { ...(startDate ? { startDate } : {}), ...(endDate && endDate.slice(0, 4) !== updatedYear ? { endDate } : {}) }
  }
  const projectHighlights = (projects) => projects.flatMap((project) => project.outcomes.map((outcome) => `${project.title}: ${outcome}`))
  // One entry per title held, so a promotion is not read as one title for the whole stay.
  // A dated project goes under the title held when it started; undated work stays under the latest title.
  const workEntries = (entry) => {
    const base = { name: entry.company, location: entry.location, ...(entry.assignment ? { description: entry.assignment } : {}) }
    const keywords = entry.technologies?.length ? { keywords: entry.technologies } : {}
    const projects = entry.projects ?? []
    if (!entry.roles?.length) {
      return [{
        ...base,
        position: entry.position,
        startDate: month(entry.startDate),
        ...(entry.endDate ? { endDate: month(entry.endDate) } : {}),
        summary: entry.description,
        highlights: [...entry.achievements, ...projectHighlights(projects)],
        ...keywords,
      }]
    }
    const roleOf = (project) => {
      const start = isoPeriod(project.period)[0]
      return (start && entry.roles.find((role) => start >= role.startDate.slice(0, 4) && (!role.endDate || start <= role.endDate.slice(0, 4)))) || entry.roles[0]
    }
    return entry.roles.map((role, index) => ({
      ...base,
      position: role.position,
      startDate: month(role.startDate),
      ...(role.endDate ? { endDate: month(role.endDate) } : {}),
      summary: entry.description,
      highlights: [...(index === 0 ? entry.achievements : []), ...projectHighlights(projects.filter((project) => roleOf(project) === role))],
      ...keywords,
    }))
  }

  return {
    $schema: 'https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json',
    basics: {
      name: data.hero.name,
      label: `${data.hero.title} | ${data.hero.headline}`,
      email: config.contact.email,
      url: `${site}/`,
      summary: data.about.profile ?? data.about.paragraphs[0],
      location: { city, ...(country === 'Japan' ? { countryCode: 'JP' } : {}) },
      profiles: [
        { network: 'LinkedIn', username: username(config.social.linkedin), url: config.social.linkedin },
        { network: 'GitHub', username: username(config.social.github), url: config.social.github },
      ],
    },
    work: data.experience.flatMap(workEntries),
    education: data.education.map((entry) => {
      const [startDate, endDate] = isoPeriod(entry.period)
      return { institution: entry.institution, area: entry.degree, location: entry.location, ...(startDate ? { startDate } : {}), ...(endDate ? { endDate } : {}) }
    }),
    certificates: data.certifications.map((cert) => ({
      name: cert.name,
      issuer: cert.issuer,
      ...(isoMonth(cert.date) ? { date: isoMonth(cert.date) } : {}),
      ...(cert.link ? { url: cert.link } : {}),
    })),
    skills: Object.entries(data.skills).map(([category, items]) => ({ name: category, keywords: items.map(({ name }) => name) })),
    languages: data.languages.map((entry) => ({ language: entry.language, fluency: entry.level })),
    projects: [...featured(data), ...others(data)].map((project) => {
      return {
        name: project.title,
        description: project.summary,
        highlights: project.outcomes,
        keywords: project.technologies,
        ...projectDates(project.period),
        ...(project.link ?? project.repo ? { url: project.link ?? project.repo } : {}),
        roles: [project.role],
        type: 'application',
        ...(project.status ? { status: project.status } : {}),
        ...(project.platforms ? { platforms: project.platforms } : {}),
        ...(project.repo ? { repository: project.repo } : {}),
      }
    }),
    meta: {
      canonical: `${site}/resume.json`,
      version: 'v1.0.0',
      ...(config.meta.lastUpdated ? { lastModified: `${config.meta.lastUpdated}T00:00:00Z` } : {}),
    },
  }
}

/** The three files, keyed by their path under public/. */
export const renderMachineFiles = (data, config) => ({
  'llms.txt': renderLlmsTxt(data, config),
  'llms-full.txt': renderLlmsFullTxt(data, config),
  'resume.json': `${JSON.stringify(renderJsonResume(data, config), null, 2)}\n`,
})
