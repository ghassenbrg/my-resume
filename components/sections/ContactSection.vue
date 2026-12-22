<template>
  <section id="contact" class="section" tabindex="-1" aria-labelledby="contact-title">
    <div class="container">
      <div class="contact-card contact-card--fx reveal" data-fx="spot">
        <svg class="contact-card__arc" viewBox="0 0 620 220" aria-hidden="true">
          <path pathLength="1" d="M8 206 C 150 40, 400 -20, 606 96" />
          <circle cx="606" cy="96" r="5" />
        </svg>
        <div class="contact-card__intro">
          <h2 id="contact-title" class="contact-card__title">
            {{ uiCopy.sections.contactTitlePre }}<em>{{ uiCopy.sections.contactTitleAccent }}</em>{{ uiCopy.sections.contactTitlePost }}
          </h2>
          <p class="contact-card__lead">{{ uiCopy.sections.contactLead }}</p>
        </div>

        <div class="contact-card__actions">
          <div v-if="email" class="contact-card__mail-row">
            <a
              class="contact-card__mail"
              :href="`mailto:${email}`"
              @click="trackFollowUpClick(uiCopy.actions.email, `mailto:${email}`)"
            >
              <bdi>{{ email }}</bdi>
              <AppIcon name="arrow-ur" :size="20" />
            </a>
            <!-- The copy button answers like an API: a status, the time it took,
                 then the hour in Fukuoka. Where the button is narrow, the time
                 it took moves to the line below (see fx-voice.css). -->
            <button class="contact-card__copy" :class="`is-${status}`" type="button" @click="copyEmail">
              <AppIcon :name="status === 'ok' ? 'check' : status === 'fail' ? 'close' : 'copy'" :size="16" />
              <span class="contact-card__copy-label" aria-live="polite">
                <Transition name="fx-flip" mode="out-in">
                  <span :key="status" class="contact-card__copy-text" aria-hidden="true">
                    <template v-if="status === 'idle'">{{ uiCopy.actions.copyEmail }}</template>
                    <template v-else>
                      <bdi class="contact-card__code" dir="ltr">{{ code }}</bdi>
                      <span class="contact-card__copy-tail">
                        ·
                        <template v-for="(part, index) in detail" :key="index">
                          <bdi v-if="part.code" dir="ltr">{{ part.text }}</bdi>
                          <template v-else>{{ part.text }}</template>
                        </template>
                      </span>
                    </template>
                  </span>
                </Transition>
                <span class="sr-only">{{ spoken }}</span>
              </span>
            </button>
            <!-- Where and when a reply comes from; the copy button's answer prints here. -->
            <p class="contact-card__reply">
              <Transition name="fx-reply" mode="out-in">
                <span v-if="status === 'idle'" key="idle" class="contact-card__reply-line">
                  {{ place }} · <bdi dir="ltr">{{ FUKUOKA_OFFSET }}</bdi>
                </span>
                <span v-else :key="status" class="contact-card__reply-line" aria-hidden="true">
                  <span class="contact-card__reply-lead">
                    <template v-for="(part, index) in detail" :key="index">
                      <bdi v-if="part.code" class="contact-card__reply-time" dir="ltr">{{ part.text }}</bdi>
                      <template v-else>{{ part.text }}</template>
                    </template>
                    ·
                  </span>
                  <template v-for="(part, index) in reply" :key="index">
                    <bdi v-if="part.code" class="contact-card__reply-time" dir="ltr">{{ part.text }}</bdi>
                    <template v-else>{{ part.text }}</template>
                  </template>
                </span>
              </Transition>
            </p>
          </div>
          <div class="contact-card__row">
            <a
              v-if="cvLink"
              class="contact-card__link"
              :href="cvLink"
              download
              @click="trackFollowUpClick(uiCopy.actions.downloadCV, cvLink)"
            >
              <AppIcon name="download" :size="16" />
              {{ uiCopy.actions.downloadShort }}
            </a>
            <a
              v-if="social.linkedin"
              class="contact-card__link"
              :href="social.linkedin"
              target="_blank"
              rel="noopener noreferrer me"
              @click="trackFollowUpClick(uiCopy.actions.linkedin, social.linkedin)"
            >
              <AppIcon name="linkedin" :size="16" />
              {{ uiCopy.actions.linkedin }}
            </a>
            <a
              v-if="social.github"
              class="contact-card__link"
              :href="social.github"
              target="_blank"
              rel="noopener noreferrer me"
              @click="trackFollowUpClick(uiCopy.actions.github, social.github)"
            >
              <AppIcon name="github" :size="16" />
              {{ uiCopy.actions.github }}
            </a>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import { VOICE_CODE, fillVoice, getVoiceCopy, joinVoice } from '~/data/fx/voice'
