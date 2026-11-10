import type { ConsumerCategoryItem } from '~/generated/api/consumer_bff.pb'
import { defaultFlagMap } from '~/utils/flagMap'

/**
 * 页面外壳（顶栏 + 侧边栏）共用的数据：分类导航、钱包余额、热搜词、站点可用地区校验。
 *
 * 收到这里由 layouts/default.vue 在**服务端**取一次，共享同一份 useState
 * （值随 payload 带给客户端，hydration 后不重复请求）。
 *
 * 各 fetch 都自己吞异常：外壳数据取不到不该拖垮整页，退化成空列表 / 余额显示「—」即可。
 */
export function useAppShell() {
  // useXxxApi() 必须在 setup 上下文里取，不能挪进下面的 async 函数体
  // （那时 useNuxtApp() 已不可用，见 useApi.ts 的注释）
  const productApi = useProductApi()
  const balanceApi = useBalanceApi()
  const notificationApi = useNotificationApi()
  const homeApi = useHomeApi()
  const globalApi = useGlobalApi()
  const authStore = useAuthStore()
  const regionLangStore = useRegionLangStore()
  const storeContext = useStoreContext()

  /** 顶级分类，按 sort 升序。侧边栏与首页「按分类浏览」用的是同一份 */
  const categories = useState<ConsumerCategoryItem[]>('shell-categories', () => [])
  /** 钱包余额，minor units；null = 未登录或没取到，顶栏显示「—」 */
  const balance = useState<number | null>('shell-balance', () => null)
  /** 钱包币种，默认 USD */
  const balanceCurrency = useState<string>('shell-balance-currency', () => 'USD')
  /** 搜索框未输入时展示的热门词 */
  const hotSearches = useState<string[]>('shell-hot-searches', () => [])
  /** 站内信未读数；0 = 无未读或未登录 */
  const notificationUnreadCount = useState<number>('shell-notification-unread-count', () => 0)

  async function fetchCategories() {
    try {
      const res = await productApi.listCategories()
      categories.value = (res.items ?? []).filter(c => !c.parentId).sort((a, b) => a.sort - b.sort)
    } catch {}
  }

  async function fetchBalance() {
    // 未登录不发这个请求 —— 它要 Authorization，没 token 只会换回一个 401
    if (!authStore.token) {
      balance.value = null
      return
    }
    try {
      const res = await balanceApi.getBalance()
      balance.value = Number(res.currentWallet?.balanceAmount ?? 0)
      balanceCurrency.value = res.currentWallet?.currency || 'USD'
    } catch {}
  }

  async function fetchHotSearches() {
    try {
      const res = await homeApi.getSearchSuggestions()
      if (res?.hotKeywords?.length) hotSearches.value = res.hotKeywords
    } catch {}
  }

  async function fetchRegions() {
    try {
      await regionLangStore.fetchAndInitRegions()
    } catch {}
  }

  async function fetchNotificationUnreadCount() {
    if (!authStore.token) {
      notificationUnreadCount.value = 0
      return
    }
    try {
      const res = await notificationApi.GetConsumerNotificationUnreadCount({})
      notificationUnreadCount.value = Number(res?.unreadCount || 0)
    } catch {
      notificationUnreadCount.value = 0
    }
  }

  /** 并发取，互不阻塞；单个失败不影响其余（各自已吞异常，这里再兜一层） */
  async function refreshAll() {
    if (!storeContext.isReady.value) return
    categories.value = []
    hotSearches.value = []
    await Promise.allSettled([
      fetchCategories(),
      fetchBalance(),
      fetchHotSearches(),
      fetchRegions(),
      fetchNotificationUnreadCount(),
    ])
  }

  return {
    categories,
    balance,
    balanceCurrency,
    hotSearches,
    notificationUnreadCount,
    fetchCategories,
    fetchBalance,
    fetchHotSearches,
    fetchRegions,
    fetchNotificationUnreadCount,
    refreshAll,
  }
}
