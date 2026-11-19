import { hubArFromQuery } from '~/utils/sso'

/**
 * 账户中心模式：浏览器在账户中心域名的登录页上（/login?ar=…）。此时所有接口请求带 X-Auth-Request，
 * 服务端按发起登录的商城渲染品牌 / 语言 / 协议；登录 / 注册成功后整页跳回商城，不在账户中心留令牌。
 */
export function useSsoHub() {
  const ar = useSsoHubAr()
  return { ar, isHub: computed(() => !!ar.value) }
}

/**
 * 账户中心授权请求 id（全局状态）。取自当前请求地址而不是 useRoute()：useApi 会在路由中间件里被调用，
 * 那时 useRoute() 还是上一条路由。
 */
export function useSsoHubAr() {
  return useState<string>('sso-hub-ar', () => hubArFromQuery(useRequestURL().searchParams.get('ar')))
}

/**
 * 用户主动登出：服务端令牌代次 +1（本商户所有商城的登录同时失效），再去账户中心清除会话后回到本商城首页。
 * 没有账户中心时只清本地登录状态并回首页。
 */
export function useSignOut() {
  const authStore = useAuthStore()
  const authApi = useAuthApi()
  return async function signOut(fallbackPath: string) {
    let url = ''
    if (authStore.token) {
      try { url = (await authApi.ssoLogoutUrl()).url } catch {}
      try { await authApi.logout() } catch {}
    }
    authStore.logout()
    if (url && import.meta.client) {
      window.location.assign(url)
      return
    }
    await navigateTo(fallbackPath)
  }
}
