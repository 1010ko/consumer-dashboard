export default defineNuxtPlugin(async (nuxtApp) => {
  const store = useRegionLangStore()
  store.ensureClientDetected()

  // 同步 Nuxt i18n 当前语言
  const i18n = nuxtApp.$i18n as any
  if (i18n && typeof i18n.setLocale === 'function' && store.lang) {
    if (i18n.locale.value !== store.lang) {
      try {
        await i18n.setLocale(store.lang)
      } catch (e) {
        console.error('Failed to sync i18n locale', e)
      }
    }
  }
})
