<template>
  <section id="contact" class="sec sec--contact" tabindex="-1" aria-labelledby="contact-title">
    <div class="bento contact">
      <article class="tile tile--contrast t-contact reveal">
        <!-- The CV as a file to pick up (wide screens; elsewhere it is a button below). -->
        <a
          v-if="cvLink"
          class="cvfile"
          :class="{ 'is-fetched': fetched }"
          :href="cvLink"
          download
          data-tilt
          :aria-label="`${uiCopy.actions.downloadCV} (${cvNote})`"
          @click="onDownload"
        >
          <span class="cvfile__sheet" aria-hidden="true">
            <i style="--w: 62%" /><i style="--w: 38%" /><i /><i style="--w: 88%" /><i style="--w: 94%" /><i style="--w: 70%" /><i style="--w: 90%" /><i style="--w: 54%" />
          </span>
          <b dir="ltr">{{ cvName }}</b>
          <small>{{ cvNote }}</small>
          <span class="btn btn--ink"><DownloadMark />{{ uiCopy.actions.downloadCV }}</span>
        </a>

        <h2 id="contact-title" class="t-contact__title">
          {{ uiCopy.sections.contactTitlePre }}<em>{{ uiCopy.sections.contactTitleAccent }}</em>{{ uiCopy.sections.contactTitlePost }}
        </h2>
        <p class="t-contact__lead">{{ uiCopy.sections.contactLead }}</p>

        <div class="t-contact__cta">
          <!-- Contact is links only. The address is a mail link; the button
               beside it copies it, for a browser with no mail app set up. -->
          <p v-if="email" class="mail">
            <a :href="`mailto:${email}`" @click="trackFollowUpClick(uiCopy.actions.email, `mailto:${email}`)">
              <AppIcon name="mail" :size="20" />
              <bdi>{{ email }}</bdi>
            </a>
            <button class="mail__copy" :class="`is-${status}`" type="button" @click="copyEmail">
              <AppIcon :name="status === 'ok' ? 'check' : 'copy'" :size="16" :stroke-width="2.2" />
              <span aria-hidden="true">{{ status === 'ok' ? uiCopy.actions.copied : uiCopy.actions.copyEmail }}</span>
              <span class="sr-only">{{ uiCopy.actions.copyEmail }}: {{ uiCopy.actions.email }}</span>
            </button>
          </p>
          <a
            v-if="cvLink"
            class="btn btn--main t-contact__cv"
            :class="{ 'is-fetched': fetched }"
            :href="cvLink"
            download
            @click="onDownload"
          >
            <DownloadMark />
            {{ uiCopy.actions.downloadCV }}
          </a>
        </div>
        <p class="t-contact__note" role="status">
          <template v-if="status === 'ok'">{{ bento.contact.emailCopied }}</template>
          <template v-else-if="status === 'fail'">{{ bento.contact.copyFailed }}</template>
        </p>
      </article>

      <!-- Where replies come from. -->
      <article class="tile tile--c t-base reveal" style="--i: 1" data-tilt>
        <i class="t-base__pin fl-drop" aria-hidden="true"><AppIcon name="pin" :size="22" :stroke-width="2" /></i>
        <p class="t-base__place">{{ place }}</p>
        <p class="t-base__zone">{{ bento.contact.timezone }} · <bdi dir="ltr">{{ FUKUOKA_ZONE_LABEL }}</bdi></p>
      </article>

      <!-- The two profiles, as two keys of the home screen. -->
      <a
        v-for="(profile, index) in profiles"
        :key="profile.url"
        class="tile t-social reveal"
        :class="`t-social--${profile.icon}`"
        :href="profile.url"
        target="_blank"
        rel="noopener noreferrer me"
        data-tilt
        :style="{ '--i': index + 2 }"
        @click="trackFollowUpClick(profile.label, profile.url)"
      >
        <AppIcon class="t-social__mark fl-stamp" :name="profile.icon" :size="34" />
        <AppIcon class="t-social__go" name="arrow-ur" :size="20" :stroke-width="2.1" />
        <span class="t-social__text">
          <b>{{ profile.label }}</b>
          <bdi dir="ltr">{{ profile.handle }}</bdi>
        </span>
      </a>
    </div>
  </section>
