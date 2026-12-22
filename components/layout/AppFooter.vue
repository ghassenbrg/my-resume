<template>
  <footer class="footer">
    <div class="container footer__grid">
      <p>© {{ year }} {{ name }}. {{ uiCopy.footer.rights }}</p>

      <!-- Ordinary links to each translated resume, in addition to the
           switcher in the top bar: reachable without JavaScript and by crawlers. -->
      <nav v-if="languageLinks.length > 1" class="footer__group" :aria-label="uiCopy.footer.languages">
        <span>{{ uiCopy.footer.languages }}</span>
        <a
          v-for="language in languageLinks"
          :key="language.code"
          :href="language.href"
          :hreflang="language.tag"
          :lang="language.tag"
          :aria-current="language.code === activeLanguage ? 'page' : undefined"
        >{{ language.label }}</a>
      </nav>

      <!-- The same résumé as plain text and as structured data. -->
      <p class="footer__group no-print">
        <span>{{ uiCopy.footer.machineReadable }}</span>
        <a href="/llms-full.txt">{{ uiCopy.footer.plainText }}</a>
        <a href="/resume.json">{{ uiCopy.footer.jsonResume }}</a>
        <a href="/llms.txt">llms.txt</a>
      </p>

      <p v-if="updated">
        {{ uiCopy.footer.updated }}
        <time :datetime="updated.iso">{{ updated.label }}</time>
      </p>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { languagePath } from '~/data/resume-ui'

const { cvData, cvConfig, uiCopy, referenceDate, availableLanguages, activeLanguage } = useCvData()

const name = computed(() => cvData.value?.hero.name ?? 'Ghassen Bargougui')
const year = computed(() => referenceDate.value.getUTCFullYear())
const languageLinks = computed(() =>
  availableLanguages.value.map(({ code, label }) => ({
    code,
    label,
    tag: code === 'jp' ? 'ja' : code,
    href: languagePath(code),
  })),
)
const updated = computed(() => {
  const iso = cvConfig.value?.meta.lastUpdated
  if (!iso) {
    return null
  }
  const locale = ({ en: 'en-US', fr: 'fr-FR', jp: 'ja-JP' } as Record<string, string>)[activeLanguage.value] ?? 'en-US'
  const label = new Date(`${iso}T00:00:00Z`).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
  return { iso, label }
})
</script>
