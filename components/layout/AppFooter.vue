<template>
  <footer class="foot">
    <div>
      <!-- Ordinary links to each translated résumé, beside the switch in the
           top bar: reachable without JavaScript and by crawlers. -->
      <nav v-if="languageLinks.length > 1" class="foot__group" :aria-label="uiCopy.footer.languages">
        <span>{{ uiCopy.footer.languages }}</span>
        <span class="foot__links">
          <a
            v-for="language in languageLinks"
            :key="language.code"
            :href="language.href"
            :hreflang="language.tag"
            :lang="language.tag"
            :aria-current="language.code === activeLanguage ? 'page' : undefined"
            @click="rememberLanguageChoice(language.code)"
          >{{ language.label }}</a>
        </span>
      </nav>
      <!-- The same résumé as plain text and as structured data. -->
      <p class="foot__group no-print">
        <span>{{ uiCopy.footer.machineReadable }}</span>
        <span class="foot__links">
          <a href="/llms-full.txt">{{ uiCopy.footer.plainText }}</a>
          <a href="/resume.json">{{ uiCopy.footer.jsonResume }}</a>
          <a href="/llms.txt">llms.txt</a>
        </span>
      </p>
    </div>
    <div class="foot__side">
      <p>© {{ year }} <bdi>{{ name }}</bdi>. {{ uiCopy.footer.rights }}</p>
      <p v-if="updated">
        {{ uiCopy.footer.updated }}
        <time :datetime="updated.iso">{{ updated.label }}</time>
      </p>
      <p class="no-print">
        <a href="#hero">{{ uiCopy.actions.backToTop }}</a>
      </p>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { languageLocale, languagePath, languageTag } from '~/data/resume-ui'

const { cvData, cvConfig, uiCopy, referenceDate, availableLanguages, activeLanguage } = useCvData()

const name = computed(() => cvData.value?.hero.name ?? 'Ghassen Bargougui')
const year = computed(() => referenceDate.value.getUTCFullYear())
const languageLinks = computed(() =>
  availableLanguages.value.map(({ code, label }: { code: string; label: string }) => ({
    code,
    label,
    tag: languageTag(code),
    href: languagePath(code),
  })),
)
const updated = computed(() => {
  const iso = cvConfig.value?.meta.lastUpdated
  if (!iso) {
    return null
  }
  const label = new Date(`${iso}T00:00:00Z`).toLocaleDateString(languageLocale(activeLanguage.value), {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
  return { iso, label }
})
</script>
