<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

<script setup lang="ts">
import interUrl from '~/assets/fonts/inter-latin-trim-normal.woff2?url'
import mplusUrl from '~/assets/fonts/mplus-rounded-1c-ja-bold.woff2?url'
import rundeBoldUrl from '~/assets/fonts/open-runde-latin-bold.woff2?url'
import rundeSemiboldUrl from '~/assets/fonts/open-runde-latin-semibold.woff2?url'
import rubikUrl from '~/assets/fonts/rubik-arabic-bold.woff2?url'
import { languageDirection, languagePath, languageTag } from '~/data/resume-ui'
const { cvData, cvConfig, activeLanguage, availableLanguages, loadCvData, refreshMountedCvData } = useCvData()
const route = useRoute()
if (!route.matched.length) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found' })
}

// Await the data before Nuxt renders the layout and page. On the client these
// useState refs arrive in the payload, so hydration reuses the same content.
await loadCvData()
onNuxtReady(() => { void refreshMountedCvData() })
watch(() => route.path, () => {
  if (!route.matched.length) {
    showError({ statusCode: 404, statusMessage: 'Page not found' })
    return
  }
  void loadCvData({ language: route.path === '/' ? 'en' : route.path.replace(/^\/+|\/+$/g, '') })
    .catch(() => showError({ statusCode: 404, statusMessage: 'Resume translation not found' }))
})

const seoTitle = computed(() =>
  cvData.value?.meta?.title
    ?? (cvData.value ? `${cvData.value.hero.name} — ${cvData.value.hero.title}` : 'Ghassen Bargougui — Application Engineer'),
)
const seoDescription = computed(() =>
  cvData.value?.meta?.description ?? cvData.value?.about.paragraphs[0] ?? 'Application Engineer portfolio and resume.',
)

// Document language for SEO / accessibility (jp dataset maps to the ja tag).
const htmlLang = computed(() => languageTag(activeLanguage.value))
// Tag → path of every published language, for the script below: {"en":"/","fr":"/fr",…}.
const languageInitScript = computed(() => {
  const paths = Object.fromEntries(availableLanguages.value.map(({ code }) => [languageTag(code), languagePath(code)]))
  return `(function(){try{if(location.pathname!=='/')return;var P=${JSON.stringify(paths)};`
    + "try{if(document.referrer&&new URL(document.referrer).origin===location.origin)return;}catch(e){}"
    + "var pick=function(v){var b=String(v||'').toLowerCase().split(/[-_]/)[0];if(b==='jp')b='ja';return Object.prototype.hasOwnProperty.call(P,b)?b:null;};"
    + "var t=null;try{t=pick(localStorage.getItem('cv-lang'));}catch(e){}"
    + "if(!t){var L=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language];for(var i=0;i<L.length&&!t;i++){t=pick(L[i]);}}"
    + "if(t&&P[t]!=='/'){var d=document.documentElement;d.style.visibility='hidden';setTimeout(function(){d.style.visibility='';},3000);location.replace(P[t]+location.search+location.hash);}"
    + "}catch(e){}})();"
})
// Arabic is laid out right to left; the stylesheet uses start/end, so it mirrors from this.
const htmlDir = computed(() => languageDirection(activeLanguage.value))

// Site metadata lives in the shared cv-config.json (with SSR-safe fallbacks).
const siteUrl = computed(() => {
  try {
    const url = new URL(cvConfig.value?.meta.siteUrl || 'https://ghassen.io')
    return /^https?:$/.test(url.protocol) ? url.origin : 'https://ghassen.io'
  } catch {
    return 'https://ghassen.io'
  }
})
const canonicalUrl = computed(() => new URL(languagePath(activeLanguage.value), siteUrl.value).href)
const ogImage = computed(() => {
  try {
    return new URL(cvConfig.value?.meta.ogImage || '/og-image.png', siteUrl.value).href
  } catch {
    return new URL('/og-image.png', siteUrl.value).href
  }
})

