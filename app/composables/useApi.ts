/**
 * 基础 API 请求封装
 * 自动注入 baseURL、Authorization Token、X-Region、Accept-Language，并统一处理错误响应
 */
export function useApi() {
  const config = useRuntimeConfig()
  const authStore = useAuthStore()
  const regionLangStore = useRegionLangStore()

  const baseURL = config.public.apiBaseUrl as string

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

    if (!authStore.token) {
      authStore.init()
    }

    if (authStore.token) {
      headers['Authorization'] = `Bearer ${authStore.token}`
    }

    try {
      return await $fetch<any>(path, {
        baseURL,
        ...options,
        headers,
      }) as T
    } catch (err: any) {
      // 捕获 401 状态码：清除登录状态
      if (err?.status === 401 || err?.statusCode === 401) {
        authStore.logout()
      }

      // 标准化错误：优先使用接口返回的 message
      const message =
        err?.data?.message ||
        err?.data?.msg ||
        err?.message ||
        '请求失败，请稍后重试'
      throw new Error(message)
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

  function del<T>(path: string): Promise<T> {
    return request<T>(path, { method: 'DELETE' })
  }

  return { get, post, put, del, request }
}
