<template>
  <UApp>
    <VitePwaManifest />
    <NuxtLoadingIndicator
      :height="3"
      color="repeating-linear-gradient(to right, #f5e44a 0%, #bceb39 50%, #f5e44a 100%)"
      :throttle="100"
    />
    <NuxtLayout>
      <NuxtPage :page-key="route => `${route.fullPath}-${regionLangStore.region}-${regionLangStore.lang}`" />
    </NuxtLayout>
    <PwaReloadPrompt />
  </UApp>
</template>

<script setup lang="ts">
const regionLangStore = useRegionLangStore()
</script>
