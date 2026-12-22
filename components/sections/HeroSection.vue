<template>
  <section v-if="hero" id="hero" class="hero" tabindex="-1" aria-labelledby="hero-name">
    <div class="container hero__grid">
      <div class="hero__copy">
        <p class="eyebrow">
          <span class="hero__status" aria-hidden="true"></span>
          <span>{{ hero.title }}</span>
          <template v-if="currentEmployer">
            <span aria-hidden="true">/</span>
            <span>{{ uiCopy.hero.currentlyAt }} {{ currentEmployer }}</span>
          </template>
          <span aria-hidden="true">/</span>
          <span>{{ hero.location }}</span>
        </p>
        <h1 id="hero-name" class="hero__name">{{ hero.name }}</h1>
        <p v-if="hero.headline" class="hero__headline">{{ hero.headline }}</p>
        <p v-if="hero.tagline" class="hero__tagline">{{ hero.tagline }}</p>

        <div class="hero__actions">
          <a
            v-if="cvLink"
            class="button button--primary"
            :href="cvLink"
            download
            @click="trackFollowUpClick(uiCopy.actions.downloadCV, cvLink)"
          >
            <AppIcon name="download" :size="16" />
            {{ uiCopy.actions.downloadCV }}
          </a>
          <a
            v-if="email"
            class="button button--secondary"
            :href="`mailto:${email}`"
            @click="trackFollowUpClick(uiCopy.actions.email, `mailto:${email}`)"
          >
            <AppIcon name="mail" :size="16" />
            {{ uiCopy.actions.email }}
          </a>
          <a
            v-if="social.linkedin"
            class="button button--secondary"
            :href="social.linkedin"
            target="_blank"
            rel="noopener noreferrer me"
            @click="trackFollowUpClick(uiCopy.actions.linkedin, social.linkedin)"
          >
            <AppIcon name="linkedin" :size="15" />
            {{ uiCopy.actions.linkedin }}
          </a>
          <a
            v-if="social.github"
            class="button button--secondary"
            :href="social.github"
            target="_blank"
            rel="noopener noreferrer me"
            @click="trackFollowUpClick(uiCopy.actions.github, social.github)"
          >
            <AppIcon name="github" :size="15" />
            {{ uiCopy.actions.github }}
          </a>
        </div>
      </div>

      <figure v-if="photo" class="hero__portrait">
        <img :src="photo" :alt="uiCopy.hero.portraitAlt" width="640" height="640" fetchpriority="high">
        <figcaption class="hero__place" aria-hidden="true">
          <AppIcon name="pin" :size="13" />
          {{ hero.location }}
        </figcaption>
      </figure>
    </div>

    <div class="container">
      <dl v-if="highlights.length" class="facts">
        <div v-for="highlight in highlights" :key="highlight.label" class="fact">
          <dt class="fact__label">{{ highlight.label }}</dt>
          <dd class="fact__value">{{ highlight.value }}</dd>
        </div>
      </dl>

      <div v-if="employers.length" class="employers">
        <p class="employers__label">{{ uiCopy.hero.workedWith }}</p>
        <ul class="employers__list">
          <li v-for="employer in employers" :key="employer.name" class="employers__item">
            <span v-if="employer.logo" class="logo-tile">
              <img :src="`/${employer.logo}`" alt="" width="32" height="32" loading="lazy">
            </span>
            {{ employer.name }}
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'

/* Opening screen: who, what, where, the four headline facts and the
 * employers, with the CV download as the primary action. */
const { cvData, cvConfig, cvLink, uiCopy } = useCvData()
const { trackFollowUpClick } = useAnalytics()

const hero = computed(() => cvData.value?.hero ?? null)
const highlights = computed(() => cvData.value?.about.highlights ?? [])
const social = computed(() => cvConfig.value?.social ?? { github: '', linkedin: '' })
const email = computed(() => cvConfig.value?.contact.email ?? '')
const photo = computed(() => cvConfig.value?.photo ?? '')
const currentEmployer = computed(() => cvData.value?.experience.find((entry) => !entry.endDate)?.company ?? '')
const employers = computed(() =>
  (cvData.value?.experience ?? []).map((entry) => ({
    // "VERMEG for Banking and Insurance" reads as "VERMEG" beside a logo.
    name: entry.company.split(' for ')[0],
    logo: entry.logo,
  })),
)
</script>
