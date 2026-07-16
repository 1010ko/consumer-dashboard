/**
 * 基础 API 请求封装
 * 自动注入 baseURL、Authorization Token，并统一处理错误响应
 */
export function useApi() {
  const config = useRuntimeConfig()
  const authStore = useAuthStore()

  const baseURL = config.public.apiBaseUrl as string

  /**
   * 内部通用 fetch，自动带上 baseURL 和 token
   */
  async function request<T>(
    path: string,
    options: Parameters<typeof $fetch>[1] = {},
  ): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> | undefined),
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
