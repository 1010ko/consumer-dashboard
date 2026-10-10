<template>
  <TemplateView name="InstallApp" :vm="vm" />
</template>

<script setup lang="ts">
const { t } = useI18n()
const vm = useInstallAppPage()

useHead(() => ({ title: `${t('install.navLabel')} · Giftumo` }))
</script>
