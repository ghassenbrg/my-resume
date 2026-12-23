<template>
  <HeroSection />
  <AboutSection />
  <ExperienceSection />
  <ProjectsSection />
  <SkillsSection />
  <CredentialsSection />
  <ContactSection />
</template>

<script setup lang="ts">
// Every route is this page in another language: a language change keeps the
// reader where they are (AppBar puts them back on the same spot) instead of
// scrolling to the top or to the start of the section.
definePageMeta({ scrollToTop: false })
import HeroSection from '~/components/sections/HeroSection.vue'
import AboutSection from '~/components/sections/AboutSection.vue'
import ExperienceSection from '~/components/sections/ExperienceSection.vue'
import ProjectsSection from '~/components/sections/ProjectsSection.vue'
import SkillsSection from '~/components/sections/SkillsSection.vue'
import CredentialsSection from '~/components/sections/CredentialsSection.vue'
import ContactSection from '~/components/sections/ContactSection.vue'
</script>
