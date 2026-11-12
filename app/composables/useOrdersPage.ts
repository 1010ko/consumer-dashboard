import type { ProductCard as ProductCardModel } from '~/generated/v1/consumer_bff.pb'
import { formatDateTime } from '~/utils/money'

/** 我的订单：本商城订单列表（页签 / 关键词 / 排序在前端过滤）、取消订单、再次购买、常购商品。 */
export function useOrdersPage() {
  const { t } = useI18n()
  const orderApi = useOrderApi()
  const productApi = useProductApi()
  const route = useRoute()
  const toast = useToast()
  const storeContext = useStoreContext()
  const authStore = useAuthStore()
  const authModal = useAuthModal()

  const isLoggedIn = computed(() => authStore.isLoggedIn)

  const activeTab = ref((route.query.tab as string) || (route.query.status as string) || 'all')
  const searchQuery = ref('')
  const sortAsc = ref(false)
  const orders = ref<any[]>([])
  const frequentProducts = ref<ProductCardModel[]>([])
  const loading = ref(true)

  // Modals
  const showRebuyModal = ref(false)
  const activeOrderForRebuy = ref<any>(null)

  const tabs = computed(() => [
    { key: 'all', label: t('orders.tabAll') },
    { key: 'pending_payment', label: t('orders.tabPending') },
    { key: 'paid', label: t('orders.tabPaid') },
    { key: 'completed', label: t('orders.tabCompleted') },
    { key: 'cancelled', label: t('orders.tabCancelled') },
  ])

  function switchTab(key: string) {
    activeTab.value = key
  }

  function getTabCount(key: string): number {
    if (key === 'all') return orders.value.length
    if (key === 'pending_payment')
      return orders.value.filter(o => o.status === 'pending_payment' || o.status === 'wait_pay').length
    if (key === 'paid')
      return orders.value.filter(o => o.status === 'paid' || o.status === 'delivered' || o.status === 'shipped').length
    if (key === 'completed') return orders.value.filter(o => o.status === 'completed').length
    if (key === 'cancelled') return orders.value.filter(o => o.status === 'cancelled').length
    return 0
  }

  const filteredOrders = computed(() => {
    let list = orders.value

    // Tab filter
    if (activeTab.value !== 'all') {
      if (activeTab.value === 'pending_payment') {
        list = list.filter(o => o.status === 'pending_payment' || o.status === 'wait_pay')
      } else if (activeTab.value === 'paid') {
        list = list.filter(o => o.status === 'paid' || o.status === 'delivered' || o.status === 'shipped')
      } else {
        list = list.filter(o => o.status === activeTab.value)
      }
    }

    // Keyword search
    if (searchQuery.value) {
      const q = searchQuery.value.toLowerCase()
      list = list.filter(o =>
        o.orderNo.toLowerCase().includes(q)
        || o.items.some((it: any) => it.name.toLowerCase().includes(q)),
      )
    }

    // Sorting
    return list.slice().sort((a, b) => {
      const timeA = new Date(a.createdAt).getTime()
      const timeB = new Date(b.createdAt).getTime()
      return sortAsc.value ? timeA - timeB : timeB - timeA
    })
  })

  function getStatusBadgeClass(status: string) {
    switch (status) {
      case 'pending_payment':
      case 'wait_pay':
      case 'refunding':
      case 'dispute':
        return 'badge--yellow'
      case 'paid':
      case 'delivered':
      case 'shipped':
      case 'processing':
        return 'badge--violet'
      case 'completed':
        return 'badge--green'
      case 'failed':
        return 'badge--red'
      default:
        return 'badge--neutral'
    }
  }

  function getStatusText(status: string) {
    switch (status) {
      case 'pending_payment':
      case 'wait_pay':
        return t('orders.statusPendingPayment')
      case 'paid':
        return t('orders.statusPaid')
      case 'delivered':
      case 'shipped':
        return t('orders.statusDelivered')
      case 'completed':
        return t('orders.statusCompleted')
      case 'dispute':
        return t('orders.statusDispute')
      case 'cancelled':
        return t('orders.statusCancelled')
      case 'refunding':
        return t('afterSale.statusRefunding')
      case 'refunded':
        return t('afterSale.statusRefunded')
      default:
        return status
    }
  }

  function goDetail(order: any) {
    navigateTo(storeContext.path(`/order-detail/${order.orderId || order.orderNo}`))
  }

  function isOrderPaid(status?: string | null): boolean {
    if (!status) return false
    const s = status.toLowerCase()
    // 仅用于售后入口：已退款 / 退款中的单不能再申请售后
    return !['pending_payment', 'wait_pay', 'cancelled', 'refunded', 'refunding'].includes(s)
  }

  function goAfterSale(order: any) {
    const oId = order.orderId || order.orderNo
    const target = storeContext.path(`/after-sale?afterSaleOrderId=${oId}`)
    if (!authStore.isLoggedIn) {
      authModal.openRegister({ redirect: target })
      return
    }
    navigateTo({ path: storeContext.path('/after-sale'), query: { afterSaleOrderId: oId } })
  }

  function goCustomerService() {
    navigateTo(storeContext.path('/customer-service'))
  }

  async function cancelOrder(order: any) {
    if (!confirm(t('orders.confirmCancelPrompt'))) return
    try {
      await orderApi.cancelOrder(order.orderId || order.orderNo)
      order.status = 'cancelled'
      toast.add({ title: t('orders.orderCancelledToast'), color: 'neutral', icon: 'i-lucide-circle-check' })
    } catch (err: any) {
      toast.add({ title: err.message || t('common.networkError'), color: 'error' })
    }
  }

  function openRebuyModal(order: any) {
    activeOrderForRebuy.value = order
    showRebuyModal.value = true
  }

  /**
   * 订单只带平台商品标识，没有本商城的 storeProductId / storeSkuId，无法安全地直接重下：
   * 提示后带用户回本商城商品列表重新选。
   */
  function confirmRebuy() {
    showRebuyModal.value = false
    toast.add({ title: t('storeContext.features.rebuyUnavailable'), color: 'warning', icon: 'i-lucide-triangle-alert' })
    navigateTo(storeContext.path('/products'))
  }

  function isValidityUrgent(value: string): boolean {
    const deadline = new Date(value).getTime()
    return Number.isFinite(deadline) && deadline - Date.now() <= 24 * 60 * 60 * 1000
  }

  async function fetchOrders() {
    loading.value = true
    try {
      if (!authStore.isLoggedIn) {
        await authStore.ensureGuestToken(storeContext.currentSlug.value)
      }
      const res = await orderApi.listOrders({ page: 1, pageSize: 50 })
      if (res.items) {
        // Amounts are kept in minor units (cents) and formatted via formatMoney.
        orders.value = res.items.map((o: any) => ({
          orderId: o.orderId,
          orderNo: o.orderNo,
          status: o.status,
          actions: o.actions || [],
          createdAt: o.createdAt,
          usageValidUntil: o.usageValidUntil,
          totalAmount: Number(o.totalAmount || 0),
          totalCurrency: o.totalCurrency || 'USD',
          items: [
            {
              name: o.productName || t('common.details'),
              spec: o.skuSpec || t('common.standardSpec'),
              price: Number(o.totalAmount || 0),
              quantity: o.quantity || 1,
              image: o.productImage,
            },
          ],
          timeline: [
            { label: t('orders.timelineCreate'), time: formatDateTime(o.createdAt) },
            { label: getStatusText(o.status), time: t('orders.timelineProcessing'), current: true },
          ],
        }))
      } else {
        orders.value = []
      }
    } catch {
      orders.value = []
    } finally {
      loading.value = false
    }
  }

  async function fetchFrequentProducts() {
    try {
      const res = await productApi.listProducts({ page: 1, pageSize: 6 })
      frequentProducts.value = res.items ?? []
    } catch {
      frequentProducts.value = []
    }
  }

  onMounted(async () => {
    await Promise.all([fetchOrders(), fetchFrequentProducts()])
    const afterSaleTarget = route.query.afterSaleOrderId as string
    if (afterSaleTarget) {
      navigateTo({ path: storeContext.path('/after-sale'), query: { afterSaleOrderId: afterSaleTarget } })
    }
  })

  return reactive({
    activeTab, searchQuery, sortAsc, orders, frequentProducts, loading, showRebuyModal, activeOrderForRebuy,
    tabs, filteredOrders, switchTab, getTabCount, getStatusBadgeClass, getStatusText,
    goDetail, goAfterSale, goCustomerService, cancelOrder, openRebuyModal, confirmRebuy, isValidityUrgent,
    isLoggedIn, isOrderPaid,
  })
}

export type OrdersPageVM = ReturnType<typeof useOrdersPage>
