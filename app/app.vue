<template>
  <UApp>
    <VitePwaManifest />
    <NuxtLoadingIndicator
      :height="3"
      color="repeating-linear-gradient(to right, var(--color-accent) 0%, var(--color-lime) 50%, var(--color-accent) 100%)"
      :throttle="100"
    />
    <NuxtLayout v-if="state === 'ready'">
      <NuxtPage :page-key="route => `${route.fullPath}-${regionLangStore.region}-${regionLangStore.lang}`" />
    </NuxtLayout>
    <StoreContextStatus
      v-else
      :state="state"
      :reason="reason"
    />
    <AdConsentBanner v-if="state === 'ready'" />
    <PwaReloadPrompt />
  </UApp>
</template>

<script setup lang="ts">
const regionLangStore = useRegionLangStore()
const storeContext = useStoreContext()
const { state, reason } = storeContext
const requestHost = useRequestURL().host
const brandName = computed(() => storeContext.storeName.value || requestHost)
const logoUrl = computed(() => storeContext.store.value?.branding.logoUrl || '')

useHead(() => ({
  // 模板样式作用域：各模板的 CSS 写在 [data-template="<code>"] 下，SSR 首屏即生效
  htmlAttrs: { 'data-template': storeContext.store.value?.templateId || 'default' },
  titleTemplate: (title?: string) => title ? `${title} · ${brandName.value}` : brandName.value,
  link: logoUrl.value ? [
    { rel: 'icon', href: logoUrl.value },
    { rel: 'apple-touch-icon', href: logoUrl.value },
  ] : [],
  meta: [
    { name: 'application-name', content: brandName.value },
    { name: 'apple-mobile-web-app-title', content: brandName.value },
  ],
}))
</script>
