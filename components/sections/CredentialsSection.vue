<template>
  <section v-if="cvData" id="education" class="block" tabindex="-1">
    <div class="wrap">
      <SectionHead :title="uiCopy.sections.educationTitle" :step="5" />
      <div class="creds">
        <div v-if="cvData.certifications.length" class="creds__col creds__col--cert reveal">
          <h3>{{ uiCopy.sections.certificationsTitle }}</h3>
          <ul>
            <li v-for="cert in cvData.certifications" :key="cert.name" class="cert">
              <img v-if="cert.image" class="cert__badge" :src="cert.image" alt="" width="96" height="96" loading="lazy" decoding="async">
              <div>
                <b>{{ cert.name }}</b>
                <span>{{ cert.issuer }} · <bdi class="num">{{ cert.date }}</bdi></span>
                <a v-if="cert.link" class="ext" :href="cert.link" target="_blank" rel="noopener" @click="trackFollowUpClick(cert.name, cert.link)">
                  {{ uiCopy.actions.viewCredential }}<AppIcon name="arrow-ur" :size="13" />
                </a>
              </div>
            </li>
          </ul>
        </div>
        <div v-if="cvData.education.length" class="creds__col reveal" style="--i: 1">
          <h3>{{ uiCopy.sections.educationHeading }}</h3>
          <ul>
            <li v-for="entry in cvData.education" :key="entry.degree">
              <b>{{ entry.degree }}</b>
              <span>{{ entry.institution }}</span>
              <span>{{ entry.location }} · <bdi class="num">{{ entry.period }}</bdi></span>
            </li>
          </ul>
        </div>
        <div v-if="cvData.languages.length" class="creds__col creds__col--langs reveal" style="--i: 2">
          <h3>{{ uiCopy.sections.languagesTitle }}</h3>
          <ul>
            <li v-for="entry in cvData.languages" :key="entry.language">
              <b>{{ entry.language }}</b>
              <span>{{ entry.level }}<template v-if="showPercentage"> · <bdi class="num">{{ entry.percentage }}%</bdi></template></span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import AppIcon from '~/components/ui/AppIcon.vue'
import SectionHead from '~/components/ui/SectionHead.vue'

/* Certification, education and languages, side by side. */
const { cvData, cvConfig, uiCopy } = useCvData()
const { trackFollowUpClick } = useAnalytics()
const showPercentage = computed(() => cvConfig.value?.display.languagePercentage === true)
</script>
