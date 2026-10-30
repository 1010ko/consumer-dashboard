/**
 * 页面级认证中间件（通过 definePageMeta({ middleware: 'auth' }) 挂载）
 * 未登录时不再跳转独立登录页：回到首页并以 ?auth=login&redirect=… 打开登录弹窗，
 * 登录成功后由 AuthModal 跳回原页面。
 */
export default defineNuxtRouteMiddleware((to) => {
  const authStore = useAuthStore()
  const storeContext = useStoreContext()

  if (!authStore.token) {
    authStore.init()
  }

  if (!authStore.token) {
    const authTab = (to.meta.authTab as string) || 'login'
    return navigateTo(
      { path: storeContext.path('/'), query: { auth: authTab, redirect: to.fullPath } },
      { replace: true },
    )
  }
})
