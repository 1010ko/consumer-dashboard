import { defineStore } from 'pinia'
import type { MeReply } from '~/generated/api/consumer_bff.pb'

const TOKEN_KEY = 'auth_token'
const USER_KEY = 'auth_user'

export const useAuthStore = defineStore('auth', () => {
  // 使用 useCookie 保持 SSR 及页面刷新（F5）时的登录状态持久化
  const tokenCookie = useCookie<string | null>(TOKEN_KEY, { maxAge: 60 * 60 * 24 * 7, path: '/' })
  const userCookie = useCookie<MeReply | null>(USER_KEY, { maxAge: 60 * 60 * 24 * 7, path: '/' })

  const token = ref<string | null>(tokenCookie.value || null)
  const user = ref<MeReply | null>(userCookie.value || null)
  const initializing = ref(false)

  const isLoggedIn = computed(() => !!token.value)

  /** 初始化/恢复登录凭证 */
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
    initializing,
    isLoggedIn,
    init,
    setToken,
    setUser,
    logout,
  }
})
