import { defineStore } from 'pinia'
import type { MeReply } from '~/generated/api/consumer_bff.pb'

const TOKEN_KEY = 'auth_token'
const USER_KEY = 'auth_user'

export const useAuthStore = defineStore('auth', () => {
  // ─── State ───────────────────────────────────────────────────────────────
  /** JWT Token，持久化到 localStorage */
  const token = ref<string | null>(null)
  /** 当前登录用户信息（来自 GetMe），持久化到 localStorage */
  const user = ref<MeReply | null>(null)
  /** 是否正在初始化（从本地恢复 token 期间） */
  const initializing = ref(true)

  // ─── Getters ─────────────────────────────────────────────────────────────
  const isLoggedIn = computed(() => !!token.value)

  // ─── Actions ─────────────────────────────────────────────────────────────

  /** 从 localStorage 恢复 token 和用户信息 */
  function init() {
    if (import.meta.client) {
      const savedToken = localStorage.getItem(TOKEN_KEY)
      if (savedToken) token.value = savedToken

      const savedUser = localStorage.getItem(USER_KEY)
      if (savedUser) {
        try {
          user.value = JSON.parse(savedUser)
        } catch {
          // ignore
        }
      }
    }
    initializing.value = false
  }

  /** 登录成功后保存 token */
  function setToken(newToken: string) {
    token.value = newToken
    if (import.meta.client) {
      localStorage.setItem(TOKEN_KEY, newToken)
    }
  }

  /** 更新并保存用户信息 */
  function setUser(info: MeReply) {
    user.value = info
    if (import.meta.client) {
      localStorage.setItem(USER_KEY, JSON.stringify(info))
    }
  }

  /** 登出：清除 token 和用户信息 */
  function logout() {
    token.value = null
    user.value = null
    if (import.meta.client) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
    }
  }

  // 自动初始化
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
