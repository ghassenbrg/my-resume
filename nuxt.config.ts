import { readdirSync } from 'node:fs'
import { resolve } from 'node:path'

const publicDir = resolve(process.cwd(), 'public')
const cvDataLanguages = readdirSync(publicDir)
  .map((fileName) => fileName.match(/^cv-data-([a-z0-9-]+)\.json$/i)?.[1]?.toLowerCase() ?? null)
  .filter((language): language is string => Boolean(language))
  // English first, then the order the language switch shows; any other file follows alphabetically.
  .sort((left, right) => {
    const order = ['en', 'fr', 'jp', 'ar']
    const rank = (code: string) => (order.includes(code) ? order.indexOf(code) : order.length)

    return rank(left) - rank(right) || left.localeCompare(right)
  })

export default defineNuxtConfig({
  ssr: true,
  compatibilityDate: '2024-04-03',
  app: {
    head: {
      script: [
        {
          // Umami analytics. Declared here rather than in app.vue so the tag is
          // baked into every generated page (index.html, the 200.html SPA
          // fallback and 404.html), ahead of the Nuxt entry module. Both are
          // deferred, so window.umami exists before the app hydrates and early
          // events (e.g. language_auto_resolved) are not dropped.
          // data-domains keeps local/dev/preview traffic out of the stats.
          key: 'umami-analytics',
          src: 'https://umami.ghassen.io/analytics.js',
          defer: true,
          'data-website-id': '50b3cd1c-0757-4aac-bc88-ccbf97d38a19',
          'data-domains': 'ghassen.io,www.ghassen.io',
          'data-auto-track': 'true',
        },
      ],
    },
  },
  // main.css is the design system; each bento-* file holds one area of the page.
  css: [
    '~/assets/css/main.css',
    '~/assets/css/motion-core.css',
    '~/assets/css/bento-hero.css',
    '~/assets/css/bento-experience.css',
    '~/assets/css/bento-work.css',
    '~/assets/css/bento-skills.css',
    // Motion: one file per area, after the layout it moves.
    '~/assets/css/motion-hero.css',
    '~/assets/css/motion-work.css',
    '~/assets/css/motion-flow.css',
  ],
  typescript: {
    strict: true,
  },
  nitro: {
    compressPublicAssets: true,
    prerender: {
      routes: ['/', ...cvDataLanguages.filter((code) => code !== 'en').map((code) => `/${code === 'jp' ? 'ja' : code}`)],
      failOnError: true,
    },
  },
  hooks: {
    'pages:extend'(pages) {
      // Reuse the resume page without changing the UI agent's index.vue.
      for (const code of cvDataLanguages.filter((language) => language !== 'en')) {
        pages.push({
          name: `resume-${code}`,
          path: `/${code === 'jp' ? 'ja' : code}`,
          file: resolve(process.cwd(), 'pages/index.vue'),
          // As on "/": a language change keeps the reader's place (see pages/index.vue).
          meta: { scrollToTop: false },
        })
      }
    },
  },
  runtimeConfig: {
    public: {
      cvDataLanguages,
    },
  },
})
