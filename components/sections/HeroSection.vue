<template>
  <section v-if="hero" id="hero" class="hero" tabindex="-1" aria-labelledby="hero-name">
    <div class="container hero__grid">
      <div class="hero__copy">
        <p class="eyebrow">
          <span class="eyebrow__parts">
            <span class="eyebrow__part"><span class="hero__status" aria-hidden="true"></span>{{ hero.title }}</span>
            <span v-if="currentEmployer" class="eyebrow__part">{{ uiCopy.hero.currentlyAt }} {{ currentEmployer }}</span>
            <span class="eyebrow__part">{{ hero.location }}</span>
          </span>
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

      <HeroGlobe class="hero__globe" :place="hero.location" />
    </div>

    <div class="container">
      <dl v-if="highlights.length" class="facts">
        <div v-for="highlight in highlights" :key="highlight.label" class="fact">
          <dt class="fact__label">{{ highlight.label }}</dt>
          <dd class="fact__value">{{ highlight.value }}</dd>
        </div>
      </dl>

      <div class="hero__rows">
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

        <!-- Shortcuts to the product write-ups further down the page. -->
        <nav v-if="products.length" class="employers employers--products" :aria-label="uiCopy.hero.products">
          <p class="employers__label" aria-hidden="true">{{ uiCopy.hero.products }}</p>
          <ul class="employers__list employers__list--shortcuts">
            <li v-for="product in products" :key="product.slug">
              <a class="shortcut" :href="`#work-${product.slug}`" :style="product.accent ? { '--tint': product.accent } : undefined">
                <img :src="product.icon" alt="" width="28" height="28" loading="lazy">
                {{ product.title }}
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import HeroGlobe from '~/components/hero/HeroGlobe.vue'
import type { Project } from '~/types/cv'

/* Opening screen: who, what, where, the globe of the three countries, the
 * four headline facts, the employers and shortcuts to the products, with the
 * CV download as the primary action. */
const { cvData, cvConfig, cvLink, uiCopy } = useCvData()
const { trackFollowUpClick } = useAnalytics()

const hero = computed(() => cvData.value?.hero ?? null)
const highlights = computed(() => cvData.value?.about.highlights ?? [])
const social = computed(() => cvConfig.value?.social ?? { github: '', linkedin: '' })
const email = computed(() => cvConfig.value?.contact.email ?? '')
const currentEmployer = computed(() => cvData.value?.experience.find((entry) => !entry.endDate)?.company ?? '')
const products = computed(() =>
  (cvData.value?.projects ?? [])
    .filter((project: Project) => project.featured && project.slug && project.icon)
    .map((project: Project) => ({ slug: project.slug, icon: project.icon, title: project.title, accent: project.accent })),
)
const employers = computed(() =>
  (cvData.value?.experience ?? []).map((entry) => ({
    // "VERMEG for Banking and Insurance" reads as "VERMEG" beside a logo.
    name: entry.company.split(' for ')[0],
    logo: entry.logo,
  })),
)
</script>
