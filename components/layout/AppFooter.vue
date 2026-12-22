<template>
  <footer class="footer footer--fx">
    <div class="container footer__grid">
      <div class="footer__cell footer__cell--read">
        <!-- Ordinary links to each translated resume, in addition to the
             switcher in the top bar: reachable without JavaScript and by crawlers. -->
        <nav v-if="languageLinks.length > 1" class="footer__group" :aria-label="uiCopy.footer.languages">
          <span class="footer__label">{{ uiCopy.footer.languages }}</span>
          <span class="footer__links">
            <a
              v-for="language in languageLinks"
              :key="language.code"
              :href="language.href"
              :hreflang="language.tag"
              :lang="language.tag"
              :aria-current="language.code === activeLanguage ? 'page' : undefined"
            >{{ language.label }}</a>
          </span>
        </nav>
        <!-- "Subtitles by SubMate": captions for the page in another of its languages. -->
        <button
          v-if="languageLinks.length > 1"
          class="footer__cc no-print"
          type="button"
          :aria-pressed="subtitles"
          @click="toggleSubtitles()"
        >
          <span class="footer__cc-mark" aria-hidden="true">CC</span>
          {{ voice.subs.toggle }}
        </button>
      </div>

      <!-- The same résumé as plain text and as structured data. -->
      <p class="footer__group footer__cell footer__cell--machine no-print">
        <span class="footer__label">{{ uiCopy.footer.machineReadable }}</span>
        <span class="footer__links">
          <a href="/llms-full.txt">{{ uiCopy.footer.plainText }}</a>
          <a href="/resume.json">{{ uiCopy.footer.jsonResume }}</a>
          <a href="/llms.txt">llms.txt</a>
        </span>
      </p>

      <div class="footer__cell footer__cell--legal">
        <p>© {{ year }} {{ name }}. {{ uiCopy.footer.rights }}</p>
        <p v-if="updated">
          {{ uiCopy.footer.updated }}
          <time :datetime="updated.iso">{{ updated.label }}</time>
        </p>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { getVoiceCopy } from '~/data/fx/voice'
import { languageLocale, languagePath, languageTag } from '~/data/resume-ui'

const { cvData, cvConfig, uiCopy, referenceDate, availableLanguages, activeLanguage } = useCvData()
const { enabled: subtitles, toggle: toggleSubtitles } = useFxSubtitles()
const voice = computed(() => getVoiceCopy(activeLanguage.value))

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
  const locale = languageLocale(activeLanguage.value)
  const label = new Date(`${iso}T00:00:00Z`).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
  return { iso, label }
})
</script>
