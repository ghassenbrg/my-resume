<template>
  <section id="contact" class="section" tabindex="-1" aria-labelledby="contact-title">
    <div class="container">
      <div class="contact-card reveal">
        <div>
          <h2 id="contact-title" class="contact-card__title">
            {{ uiCopy.sections.contactTitlePre }}<em>{{ uiCopy.sections.contactTitleAccent }}</em>{{ uiCopy.sections.contactTitlePost }}
          </h2>
          <p class="contact-card__lead">{{ uiCopy.sections.contactLead }}</p>
        </div>

        <div class="contact-card__actions">
          <a
            v-if="email"
            class="contact-card__mail"
            :href="`mailto:${email}`"
            @click="trackFollowUpClick(uiCopy.actions.email, `mailto:${email}`)"
          >
            {{ email }}
            <AppIcon name="arrow-ur" :size="20" />
          </a>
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

/* Contact is links only: email first, then the CV and the two profiles. */
const { cvConfig, cvLink, uiCopy } = useCvData()
const { trackFollowUpClick } = useAnalytics()

const email = computed(() => cvConfig.value?.contact.email ?? '')
const social = computed(() => cvConfig.value?.social ?? { github: '', linkedin: '' })
</script>
