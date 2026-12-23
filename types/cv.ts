export interface CVData {
  /** Localized page metadata (search/social title and description). */
  meta?: PageMeta
  hero: Hero
  about: About
  skills: Record<string, Skill[]>
  experience: Experience[]
  projects: Project[]
  education: Education[]
  certifications: Certification[]
  languages: Language[]
}

export type CVDataInput = Partial<CVData>

export interface RuntimeCVData extends Omit<CVData, 'about' | 'skills'> {
  about: About & {
    stats: CVStats
  }
  skills: Record<string, RuntimeSkill[]>
}

export interface AvailableLanguage {
  code: string
  label: string
  path: string
  isDefault: boolean
}

export type LanguageSelectionSource = 'auto' | 'fallback' | 'manual'

export interface LanguageSelectionMeta {
  code: string
  source: LanguageSelectionSource
  requestedLanguage: string | null
  fallbackReason: string | null
}

export interface PageMeta {
  title: string
  description: string
}

export interface Hero {
  /** The name as written in the page language (katakana on /ja, Arabic on /ar). */
  name: string
  /** The name in Latin letters, when `name` is in another script. Shown beside it and used for search engines and the PDF. */
  latinName?: string
  /** Official employment title; never replaced by the functional headline. */
  title: string
  /** Functional descriptor of the work, shown next to the official title. */
  headline?: string
  location: string
  tagline?: string
  phone?: string
  availabilityStatus?: string
}

/**
 * Shared, non-translatable configuration. Lives in a single `cv-config.json`
 * (mountable/overridable like the per-language `cv-data-*.json` files) so these
 * values are defined once instead of duplicated across every language file.
 */
export interface CVConfig {
  /** Drives the hero availability pill. */
  openToOpportunities: boolean
  contact: {
    email: string
    phone?: string
  }
  social: {
    github: string
    linkedin: string
  }
  /** Path/URL to the downloadable CV. */
  cvLink: string
  cvLinks?: Record<string, string>
  meta: {
    siteUrl: string
    ogImage: string
    /** ISO date of the last content update, shown in the footer and machine-readable files. */
    lastUpdated?: string
  }
  theme: {
    default: 'dark' | 'light'
  }
  display: {
    /** Show the numeric proficiency value (e.g. "85%") in the Languages section. */
    languagePercentage: boolean
  }
}

export interface AboutHighlight {
  value: string
  label: string
}

/** One area of work, with the keywords a reader (or parser) would search for. */
export interface AboutFocus {
  title: string
  text: string
  keywords: string[]
}

export interface About {
  paragraphs: string[]
  /** Short, third-person-free profile used by the downloadable CV. */
  profile?: string
  highlights?: AboutHighlight[]
  /** Areas of work shown as cards under the profile. */
  focus?: AboutFocus[]
  stats?: CVStats
}

export interface CVStats {
  yearsExperience: number
  companiesWorked: number
  certificationsCount: number
}

export interface Skill {
  name: string
  icon: string
  highlight?: boolean
  proficiency?: number
}

export interface RuntimeSkill extends Skill {
  highlight: boolean
}

/** One official title held at an employer, with its own date range. */
export interface ExperienceRole {
  position: string
  startDate: string
  endDate?: string
}

/**
 * Deliberate evidence selection for the downloadable CV: zero-based indexes
 * into the entry's own lists, printed in the order given. Kept identical
 * across languages (tests enforce this) so every PDF carries the same facts.
 */
export interface ExperiencePdfSelection {
  achievements: number[]
  /** Company projects printed with their selected outcomes. */
  projects?: { index: number; outcomes: number[] }[]
}

export interface Experience {
  company: string
  /** Localized client/assignment phrase, e.g. "Client assignment at BGL BNP Paribas". */
  assignment?: string
  /** Most recent official title at this employer. */
  position: string
  /** Official titles held at this employer, newest first, when there was more than one. */
  roles?: ExperienceRole[]
  location: string
  startDate: string
  endDate?: string
  logo?: string
  description: string
  achievements: string[]
  /** Tools named in this role's own bullets, repeated as one scannable line. */
  technologies?: string[]
  accentColor?: string
  projects?: Project[]
  pdf?: ExperiencePdfSelection
}

/**
 * `personal` = side projects / open source built on my own time;
 * `professional` = client or employer work. Entries without a kind are
 * treated as professional.
 */
export type ProjectKind = 'personal' | 'professional'

/**
 * How a screenshot is presented: inside a browser bar, a phone bezel, as an
 * app window that already has its own title bar, as a tall extension panel,
 * or as a plain image (a slide, an illustration).
 */
export type ProjectImageFrame = 'browser' | 'phone' | 'window' | 'panel' | 'plain'

export interface ProjectImage {
  /** Site-relative path under /work/. */
  src: string
  frame: ProjectImageFrame
  /** Intrinsic pixel size, so the page reserves the space before the image loads. */
  width: number
  height: number
  /** Localized description of what the screenshot shows. */
  alt: string
  /** Short localized label under the image. */
  caption?: string
}

export interface ProjectLink {
  url: string
  label: string
}

export interface Project {
  title: string
  /** Stable identifier used for anchors and image folders. */
  slug?: string
  role: string
  kind?: ProjectKind
  /** Employer/client the project was delivered for (professional projects). */
  company?: string
  /** Free-form, already-localized period label, e.g. "2023 – 2024". */
  period?: string
  /** One-line pitch shown under the title. */
  summary?: string
  /** Short status badge, e.g. "v1.0 on npm" or "Live". */
  status?: string
  link?: string
  linkLabel?: string
  /** Source repository URL. */
  repo?: string
  /** Further destinations: a store listing, a package registry. */
  extraLinks?: ProjectLink[]
  /** Where it runs, e.g. "iPhone · Web". */
  platforms?: string
  /** Square app icon, site-relative. */
  icon?: string
  /** Brand colour that tints the screenshot backdrop. */
  accent?: string
  /** Screenshots, first one is the lead image. */
  images?: ProjectImage[]
  outcomes: string[]
  technologies: string[]
  featured?: boolean
  /** Zero-based outcome indexes printed in the downloadable CV. */
  pdf?: { outcomes: number[] }
}

export interface Education {
  degree: string
  institution: string
  location: string
  period: string
}

export interface Certification {
  name: string
  issuer: string
  date: string
  link?: string
  /** A short address for the same page, printed on the PDF where the full one would not fit a line. */
  printLink?: string
  image?: string
}

export interface Language {
  language: string
  code?: string
  level: string
  percentage: number
  flag?: string
}

export interface NormalizationIssue {
  path: string
  message: string
}
