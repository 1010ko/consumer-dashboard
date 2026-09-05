import type { ConsumerCategoryItem } from '~/generated/api/consumer_bff.pb'

/**
 * 页面外壳（顶栏 + 侧边栏）共用的数据：分类导航、钱包余额、热搜词。
 *
 * 这三样每个页面都要渲染，此前却分散在各组件的 onMounted 里各拉各的 —— 后果有两个：
 *   ① **分类被拉了两次**：侧边栏存 `global-categories`、首页另存 `home-categories`，
 *      同一个接口打两遍；
 *   ② 全都发生在浏览器端，SSR 出去的 HTML 里这些位置是空的，进来先渲染一版空壳
 *      再被数据顶掉。
 *
 * 收到这里由 layouts/default.vue 在**服务端**取一次，三个组件共享同一份 useState
 * （值随 payload 带给客户端，hydration 后不重复请求）。
 *
 * 各 fetch 都自己吞异常：外壳数据取不到不该拖垮整页，退化成空列表 / 余额显示「—」即可。
 */
export function useAppShell() {
  // useXxxApi() 必须在 setup 上下文里取，不能挪进下面的 async 函数体
  // （那时 useNuxtApp() 已不可用，见 useApi.ts 的注释）
  const productApi = useProductApi()
  const balanceApi = useBalanceApi()
  const homeApi = useHomeApi()
  const authStore = useAuthStore()

  /** 顶级分类，按 sort 升序。侧边栏与首页「按分类浏览」用的是同一份 */
  const categories = useState<ConsumerCategoryItem[]>('shell-categories', () => [])
  /** 钱包余额，minor units；null = 未登录或没取到，顶栏显示「—」 */
  const balance = useState<number | null>('shell-balance', () => null)
  /** 搜索框未输入时展示的热门词 */
  const hotSearches = useState<string[]>('shell-hot-searches', () => [])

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
      balance.value = Number(res.balanceAmount || 0)
    } catch {}
  }

  async function fetchHotSearches() {
    try {
      const res = await homeApi.getSearchSuggestions()
      if (res?.hotKeywords?.length) hotSearches.value = res.hotKeywords
    } catch {}
  }

  /** 三个并发取，互不阻塞；单个失败不影响其余（各自已吞异常，这里再兜一层） */
  async function refreshAll() {
    await Promise.allSettled([fetchCategories(), fetchBalance(), fetchHotSearches()])
  }

  return { categories, balance, hotSearches, fetchCategories, fetchBalance, fetchHotSearches, refreshAll }
}