import type { VoicePart } from '~/data/fx/voice'

/* Contact is links only: email first, then a button that copies the address
 * (for people whose browser has no mail app set up), then the CV and the two
 * profiles.
 *
 * The copy button replies the way a service would: "200 OK · copied in 8 ms"
 * with the time the clipboard really took, then the current hour in Fukuoka
 * and what it means for a reply. Where copying is refused it says so (503)
 * and points back at the address, which is always on screen as a link. */
const { cvData, cvConfig, cvLink, uiCopy, activeLanguage } = useCvData()
const { trackFollowUpClick } = useAnalytics()

const email = computed(() => cvConfig.value?.contact.email ?? '')
const social = computed(() => cvConfig.value?.social ?? { github: '', linkedin: '' })
const voice = computed(() => getVoiceCopy(activeLanguage.value))
/* Where replies come from, as the résumé writes it. Fukuoka keeps Japan
 * Standard Time all year. */
const place = computed(() => cvData.value?.hero.location ?? '')
const FUKUOKA_ZONE = 'Asia/Tokyo'
const FUKUOKA_OFFSET = 'UTC+9'

type CopyStatus = 'idle' | 'ok' | 'fail'
const status = ref<CopyStatus>('idle')
/** Milliseconds the clipboard took, and the clock in Fukuoka when it answered. */
const took = ref(1)
const clock = ref({ time: '', hour: 12 })

const code = computed(() => (status.value === 'ok' ? VOICE_CODE.ok : VOICE_CODE.fail))
/* "copied in 8 ms" / "clipboard unavailable": the words after the status. */
const detail = computed((): VoicePart[] => {
  const template = status.value === 'ok' ? voice.value.copy.ok : voice.value.copy.fail
  return fillVoice(template, { ms: `${took.value} ms` })
})
const reply = computed((): VoicePart[] => {
  if (status.value === 'fail') return [{ text: voice.value.copy.failNote, code: false }]
  const { hour, time } = clock.value
  const note = hour <= 6 ? voice.value.copy.asleep : hour <= 22 ? voice.value.copy.awake : voice.value.copy.late
  return [
    ...fillVoice(voice.value.copy.when, { time, city: uiCopy.value.hero.cities.fukuoka }, ['city']),
    { text: ` — ${note}`, code: false },
  ]
})
/* The same answer as one sentence, for the live region. */
const spoken = computed(() =>
  status.value === 'idle'
    ? uiCopy.value.actions.copyEmail
    : `${code.value} · ${joinVoice(detail.value)} · ${joinVoice(reply.value)}`,
)

const fukuokaNow = () => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: FUKUOKA_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date())
  const pick = (type: string) => parts.find((part: Intl.DateTimeFormatPart) => part.type === type)?.value ?? '00'
  return { time: `${pick('hour')}:${pick('minute')}`, hour: Number(pick('hour')) }
}

let resetTimer = 0
onBeforeUnmount(() => window.clearTimeout(resetTimer))
const copyEmail = async () => {
  const startedAt = performance.now()
  try {
    await navigator.clipboard.writeText(email.value)
    took.value = Math.max(1, Math.round(performance.now() - startedAt))
    clock.value = fukuokaNow()
    status.value = 'ok'
  } catch {
    // No clipboard here, or it was refused: the address is still on screen to select.
    status.value = 'fail'
  }
  window.clearTimeout(resetTimer)
  resetTimer = window.setTimeout(() => {
    status.value = 'idle'
  }, 4000)
}
</script>