</template>

<script setup lang="ts">
import { h } from 'vue'
import AppIcon from '~/components/ui/AppIcon.vue'
import { FUKUOKA_ZONE_LABEL, fill, getBentoCopy } from '~/data/bento'
import { languageNativeLabels } from '~/data/resume-ui'

/* Contact is links only: the email first, with a button that copies it, the
 * CV as a file, where replies come from, and the two profiles. */
const { cvData, cvConfig, cvLink, uiCopy, activeLanguage } = useCvData()
const { trackFollowUpClick } = useAnalytics()
const bento = computed(() => getBentoCopy(activeLanguage.value))

const email = computed(() => cvConfig.value?.contact.email ?? '')
const place = computed(() => cvData.value?.hero.location ?? '')

// The PDF's own file name, and the language it is written in.
const cvName = computed(() => cvLink.value.split('/').pop() ?? '')
const cvNote = computed(() => fill(bento.value.contact.cvFile, { language: languageNativeLabels[activeLanguage.value] ?? activeLanguage.value }))

// "https://www.linkedin.com/in/name" → "in/name": the part a reader would type.
const handleOf = (url: string) => {
  try {
    return new URL(url).pathname.replace(/^\/|\/$/g, '')
  } catch {
    return ''
  }
}
const profiles = computed(() => {
  const social = cvConfig.value?.social
  const list: { icon: 'linkedin' | 'github'; label: string; url: string; handle: string }[] = []
  if (social?.linkedin) list.push({ icon: 'linkedin', label: uiCopy.value.actions.linkedin, url: social.linkedin, handle: handleOf(social.linkedin) })
  if (social?.github) list.push({ icon: 'github', label: uiCopy.value.actions.github, url: social.github, handle: handleOf(social.github) })
  return list
})

/* The download mark, in three parts so they can move apart: when the CV is
 * taken the arrow drops into its tray and a tick stands in its place for two
 * seconds (bento-skills.css). The link itself stays an ordinary download link. */
const MARK_PARTS: [name: string, d: string][] = [
  ['arrow', 'M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5'],
  ['tray', 'M5 19.5h14'],
  ['tick', 'm5 12.5 4.5 4.5L19 7.5'],
]
const DownloadMark = () =>
  h(
    'span',
    { class: 'dl', 'aria-hidden': 'true' },
    MARK_PARTS.map(([name, d]: [string, string]) =>
      h(
        'svg',
        {
          class: `icon dl__${name}`,
          width: 18,
          height: 18,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': name === 'tick' ? 2.4 : 1.9,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        },
        [h('path', { d })],
      ),
    ),
  )
const fetched = ref(false)
let fetchedTimer = 0
const onDownload = () => {
  trackFollowUpClick(uiCopy.value.actions.downloadCV, cvLink.value)
  fetched.value = true
  window.clearTimeout(fetchedTimer)
  fetchedTimer = window.setTimeout(() => {
    fetched.value = false
  }, 2400)
}

type CopyStatus = 'idle' | 'ok' | 'fail'
const status = ref<CopyStatus>('idle')
let resetTimer = 0
onBeforeUnmount(() => {
  window.clearTimeout(resetTimer)
  window.clearTimeout(fetchedTimer)
})
const copyEmail = async () => {
  try {
    await navigator.clipboard.writeText(email.value)
    status.value = 'ok'
  } catch {
    // No clipboard here, or it was refused: the address is still on screen to select.
    status.value = 'fail'
  }
  window.clearTimeout(resetTimer)
  resetTimer = window.setTimeout(() => {
    status.value = 'idle'
  }, 3200)
}
</script>