// ProfilePage + Person markup restates only facts visible on the page: the
// official title, current employer, location, languages, education,
// certification, the same verified profile links, and the personal products
// with their public links. No ratings, awards or inferred seniority.
const structuredData = computed(() => {
  const data = cvData.value
  if (!data) return null
  const absolute = (path: string) => new URL(path, siteUrl.value).href
  const personId = `${siteUrl.value}/#person`
  const current = data.experience.find((entry) => !entry.endDate)
  const sameAs = [cvConfig.value?.social.linkedin, cvConfig.value?.social.github].filter(Boolean)
  const knowsAbout = Object.values(data.skills).flat().filter((skill) => skill.highlight).map((skill) => skill.name)
  const lastUpdated = cvConfig.value?.meta.lastUpdated
  const products = data.projects
    .filter((project) => project.featured)
    .map((project) => ({
      '@type': 'SoftwareApplication',
      name: project.title,
      description: project.summary,
      ...(project.platforms ? { operatingSystem: project.platforms } : {}),
      ...(project.link || project.repo ? { url: project.link ?? project.repo } : {}),
      ...(project.link && project.repo ? { sameAs: [project.repo] } : {}),
      ...(project.images?.[0] ? { image: absolute(project.images[0].src) } : {}),
      author: { '@id': personId },
    }))
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfilePage',
        '@id': `${canonicalUrl.value}#profile`,
        url: canonicalUrl.value,
        name: seoTitle.value,
        description: seoDescription.value,
        inLanguage: htmlLang.value,
        ...(lastUpdated ? { dateModified: lastUpdated } : {}),
        mainEntity: { '@id': personId },
      },
      {
        '@type': 'Person',
        '@id': personId,
        name: data.hero.latinName ?? data.hero.name,
        ...(data.hero.latinName ? { alternateName: data.hero.name } : {}),
        url: `${siteUrl.value}/`,
        jobTitle: data.hero.title,
        description: data.hero.tagline,
        address: { '@type': 'PostalAddress', addressLocality: data.hero.location },
        ...(current ? { worksFor: { '@type': 'Organization', name: current.company } } : {}),
        ...(sameAs.length ? { sameAs } : {}),
        ...(knowsAbout.length ? { knowsAbout } : {}),
        knowsLanguage: data.languages.map((entry) => entry.language),
        alumniOf: data.education.map((entry) => ({ '@type': 'EducationalOrganization', name: entry.institution })),
        hasCredential: data.certifications.map((cert) => ({
          '@type': 'EducationalOccupationalCredential',
          name: cert.name,
          recognizedBy: { '@type': 'Organization', name: cert.issuer },
        })),
      },
      ...products,
    ],
  }
})

useSeoMeta({
  title: () => seoTitle.value,
  description: () => seoDescription.value,
  ogTitle: () => seoTitle.value,
  ogDescription: () => seoDescription.value,
  ogType: 'website',
  ogLocale: () => ({ en: 'en_US', fr: 'fr_FR', jp: 'ja_JP', ar: 'ar_AR' })[activeLanguage.value] ?? htmlLang.value,
  ogImage: () => ogImage.value,
  ogUrl: () => canonicalUrl.value,
  twitterCard: 'summary_large_image',
  twitterTitle: () => seoTitle.value,
  twitterDescription: () => seoDescription.value,
  twitterImage: () => ogImage.value,
})

const { theme } = useTheme()

// The faces the first screen is set in are fetched with the page, so the name
// is drawn in its real letters from the first paint.
const fontPreloads = computed(() => {
  const display = activeLanguage.value === 'jp' ? [mplusUrl] : activeLanguage.value === 'ar' ? [rubikUrl] : [rundeSemiboldUrl]
  // In the browser an imported asset is a full address and on the server a
  // path: written as a path in both, the tag in the page is recognised and
  // kept, and each file is fetched once.
  return [interUrl, rundeBoldUrl, ...display].map((href: string) => ({
    rel: 'preload',
    as: 'font',
    type: 'font/woff2',
    href: href.replace(/^https?:\/\/[^/]+/, ''),
    crossorigin: 'anonymous' as const,
  }))
})

useHead(() => ({
  htmlAttrs: {
    lang: htmlLang.value,
    dir: htmlDir.value,
  },
  // Colours the browser's own bars to match the page.
  meta: [{ name: 'theme-color', content: theme.value === 'dark' ? '#0c0b15' : '#eeeef3' }],
  link: [
    ...fontPreloads.value,
    { rel: 'canonical', href: canonicalUrl.value },
    ...availableLanguages.value.map(({ code }) => ({
      rel: 'alternate',
      hreflang: languageTag(code),
      href: new URL(languagePath(code), siteUrl.value).href,
    })),
    { rel: 'alternate', hreflang: 'x-default', href: `${siteUrl.value}/` },
    { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
    { rel: 'shortcut icon', type: 'image/svg+xml', href: '/favicon.svg' },
    // The same résumé as plain text and as JSON Resume, for assistants and parsers.
    { rel: 'alternate', type: 'text/plain', title: 'Résumé (plain text)', href: '/llms-full.txt' },
    { rel: 'alternate', type: 'application/json', title: 'Résumé (JSON Resume)', href: '/resume.json' },
  ],
  script: [
    ...(structuredData.value
      ? [{
          key: 'profile-jsonld',
          type: 'application/ld+json',
          // Escape "<" so resume text can never close the script element.
          innerHTML: JSON.stringify(structuredData.value).replace(/</g, '\\u003c'),
        }]
      : []),
    {
      // A visit to "/" opens in the visitor's language: the one they picked
      // here before, else the first of their browser's languages that has a
      // page. Runs before anything is drawn, only on "/", and not when the
      // visitor arrives from another page of this site (they chose "/" there).
      key: 'language-init',
      innerHTML: languageInitScript.value,
      tagPosition: 'head',
    },
    {
      // Apply the saved theme before paint to avoid a flash of the wrong theme.
      key: 'theme-init',
      innerHTML:
        "(function(){var t=null;try{t=localStorage.getItem('cv-theme');}catch(e){}if(t!=='light'&&t!=='dark'){t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':null;}if(t){document.documentElement.setAttribute('data-theme',t);}})();",
      tagPosition: 'head',
    },
  ],
  // Resume copy must remain visible when scripts are disabled (the normal
  // reveal animation uses JavaScript to add its visible class).
  noscript: [{ innerHTML: '<style>.reveal{opacity:1!important;transform:none!important}</style>' }],
}))
</script>
