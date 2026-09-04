/**
 * 后端错误响应的解析与标准化。
 *
 * 后端铁律：只返**稳定错误码 reason + metadata**，不返面向用户的自然语言
 * （`message` 仅供日志/调试）。所以 reason → 文案的映射是前端的活，文案在
 * `i18n/locales/*.json` 的 `apiErrors.<REASON>` 段，映射动作在 `useApi()` 的
 * 统一 catch 里做一次（见 composables/useApi.ts），页面不各写一遍。
 *
 * 本文件只做**不依赖 i18n 的纯解析**：把 ofetch 抛出来的 FetchError 拆成
 * reason / status / metadata / 后端原始 message，并判断是不是压根没连上后端。
 */

/** kratos 的 HTTP 错误响应体 */
export interface BackendErrorPayload {
  code?: number
  reason?: string
  message?: string
  metadata?: Record<string, string>
}

/** 统一抛给页面的错误对象：`message` 已本地化，原始信息挂在其余字段上 */
export interface ApiError extends Error {
  /** 后端稳定错误码；网络层失败或后端没给时为空串 */
  reason: string
  /** HTTP 状态码；网络层失败时为 0 */
  status: number
  /** 后端随错误码带回的参数（如 lock_remaining_seconds / field） */
  metadata: Record<string, string>
  /** 后端原始 message（英文，仅供排查，不要直接展示给用户） */
  rawMessage: string
  /** 后端原始响应体，保留给个别要读 reason 的页面 */
  data?: BackendErrorPayload
  /** true = 请求压根没拿到响应（断网 / 跨域 / 超时），不是业务错误 */
  isNetworkError: boolean
}

export interface ParsedBackendError {
  reason: string
  status: number
  metadata: Record<string, string>
  rawMessage: string
  data?: BackendErrorPayload
  isNetworkError: boolean
}

/**
 * 从 ofetch 抛出的错误里拆出后端契约字段。
 *
 * 「没拿到响应」与「后端返了业务错误」必须分开：前者才该说「网络请求失败」，
 * 后者说网络问题会把用户引到完全错误的方向（复制失败报「网络请求失败」就是这么来的）。
 */
export function parseBackendError(err: any): ParsedBackendError {
  const data: BackendErrorPayload | undefined =
    err && typeof err.data === 'object' && err.data !== null ? err.data : undefined

  const status = Number(err?.status ?? err?.statusCode ?? data?.code ?? 0) || 0
  // 有响应体或有状态码 = 服务端回过话；两者都没有才是网络层失败
  const isNetworkError = !data && status === 0

  return {
    reason: typeof data?.reason === 'string' ? data.reason : '',
    status,
    metadata: data?.metadata && typeof data.metadata === 'object' ? data.metadata : {},
    rawMessage:
      (typeof data?.message === 'string' && data.message) ||
      (typeof (data as any)?.msg === 'string' && (data as any).msg) ||
      '',
    data,
    isNetworkError,
  }
}

/**
 * 造一个带后端契约字段的 Error。
 *
 * 刻意用「new Error + 挂属性」而不是 `class ApiError extends Error`：
 * 继承内建 Error 在降级到 ES5 的构建产物里会让 `instanceof` 失效，
 * 而这里根本不需要 instanceof——页面只读 message / reason / status。
 */
export function createApiError(message: string, parsed: ParsedBackendError): ApiError {
  const e = new Error(message) as ApiError
  e.name = 'ApiError'
  e.reason = parsed.reason
  e.status = parsed.status
  e.metadata = parsed.metadata
  e.rawMessage = parsed.rawMessage
  e.data = parsed.data
  e.isNetworkError = parsed.isNetworkError
  return e
}
