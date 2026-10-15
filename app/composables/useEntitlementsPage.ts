import type { EntitlementItem, EntitlementTab } from '~/composables/useEntitlementApi'
import { formatMoney } from '~/utils/money'

const TABS: EntitlementTab[] = ['unused', 'in_use', 'delivered', 'expired']
const PAGE_SIZE = 20

/**
 * 使用管理（X3）：本商城的企业发放权益，按「可使用 / 使用中 / 已完成 / 已过期」分页签；页头放兑换码
 * 输入框（原个人中心「兑换管理」迁来）。状态以后端展示态为准，交付失败的权益仍在「可使用」（可重试）。
 */
export function useEntitlementsPage() {
  const { t } = useI18n()
  const route = useRoute()
  const router = useRouter()
  const toast = useToast()
  const storeContext = useStoreContext()
  const entitlementApi = useEntitlementApi()

  const initialTab = route.query.tab as EntitlementTab
  const activeTab = ref<EntitlementTab>(TABS.includes(initialTab) ? initialTab : 'unused')
  const items = ref<EntitlementItem[]>([])
  const total = ref(0)
  const page = ref(1)
  const loading = ref(true)
  const loadingMore = ref(false)
  const error = ref('')
  const usageEnabled = ref(true)

  const redeemCode = ref((route.query.code as string) || '')
  const redeemSubmitting = ref(false)

  const tabs = computed(() => TABS.map(key => ({ key, label: t(`entitlements.tab.${key}`) })))
  const hasMore = computed(() => items.value.length < total.value)

  async function load(reset = true) {
    if (reset) {
      loading.value = true
      page.value = 1
    } else {
      loadingMore.value = true
    }
    error.value = ''
    try {
      const res = await entitlementApi.listMyEntitlements({ status: activeTab.value, page: page.value, pageSize: PAGE_SIZE })
      const batch = res.items || []
      items.value = reset ? batch : [...items.value, ...batch]
      total.value = Number(res.total || 0)
      usageEnabled.value = res.usageEnabled !== false
    } catch (err: any) {
      if (reset) items.value = []
      error.value = err?.message || t('common.networkError')
    } finally {
      loading.value = false
      loadingMore.value = false
    }
  }

  function loadMore() {
    if (!hasMore.value || loadingMore.value) return
    page.value += 1
    load(false)
  }

  function switchTab(key: EntitlementTab) {
    if (activeTab.value === key) return
    activeTab.value = key
    router.replace({ query: { ...route.query, tab: key } })
    load()
  }

  function valueText(item: EntitlementItem) {
    return Number(item.displayPrice) > 0 ? formatMoney(item.displayPrice, item.currency || 'USD') : ''
  }

  function detailPath(item: EntitlementItem) {
    return storeContext.path(`/entitlements/${item.id}`)
  }

  async function submitRedeem() {
    const code = redeemCode.value.trim()
    if (!code || redeemSubmitting.value) return
    redeemSubmitting.value = true
    try {
      const res = await entitlementApi.redeemCode(code)
      toast.add({ title: t('redeem.success'), color: 'success', icon: 'i-lucide-circle-check' })
      redeemCode.value = ''
      await navigateTo(storeContext.path(`/entitlements/${res.entitlementId}`))
    } catch (err: any) {
      toast.add({ title: t('redeem.failed'), description: err?.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
    } finally {
      redeemSubmitting.value = false
    }
  }

  onMounted(() => load())

  return reactive({
    tabs, activeTab, items, total, loading, loadingMore, error, hasMore, usageEnabled,
    redeemCode, redeemSubmitting, switchTab, load, loadMore, valueText, detailPath, submitRedeem,
  })
}

export type EntitlementsPageVM = ReturnType<typeof useEntitlementsPage>
