import { formatMoney } from '~/utils/money'

/**
 * 顶栏共享逻辑：门店标识、用户、余额、搜索（建议 / 历史 / 热搜）、用户菜单与退出。
 * 下拉 / 搜索面板开关与 DOM 归各模板的顶栏组件；搜索提交成功后由组件自行收起面板。
 */
export function useAppHeader() {
  const { t } = useI18n()
  const authStore = useAuthStore()
  const authApi = useAuthApi()
  const homeApi = useHomeApi()
  const storeContext = useStoreContext()
  const storeName = computed(() => storeContext.storeName.value)
  const storeLogo = computed(() => storeContext.store.value?.branding.logoUrl || '')

  const isLoggedIn = computed(() => authStore.isLoggedIn)
  const userName = computed(() => authStore.user?.nickname || '')
  const userEmail = computed(() => authStore.user?.email || '')
  const userInitial = computed(() => (authStore.user?.avatarInitial || userName.value.charAt(0) || '?').toUpperCase())

  // ─── Balance & Notification ───────────────────────────────────────────────
  // 余额、热搜词与消息未读数都出自 useAppShell —— 由布局在服务端取一次，
  // 这里只消费；登录态变了才单独重取（见下方 watch authStore.token）。
  const { balance, balanceCurrency, hotSearches, notificationUnreadCount, fetchBalance, fetchNotificationUnreadCount } = useAppShell()
  const balanceText = computed(() => {
    if (balance.value === null) return '—'
    return formatMoney(balance.value, balanceCurrency.value)
  })

  // ─── Search ───────────────────────────────────────────────────────────────
  const HISTORY_KEY = 'search_history'
  const searchQuery = ref('')
  const searchHistory = ref<string[]>([])
  const suggestions = ref<string[]>([])

  let suggestTimer: ReturnType<typeof setTimeout>
  watch(searchQuery, (q) => {
    clearTimeout(suggestTimer)
    if (!q.trim()) { suggestions.value = []; return }
    suggestTimer = setTimeout(async () => {
      try {
        const res = await homeApi.getSearchSuggestions({ keyword: q })
        suggestions.value = res.suggestions ?? []
      } catch { suggestions.value = [] }
    }, 200)
  })

  /** 提交搜索；空关键词返回 false（组件据此决定是否收起面板）。 */
  function submitSearch(text?: string): boolean {
    const q = (text ?? searchQuery.value).trim()
    if (!q) return false
    searchHistory.value = [q, ...searchHistory.value.filter(h => h !== q)].slice(0, 8)
    if (import.meta.client) localStorage.setItem(HISTORY_KEY, JSON.stringify(searchHistory.value))
    searchQuery.value = q
    navigateTo({ path: storeContext.path('/products'), query: { search: q } })
    return true
  }

  function clearHistory() {
    searchHistory.value = []
    if (import.meta.client) localStorage.removeItem(HISTORY_KEY)
  }

  // 只剩必须在浏览器里做的事：读本地搜索历史、补一次用户资料。
  // 余额与热搜词已由布局在服务端取好。
  onMounted(async () => {
    try { searchHistory.value = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]') } catch {}

    if (authStore.token && !authStore.user) {
      try { authStore.setUser(await authApi.getMe()) } catch { authStore.logout() }
    }
    if (authStore.token) {
      fetchNotificationUnreadCount()
    }
  })
  // 登录 / 登出后余额与未读数必须跟着变，这一条不能省 —— 服务端那次取的是当时的登录态
  watch(() => authStore.token, (tk) => {
    if (tk) {
      fetchBalance()
      fetchNotificationUnreadCount()
    } else {
      balance.value = null
      notificationUnreadCount.value = 0
    }
  })

  // ─── User menu ────────────────────────────────────────────────────────────
  const signOut = useSignOut()
  function handleLogout() {
    signOut(storeContext.path('/'))
  }

  const userMenuItems = computed(() => [[
    { label: userName.value, description: userEmail.value, disabled: true, class: 'opacity-100' },
  ], [
    { label: t('nav.notifications'), icon: 'i-lucide-bell', onSelect: () => navigateTo(storeContext.path('/notifications')) },
    { label: t('header.userProfile'), icon: 'i-lucide-user', onSelect: () => navigateTo(storeContext.path('/profile')) },
    { label: t('header.myOrders'), icon: 'i-lucide-receipt-text', onSelect: () => navigateTo(storeContext.path('/orders')) },
    { label: t('nav.favorites'), icon: 'i-lucide-heart', onSelect: () => navigateTo(storeContext.path('/favorites')) },
    { label: t('nav.history'), icon: 'i-lucide-footprints', onSelect: () => navigateTo(storeContext.path('/history')) },
    { label: t('nav.balance'), icon: 'i-lucide-wallet', onSelect: () => navigateTo(storeContext.path('/balance')) },
    { label: t('nav.coupons'), icon: 'i-lucide-ticket-percent', onSelect: () => navigateTo(storeContext.path('/coupons')) },
    { label: t('nav.member'), icon: 'i-lucide-crown', onSelect: () => navigateTo(storeContext.path('/member')) },
  ], [
    { label: t('header.logout'), icon: 'i-lucide-log-out', class: 'text-red-hover data-highlighted:bg-red-16', onSelect: handleLogout },
  ]])

  return {
    storeName, storeLogo, isLoggedIn, userName, userEmail, userInitial, balanceText, hotSearches,
    unreadCount: notificationUnreadCount, fetchNotificationUnreadCount,
    searchQuery, searchHistory, suggestions, submitSearch, clearHistory, handleLogout, userMenuItems,
  }
}
