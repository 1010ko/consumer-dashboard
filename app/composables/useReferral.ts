import type { BindReferralReply, TouchReferralReply } from '~/generated/api/consumer_growth.pb'

/**
 * 推荐链接（G-a，store-aware）。
 *
 * - 捕获：/r/{code} 或任意页面带 ?ref= 进店时 `POST /v1/consumer/referral/touch`（公开，服务端同时记一次投放触点），
 *   码有效则存 cookie `fl_ref_{storeId}`（30 天；已有不覆盖，与服务端「先触达优先」一致）。
 * - 绑定：登录 / 注册成功后 `POST /v1/consumer/referral/bind`；拿到结果（bound / existing / invalid / self）
 *   或业务错误都清 cookie，只有网络层失败才留到下次登录再试。全程静默，不打扰用户。
 * - 注册时 cookie 里的码作为 ref_code 随注册请求上报（见 useAuthApi.register）。
 */
const REF_MAX_AGE = 30 * 24 * 3600
const CODE_RE = /^[\w-]{1,64}$/

function readCookie(name: string): string {
  if (import.meta.server) return ''
  const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))
  return m ? decodeURIComponent(m[1]!) : ''
}

function writeCookie(name: string, value: string, maxAge: number) {
  if (import.meta.server) return
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAge}; Path=/; SameSite=Lax`
}

export function useReferral() {
  const api = useApi()
  const storeContext = useStoreContext()
  const authStore = useAuthStore()
  const ads = useAdTracking()

  function cookieName(): string {
    const storeId = storeContext.store.value?.storeId
    return storeId ? `fl_ref_${storeId}` : ''
  }

  /** 当前商城 cookie 里的推广码；没有返回空串。 */
  function currentCode(): string {
    const name = cookieName()
    return name ? readCookie(name) : ''
  }

  /** 已登录且 cookie 里有码时绑定；未登录 / 无码什么都不做。 */
  async function bindPending() {
    const name = cookieName()
    const code = name ? readCookie(name) : ''
    if (!code || !authStore.token) return
    try {
      await api.post<BindReferralReply>('/v1/consumer/referral/bind', { code })
      writeCookie(name, '', 0)
    } catch (err: any) {
      if (!err?.isNetworkError) writeCookie(name, '', 0)
    }
  }

  /** 校验推广码，有效则记住（已登录顺手绑定）。 */
  async function capture(code: string) {
    const name = cookieName()
    if (!name || !CODE_RE.test(code)) return
    try {
      const r = await api.post<TouchReferralReply>('/v1/consumer/referral/touch', { code, visitorId: ads.visitorId() })
      if (!r?.valid) return
    } catch {
      return
    }
    if (!readCookie(name)) writeCookie(name, code, REF_MAX_AGE)
    await bindPending()
  }

  return { currentCode, capture, bindPending }
}
