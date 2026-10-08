export default defineNuxtPlugin(async (nuxtApp) => {
  const store = useRegionLangStore()

  let acceptLangHeader = ''
  if (import.meta.server) {
    try {
      const reqHeaders = useRequestHeaders(['accept-language'])
      acceptLangHeader = reqHeaders?.['accept-language'] || ''
    } catch {}
  }

  // 站点地区与语言严格从后端接口拉取并完成合法性探测与校验
  await store.fetchAndInitRegions(acceptLangHeader)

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
  if (import.meta.client && i18n && typeof i18n.setLocale === 'function') {
    watch(() => store.lang, async (language) => {
      if (!language || i18n.locale.value === language) return
      try {
        await i18n.setLocale(language)
      } catch (error) {
        console.error('Failed to sync updated platform language', error)
      }
    })
  }
})
