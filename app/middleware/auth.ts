/**
 * 全局认证中间件
 * 在页面跳转与刷新时检查 token，未登录则重定向到 /login
 */
export default defineNuxtRouteMiddleware((to) => {
  const authStore = useAuthStore()

  // 避免 SSR 或刷新时未初始化 token
  if (!authStore.token) {
    authStore.init()
  }

  // 公开页面白名单，无需登录
  const publicRoutes = ['/login', '/register']
  if (publicRoutes.includes(to.path)) return

  if (!authStore.token) {
    return navigateTo('/login')
  }
})
