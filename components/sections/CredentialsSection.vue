<template>
  <section v-if="cvData" id="education" class="section" tabindex="-1" aria-labelledby="education-title">
    <div class="container">
      <SectionHead id="education" index="05" :title="uiCopy.sections.educationTitle" />
      <div class="credentials">
        <div class="credentials__col reveal">
          <h3 class="subhead">{{ uiCopy.sections.educationHeading }}</h3>
          <ul>
            <li v-for="entry in cvData.education" :key="entry.degree" class="cred">
              <h4 class="cred__title">{{ entry.degree }}</h4>
              <p class="cred__org">{{ entry.institution }}</p>
              <p class="cred__meta">{{ entry.period }} · {{ entry.location }}</p>
            </li>
          </ul>
        </div>

        <div class="credentials__col reveal">
          <h3 class="subhead">{{ uiCopy.sections.certificationsTitle }}</h3>
          <ul>
            <li v-for="cert in cvData.certifications" :key="cert.name" class="cert">
              <img v-if="cert.image" class="cert__badge" :src="cert.image" alt="" width="72" height="72" loading="lazy">
              <div class="cred" style="padding: 0; border: 0">
                <h4 class="cred__title">{{ cert.name }}</h4>
                <p class="cred__meta">{{ cert.issuer }} · {{ cert.date }}</p>
                <p v-if="cert.link">
                  <a
                    class="text-link"
                    :href="cert.link"
                    target="_blank"
                    rel="noopener noreferrer"
                    @click="trackFollowUpClick(uiCopy.actions.viewCredential, cert.link)"
                  >
                    {{ uiCopy.actions.viewCredential }}
                    <AppIcon name="arrow-ur" :size="14" />
                  </a>
                </p>
              </div>
            </li>
          </ul>
        </div>

        <div class="credentials__col reveal">
          <h3 class="subhead">{{ uiCopy.sections.languagesTitle }}</h3>
          <ul>
            <li v-for="language in cvData.languages" :key="language.language" class="lang-row">
              <span class="lang-row__name">{{ language.language }}</span>
              <span class="lang-row__level">
                {{ language.level }}<template v-if="showPercentage"> · {{ language.percentage }}%</template>
              </span>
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

/* Education, certification and spoken languages in one section. */
const { cvData, cvConfig, uiCopy } = useCvData()
const { trackFollowUpClick } = useAnalytics()
const showPercentage = computed(() => cvConfig.value?.display.languagePercentage === true)
</script>
