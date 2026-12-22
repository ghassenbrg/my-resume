<template>
  <section id="contact" class="contact" tabindex="-1">
    <!-- Decoration: the horizon and the sun coming up behind it. -->
    <div class="sunrise" aria-hidden="true">
      <span class="sunrise__glow"></span>
      <span class="sunrise__limb"></span>
      <span class="sunrise__sun"></span>
    </div>
    <div class="wrap contact__in">
      <div class="contact-card">
        <h2 class="contact__title reveal">
          {{ uiCopy.sections.contactTitlePre }}<em>{{ uiCopy.sections.contactTitleAccent }}</em>{{ uiCopy.sections.contactTitlePost }}
        </h2>
        <p class="contact__lead reveal" style="--i: 1">{{ uiCopy.sections.contactLead }}</p>
        <p v-if="email" class="contact__mail reveal" style="--i: 2">
          <a class="mail" :href="`mailto:${email}`" @click="trackFollowUpClick(uiCopy.actions.email, `mailto:${email}`)">
            <AppIcon name="mail" :size="20" /><span dir="ltr">{{ email }}</span>
          </a>
          <button class="copy" type="button" :class="{ 'is-done': copied }" @click="copyEmail">
            <AppIcon :name="copied ? 'check' : 'copy'" :size="15" />
            <span aria-live="polite">{{ copied ? uiCopy.actions.copied : uiCopy.actions.copyEmail }}</span>
          </button>
        </p>
        <div class="cta contact__cta reveal" style="--i: 3">
          <a v-if="cvLink" class="btn btn-primary" :href="cvLink" download @click="trackFollowUpClick(uiCopy.actions.downloadCV, cvLink)">
            <AppIcon name="download" :size="17" />{{ uiCopy.actions.downloadCV }}
          </a>
          <a v-if="social?.linkedin" class="btn btn-ghost" :href="social.linkedin" target="_blank" rel="noopener me" @click="trackFollowUpClick(uiCopy.actions.linkedin, social.linkedin)">
            <AppIcon name="linkedin" :size="16" />{{ uiCopy.actions.linkedin }}
          </a>
          <a v-if="social?.github" class="btn btn-ghost" :href="social.github" target="_blank" rel="noopener me" @click="trackFollowUpClick(uiCopy.actions.github, social.github)">
            <AppIcon name="github" :size="17" />{{ uiCopy.actions.github }}
          </a>
        </div>
        <p v-if="location" class="contact__where reveal" style="--i: 4">
          <span class="live" aria-hidden="true"></span>
          <span>{{ location }}</span>
          <span v-if="clock" class="num">· {{ uiCopy.hero.localTime }} <bdi>{{ clock }}</bdi></span>
        </p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import { languageLocale } from '~/data/resume-ui'

/* The end of the flight: first light over the horizon, and the ways to get
 * in touch. Links only; there is no form. */
const { cvData, cvConfig, cvLink, uiCopy, activeLanguage } = useCvData()
const { trackFollowUpClick } = useAnalytics()

const email = computed(() => cvConfig.value?.contact.email ?? '')
const social = computed(() => cvConfig.value?.social)
const location = computed(() => cvData.value?.hero.location ?? '')

const copied = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | undefined
const copyEmail = async () => {
  try {
    await navigator.clipboard.writeText(email.value)
    copied.value = true
    trackFollowUpClick('copy_email', `mailto:${email.value}`)
    clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => {
      copied.value = false
    }, 2400)
  } catch {
    // No clipboard access: the address is on screen and the link still opens the mail app.
  }
}

// Local time where the owner is, once the page is live.
const clock = ref<string | null>(null)
const tick = () => {
  clock.value = new Intl.DateTimeFormat(languageLocale(activeLanguage.value), {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Tokyo',
  }).format(new Date())
}
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  tick()
  timer = setInterval(tick, 20_000)
})
watch(activeLanguage, () => {
  if (clock.value) tick()
})
onBeforeUnmount(() => {
  clearInterval(timer)
  clearTimeout(copiedTimer)
})
</script>
