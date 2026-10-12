import { hasStorePrefix, storeSlugFromPath } from '~/utils/store-context'

export default defineNuxtRouteMiddleware(async (to) => {
  const storeContext = useStoreContext()
  const routeSlug = storeSlugFromPath(to.path)

  if (
    !hasStorePrefix(to.path)
    && !routeSlug
    && storeContext.state.value === 'ready'
    && storeContext.entryMode.value === 'path'
  ) {
    return navigateTo(storeContext.path(to.fullPath), {
      replace: true,
      redirectCode: 302,
    })
  }

  const resolution = await storeContext.resolve(to.path)
  if (resolution.state !== 'ready' || !resolution.context) return

  const regionLang = useRegionLangStore()
  const language = regionLang.syncWithStoreLanguage(
    resolution.context.defaultLanguage || '',
  )
  regionLang.syncWithStoreCountry(resolution.context.defaultCountry || '')
  const i18n = useNuxtApp().$i18n as any
  if (
    language
    && typeof i18n?.setLocale === 'function'
    && i18n.locale.value !== language
  ) {
    await i18n.setLocale(language)
  }
})
