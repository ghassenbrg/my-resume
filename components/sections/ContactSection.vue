<template>
  <section id="contact" class="section" tabindex="-1" aria-labelledby="contact-title">
    <div class="container">
      <div class="contact-card reveal" data-fx="spot">
        <svg class="contact-card__arc" viewBox="0 0 620 220" aria-hidden="true">
          <path pathLength="1" d="M8 206 C 150 40, 400 -20, 606 96" />
          <circle cx="606" cy="96" r="5" />
        </svg>
        <div>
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
              {{ email }}
              <AppIcon name="arrow-ur" :size="20" />
            </a>
            <button v-if="canCopy" class="contact-card__copy" type="button" @click="copyEmail">
              <AppIcon :name="copied ? 'check' : 'copy'" :size="16" />
              <span aria-live="polite">{{ copied ? uiCopy.actions.copied : uiCopy.actions.copyEmail }}</span>
            </button>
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

/* Contact is links only: email first (with a copy button for people whose
 * browser has no mail app set up), then the CV and the two profiles. */
const { cvConfig, cvLink, uiCopy } = useCvData()
const { trackFollowUpClick } = useAnalytics()

const email = computed(() => cvConfig.value?.contact.email ?? '')
const social = computed(() => cvConfig.value?.social ?? { github: '', linkedin: '' })

// The copy button only appears where the browser can copy.
const canCopy = ref(false)
const copied = ref(false)
let copiedTimer = 0
onMounted(() => {
  canCopy.value = Boolean(navigator.clipboard?.writeText)
})
onBeforeUnmount(() => window.clearTimeout(copiedTimer))
const copyEmail = async () => {
  try {
    await navigator.clipboard.writeText(email.value)
    copied.value = true
    window.clearTimeout(copiedTimer)
    copiedTimer = window.setTimeout(() => {
      copied.value = false
    }, 1800)
  } catch {
    // Copying was refused: the address is still on screen to select.
  }
}
</script>
