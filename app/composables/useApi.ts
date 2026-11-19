import type { StoreContextResolution } from '~/types/store'
import { createApiError, parseBackendError, type ParsedBackendError } from '~/utils/apiError'
import { storeSlugFromPath } from '~/utils/store-context'

/**
 * 基础 API 请求封装
 * 自动注入 baseURL、Authorization Token、X-Region、Accept-Language，并统一处理错误响应
 *
 * 错误文案的**唯一映射点**就在这里的 catch：后端只返稳定错误码 reason
 * （铁律：后端不返面向用户的自然语言，message 仅供日志），前端按
 * `apiErrors.<REASON>` 查语言包出中/英文案。页面继续照旧读 `err.message`
 * 就能拿到本地化文案，不需要各自再写一套 reason 判断。
 */
export function useApi() {
  const config = useRuntimeConfig()
  const authStore = useAuthStore()
  const regionLangStore = useRegionLangStore()
  // 在 setup 中捕获请求上下文；异步回调里不能再调用 Nuxt composable。
  const nuxtApp = useNuxtApp()
  const route = useRoute()
  const storeResolution = useState<StoreContextResolution | undefined>('store-context')
  // Telegram 只读浏览模式（见 useTelegramMode）：后端据此拒绝下单 / 支付 / 充值
  const telegramMode = useState<boolean>('tg-mode')
  // 账户中心登录页（见 useSsoHub）：请求带授权请求 id，服务端按发起登录的商城处理
  const ssoHubAr = useSsoHubAr()
  const requestUrl = import.meta.server ? useRequestURL() : undefined
  const originalHost = import.meta.server
    ? useRequestEvent()?.node.req.headers.host || requestUrl?.host
    : ''

  // 本地 SSR 与浏览器都走 Nitro 同源代理，确保 consumer-bff 看到页面原始 Host。
  // 生产 SSR 仍可使用经可信反向代理暴露的内网地址。
  const baseURL = (import.meta.server && import.meta.dev && requestUrl?.origin)
    || (import.meta.server && (config.apiBaseUrlServer as string))
    || (config.public.apiBaseUrl as string)

  /** 命中语言包才返回文案，命不中返回 null（不把 key 漏给用户） */
  function translate(key: string, named?: Record<string, string>): string | null {
    const i18n = nuxtApp.$i18n as any
    if (!i18n || typeof i18n.t !== 'function') return null
    try {
      if (typeof i18n.te === 'function' && !i18n.te(key)) return null
      const text = i18n.t(key, named ?? {})
      return typeof text === 'string' && text !== '' && text !== key ? text : null
    } catch {
      return null
    }
  }

  /**
   * 后端错误 → 用户可读文案。
   *
   * 优先级：网络层失败 → 通用网络文案；有 reason 且已登记 → apiErrors 文案；
   * reason 没登记 → 回落后端 message（英文，至少有信息量）；都没有 → 通用兜底。
   * metadata 一并传给 t()，让文案里能插值（如锁定剩余秒数、出错字段名）。
   */
  function localizeError(parsed: ParsedBackendError): string {
    if (parsed.isNetworkError) {
      return translate('common.networkError') || 'NETWORK_ERROR'
    }
    if (parsed.reason) {
      const mapped = translate(`apiErrors.${parsed.reason}`, parsed.metadata)
      if (mapped) return mapped
    }
    // 未登记的 reason：回落后端 message，再回落通用文案。
    // 最后那个字面量是 i18n 实例都拿不到时的防御值，是错误码不是给用户读的话术。
    return parsed.rawMessage || translate('apiErrors.unknown') || parsed.reason || 'REQUEST_FAILED'
  }

  /**
   * 内部通用 fetch，自动带上 baseURL、token 以及地区语言上下文
   */
  async function request<T>(
    path: string,
    options: Parameters<typeof $fetch>[1] = {},
  ): Promise<T> {

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> | undefined),
    }

    if (regionLangStore.region) {
      headers['X-Region'] = regionLangStore.region
    }
    if (regionLangStore.lang) {
      headers['Accept-Language'] = regionLangStore.lang
    }
    // 消费者账号按商户隔离：后端靠 Host + 这个头定位当前商城（平台路径 /s/{slug} 入口必须带）。
    // 商城上下文还没解析完时退回路径里的 slug。
    const storeSlug = storeResolution.value?.context?.storeSlug || storeSlugFromPath(route.path)
    if (storeSlug) {
      headers['X-Store-Slug'] = storeSlug
    }
    if (telegramMode.value === true) {
      headers['X-Client-Mode'] = 'telegram'
    }
    if (ssoHubAr.value) {
      headers['X-Auth-Request'] = ssoHubAr.value
    }

    if (!authStore.token) {
      authStore.init()
    }

    // 账户中心上不带任何商城令牌 / 游客令牌
    if (!ssoHubAr.value) {
      if (authStore.token) {
        headers['Authorization'] = `Bearer ${authStore.token}`
      } else {
        const guestToken = authStore.getGuestToken?.(storeSlug)
        if (guestToken) {
          headers['Authorization'] = `Bearer ${guestToken}`
        }
      }
    }

    // 浏览器永远不能指定商城解析 Host。只有生产 SSR 直连可信反向代理时才转发原始 Host；
    // 本地 SSR 走 Nitro dev proxy，由代理保留 Host。
    for (const key of Object.keys(headers)) {
      if (['forwarded', 'x-forwarded-host'].includes(key.toLowerCase())) delete headers[key]
    }
    if (import.meta.server && !import.meta.dev) {
      if (originalHost && !/[\r\n,]/.test(originalHost)) {
        headers['X-Forwarded-Host'] = originalHost
        headers['Forwarded'] = `host="${originalHost.replace(/["\\]/g, '\\$&')}"`
      }
    }

    try {
      return await $fetch<any>(path, {
        baseURL,
        ...options,
        headers,
      }) as T
    } catch (err: any) {
      const parsed = parseBackendError(err)

      // 捕获 401 状态码：清除登录状态或游客凭证
      if (parsed.status === 401) {
        if (authStore.token) {
          authStore.logout()
        } else {
          authStore.clearGuestSession?.(storeSlug)
        }
      }

      // 抛出的 message 已本地化；reason / status / metadata / 后端原始 message
      // 挂在错误对象上，需要按码分支的页面（如激活页区分 token 失效与过期）直接读
      throw createApiError(localizeError(parsed), parsed)
    }
  }

  function get<T>(path: string, query?: Record<string, any>): Promise<T> {
    return request<T>(path, { method: 'GET', query })
  }

  function post<T>(path: string, body?: any): Promise<T> {
    return request<T>(path, { method: 'POST', body })
  }

  function put<T>(path: string, body?: any): Promise<T> {
    return request<T>(path, { method: 'PUT', body })
  }

  function del<T>(path: string, options?: { query?: Record<string, any>; body?: any }): Promise<T> {
    return request<T>(path, { method: 'DELETE', ...options })
  }

  return { get, post, put, del, request }
}
