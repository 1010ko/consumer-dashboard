<template>
  <UApp>
    <VitePwaManifest />
    <NuxtLoadingIndicator
      :height="3"
      color="repeating-linear-gradient(to right, #f5e44a 0%, #bceb39 50%, #f5e44a 100%)"
      :throttle="100"
    />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
    <PwaReloadPrompt />
  </UApp>
</template>
