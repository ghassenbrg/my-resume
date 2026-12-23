<template>
  <section v-if="hasContent" id="education" class="sec" tabindex="-1" aria-labelledby="education-title">
    <SectionHead id="education" :title="uiCopy.sections.educationTitle" />
    <div class="bento creds">
      <article v-if="education.length" class="tile tile--c t-edu reveal" data-tilt="soft">
        <h3 class="tile__title">
          <i class="fl-toss" aria-hidden="true"><AppIcon name="cap" :size="20" :stroke-width="2" /></i>
          {{ uiCopy.sections.educationHeading }}
        </h3>
        <ul class="edu seq fl-rows">
          <li v-for="item in education" :key="item.degree">
            <h4>{{ item.degree }}</h4>
            <p>{{ item.institution }}</p>
            <p class="edu__meta"><bdi>{{ item.period }}</bdi> · {{ item.location }}</p>
          </li>
        </ul>
      </article>

      <article v-if="certifications.length" class="tile t-cert reveal" style="--i: 1" data-tilt>
        <h3 class="tile__title">{{ uiCopy.sections.certificationsTitle }}</h3>
        <ul class="cert">
          <li v-for="cert in certifications" :key="cert.name">
            <img v-if="cert.image" class="fl-stamp" :src="cert.image" alt="" width="216" height="216" loading="lazy" decoding="async">
            <h4>{{ cert.name }}</h4>
            <p>{{ cert.issuer }} · <bdi>{{ cert.date }}</bdi></p>
            <a
              v-if="cert.link"
              class="btn btn--ink"
              :href="cert.link"
              target="_blank"
              rel="noopener noreferrer"
              @click="trackFollowUpClick(uiCopy.actions.viewCredential, cert.link)"
            >
              {{ uiCopy.actions.viewCredential }}
              <AppIcon name="arrow-ur" :size="17" :stroke-width="2.1" />
            </a>
          </li>
        </ul>
      </article>

      <article v-if="languages.length" class="tile t-langs reveal" style="--i: 2" data-tilt>
        <h3 class="tile__title">{{ uiCopy.sections.languagesTitle }}</h3>
        <ul class="langs seq fl-rows">
          <li v-for="item in languages" :key="item.language">
            <span class="langs__code" aria-hidden="true">{{ item.code }}</span>
            <b>{{ item.language }}</b>
            <span class="langs__level">{{ item.level }}<template v-if="showPercent"> · {{ item.percentage }}%</template></span>
          </li>
        </ul>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import SectionHead from '~/components/ui/SectionHead.vue'

/* Education, the certification and the spoken languages, side by side. */
const { cvData, cvConfig, uiCopy } = useCvData()
const { trackFollowUpClick } = useAnalytics()

const education = computed(() => cvData.value?.education ?? [])
const certifications = computed(() => cvData.value?.certifications ?? [])
const languages = computed(() => cvData.value?.languages ?? [])
const showPercent = computed(() => cvConfig.value?.display.languagePercentage === true)
const hasContent = computed(() => education.value.length + certifications.value.length + languages.value.length > 0)
</script>
