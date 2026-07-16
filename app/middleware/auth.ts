/**
 * 全局认证中间件
 * 在页面跳转时检查 token，未登录则重定向到 /login
 *
 * 使用方式（在页面中声明需要鉴权）：
 *   definePageMeta({ middleware: 'auth' })
 */
export default defineNuxtRouteMiddleware((to) => {
  const authStore = useAuthStore()

  // 公开页面白名单，无需登录
  const publicRoutes = ['/login', '/register']
  if (publicRoutes.includes(to.path)) return

  if (!authStore.token) {
    return navigateTo('/login')
  }
})
