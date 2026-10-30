import { defineStore } from 'pinia'
import type { MeReply } from '~/generated/api/consumer_bff.pb'

const TOKEN_KEY = 'auth_token'
const USER_KEY = 'auth_user'
const GUEST_TOKEN_KEY = 'guest_token'
const GUEST_EXPIRES_KEY = 'guest_expires_at'
const GUEST_STORE_MAP_KEY = 'guest_sessions_by_store'

export const useAuthStore = defineStore('auth', () => {
  // 使用 useCookie 保持 SSR 及页面刷新（F5）时的凭证持久化
  const tokenCookie = useCookie<string | null>(TOKEN_KEY, { maxAge: 60 * 60 * 24 * 7, path: '/' })
  const userCookie = useCookie<MeReply | null>(USER_KEY, { maxAge: 60 * 60 * 24 * 7, path: '/' })
  const guestTokenCookie = useCookie<string | null>(GUEST_TOKEN_KEY, { maxAge: 60 * 60 * 24 * 30, path: '/' })
  const guestExpiresCookie = useCookie<string | null>(GUEST_EXPIRES_KEY, { maxAge: 60 * 60 * 24 * 30, path: '/' })

  const token = ref<string | null>(tokenCookie.value || null)
  const user = ref<MeReply | null>(userCookie.value || null)
  const guestToken = ref<string | null>(guestTokenCookie.value || null)
  const guestExpiresAt = ref<string | null>(guestExpiresCookie.value || null)
  const guestSessionsMap = ref<Record<string, { token: string; expiresAt: string; userId?: string; merchantId?: string }>>({})
  const guestUserId = ref<string | null>(null)
  const guestMerchantId = ref<string | null>(null)

  const initializing = ref(false)
  let guestPromise: Promise<string> | null = null

  /** 是否已作为会员登录 */
  const isLoggedIn = computed(() => !!token.value)

  /** 当前是否以游客身份访问（未登录会员且拥有未过期的游客凭证） */
  const isGuest = computed(() => !token.value && !!getGuestToken())

  function isSessionExpired(expiresAt?: string | null): boolean {
    if (!expiresAt) return false
    const exp = new Date(expiresAt).getTime()
    return !Number.isNaN(exp) && exp <= Date.now()
  }

  /** 初始化/恢复凭证 */
  function init() {
    if (tokenCookie.value) {
      token.value = tokenCookie.value
    } else if (import.meta.client) {
      const savedToken = localStorage.getItem(TOKEN_KEY)
      if (savedToken) {
        token.value = savedToken
        tokenCookie.value = savedToken
      }
    }

    if (userCookie.value) {
      user.value = userCookie.value
    } else if (import.meta.client) {
      const savedUser = localStorage.getItem(USER_KEY)
      if (savedUser) {
        try {
          user.value = JSON.parse(savedUser)
          userCookie.value = user.value
        } catch {
          // ignore
        }
      }
    }

    if (guestTokenCookie.value) {
      guestToken.value = guestTokenCookie.value
    } else if (import.meta.client) {
      const savedGuestToken = localStorage.getItem(GUEST_TOKEN_KEY)
      if (savedGuestToken) {
        guestToken.value = savedGuestToken
        guestTokenCookie.value = savedGuestToken
      }
    }

    if (guestExpiresCookie.value) {
      guestExpiresAt.value = guestExpiresCookie.value
    } else if (import.meta.client) {
      const savedGuestExp = localStorage.getItem(GUEST_EXPIRES_KEY)
      if (savedGuestExp) {
        guestExpiresAt.value = savedGuestExp
        guestExpiresCookie.value = savedGuestExp
      }
    }

    if (import.meta.client) {
      const savedMap = localStorage.getItem(GUEST_STORE_MAP_KEY)
      if (savedMap) {
        try {
          guestSessionsMap.value = JSON.parse(savedMap)
        } catch {
          // ignore
        }
      }
    }
  }

  /** 获取有效游客凭证（若已过期则自动清除并返回 null） */
  function getGuestToken(storeSlug?: string): string | null {
    if (token.value) {
      return null
    }

    const slug = (storeSlug || '').trim().toLowerCase()
    if (slug && guestSessionsMap.value[slug]) {
      const session = guestSessionsMap.value[slug]
      if (isSessionExpired(session.expiresAt)) {
        delete guestSessionsMap.value[slug]
        if (import.meta.client) {
          localStorage.setItem(GUEST_STORE_MAP_KEY, JSON.stringify(guestSessionsMap.value))
        }
      } else {
        return session.token
      }
    }

    if (guestToken.value) {
      if (isSessionExpired(guestExpiresAt.value)) {
        clearGuestSession()
        return null
      }
      return guestToken.value
    }

    return null
  }

  /** 保存游客凭证（有效期 30 天，绑定当前商城） */
  function setGuestSession(newToken: string, expiresAt: string, storeSlug?: string, extra?: { userId?: string; merchantId?: string }) {
    guestToken.value = newToken
    guestExpiresAt.value = expiresAt
    guestTokenCookie.value = newToken
    guestExpiresCookie.value = expiresAt
    if (extra?.userId) guestUserId.value = extra.userId
    if (extra?.merchantId) guestMerchantId.value = extra.merchantId

    const slug = (storeSlug || '').trim().toLowerCase()
    if (slug) {
      guestSessionsMap.value[slug] = {
        token: newToken,
        expiresAt,
        userId: extra?.userId,
        merchantId: extra?.merchantId,
      }
    }

    if (import.meta.client) {
      localStorage.setItem(GUEST_TOKEN_KEY, newToken)
      localStorage.setItem(GUEST_EXPIRES_KEY, expiresAt)
      if (slug) {
        localStorage.setItem(GUEST_STORE_MAP_KEY, JSON.stringify(guestSessionsMap.value))
      }
    }
  }

  /** 清除游客凭证（401 UNAUTHORIZED / 过期等场景） */
  function clearGuestSession(storeSlug?: string) {
    const slug = (storeSlug || '').trim().toLowerCase()
    if (slug && guestSessionsMap.value[slug]) {
      delete guestSessionsMap.value[slug]
      if (import.meta.client) {
        localStorage.setItem(GUEST_STORE_MAP_KEY, JSON.stringify(guestSessionsMap.value))
      }
    }

    guestToken.value = null
    guestExpiresAt.value = null
    guestUserId.value = null
    guestMerchantId.value = null
    guestTokenCookie.value = null
    guestExpiresCookie.value = null
    if (import.meta.client) {
      localStorage.removeItem(GUEST_TOKEN_KEY)
      localStorage.removeItem(GUEST_EXPIRES_KEY)
    }
  }

  /** 确保获取到当前商城的有效游客凭证 */
  async function ensureGuestToken(storeSlug?: string | Ref<string>): Promise<string> {
    const slug = toValue(storeSlug)
    const existing = getGuestToken(slug)
    if (existing) return existing
    if (guestPromise) return guestPromise

    guestPromise = (async () => {
      try {
        const authApi = useAuthApi()
        const res = await authApi.createGuestSession()
        setGuestSession(res.token, res.expiresAt, slug, { userId: res.userId, merchantId: res.merchantId })
        return res.token
      } finally {
        guestPromise = null
      }
    })()

    return guestPromise
  }

  /** 登录成功后保存 token */
  function setToken(newToken: string) {
    token.value = newToken
    tokenCookie.value = newToken
    if (import.meta.client) {
      localStorage.setItem(TOKEN_KEY, newToken)
    }
  }

  /** 更新并保存用户信息 */
  function setUser(info: MeReply) {
    user.value = info
    userCookie.value = info
    if (import.meta.client) {
      localStorage.setItem(USER_KEY, JSON.stringify(info))
    }
  }

  /** 登出：清除 token 和用户信息 */
  function logout() {
    token.value = null
    user.value = null
    tokenCookie.value = null
    userCookie.value = null
    if (import.meta.client) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
    }
  }

  // 初始化
  init()

  return {
    token,
    user,
    guestToken,
    guestExpiresAt,
    guestUserId,
    guestMerchantId,
    initializing,
    isLoggedIn,
    isGuest,
    init,
    getGuestToken,
    setGuestSession,
    clearGuestSession,
    ensureGuestToken,
    setToken,
    setUser,
    logout,
  }
})
