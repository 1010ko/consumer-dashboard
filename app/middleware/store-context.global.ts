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

  await storeContext.resolve(to.path)
})
