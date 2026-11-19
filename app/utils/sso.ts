/**
 * 单点登录（同商户各地区商城共用账户中心）的纯函数部分。
 * 流程：商城 → 账户中心 /oidc/authorize → 账户中心登录页（/login?ar=…）→ 商城 /auth/callback。
 */

/** 账户中心授权请求 id 的格式（服务端 32 字节随机数的 base64url）。 */
const AR_PATTERN = /^[\w-]{20,128}$/

/** 账户中心登录页 URL 上的授权请求 id；不像 id 的值一律视为没有（商城页面不会进入账户中心模式）。 */
export function hubArFromQuery(value: unknown): string {
  return typeof value === 'string' && AR_PATTERN.test(value) ? value : ''
}

/** 登录后回到的本站路径：只接受以 / 开头且不以 // 或 /\ 开头的相对路径。 */
export function safeReturnPath(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/'
  return value
}

/** 当前页面去掉登录弹窗相关参数（auth / redirect / token / verify_token）后的路径，作为登录后的回跳地址。 */
export function returnPathWithoutAuth(path: string, query: Record<string, unknown>): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (['auth', 'redirect', 'token', 'verify_token'].includes(key)) continue
    for (const v of Array.isArray(value) ? value : [value]) {
      if (typeof v === 'string') params.append(key, v)
    }
  }
  const qs = params.toString()
  return safeReturnPath(qs ? `${path}?${qs}` : path)
}

/**
 * 切换地区时打开的地址：已登录走目标商城的 /auth/login?prompt=none（账户中心有登录状态即落地已登录，
 * 没有则静默回首页），未登录直接打开目标商城首页。
 */
export function regionSwitchUrl(baseUrl: string, loggedIn: boolean): string {
  const base = baseUrl.replace(/\/+$/, '')
  if (!loggedIn) return base
  return `${base}/auth/login?prompt=none&return_to=${encodeURIComponent('/')}`
}
