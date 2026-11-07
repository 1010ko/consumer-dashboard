import { formatMoney, toMajor } from '~/utils/money'
import { paymentResultStatus } from '~/utils/payment-result'

/**
 * 支付结果：状态从订单读（不信 query 里的状态），订单仍待付款时再按 paymentNo 查这笔支付是否已失败；
 * 待定态每 3 秒刷新一次直到终态。
 */
export function usePaymentResultPage() {
  const route = useRoute()
  const router = useRouter()
  const orderApi = useOrderApi()
  const authStore = useAuthStore()
  const storeContext = useStoreContext()
  const ads = useAdTracking()
  const storeName = computed(() => storeContext.storeName.value)
  const storeLogo = computed(() => storeContext.store.value?.branding.logoUrl || '')

  const isLoggedIn = computed(() => authStore.isLoggedIn)
  const orderNo = computed(() => (route.query.orderNo as string) || (route.query.orderId as string) || '')
  const paymentNo = computed(() => (route.query.paymentNo as string) || '')

  const orderDetail = ref<any>(null)
  const paymentStatus = ref('')
  const resultStatus = computed(() => paymentResultStatus(orderDetail.value?.brief?.status, paymentStatus.value))
  let pollTimer: ReturnType<typeof setInterval> | undefined
  let isDisposed = false

  function clearPollTimer() {
    if (pollTimer) {
      clearInterval(pollTimer)
      pollTimer = undefined
    }
  }

  const payAmountDisplay = computed(() => {
    const d = orderDetail.value
    if (d?.chargedAmount) {
      return formatMoney(d.chargedAmount, d.chargedCurrency || d.payCurrency || 'USD')
    }
    const curr = d?.payCurrency || d?.brief?.totalCurrency || 'USD'
    const minor = d?.payAmount || d?.brief?.totalAmount || 0
    return formatMoney(minor, curr)
  })

  // 投放像素（M1）：支付成功上报一次 Purchase（eventID 与服务端回传一致：purchase_{orderNo}；同单只报一次）
  function trackPurchase() {
    if (import.meta.server || resultStatus.value !== 'success' || !orderNo.value) return
    const key = `fl_px_purchase_${orderNo.value}`
    try {
      if (localStorage.getItem(key)) return
      localStorage.setItem(key, '1')
    } catch {}
    const d = orderDetail.value
    const curr = d?.chargedCurrency || d?.payCurrency || d?.brief?.totalCurrency || 'USD'
    const minor = d?.chargedAmount || d?.payAmount || d?.brief?.totalAmount || 0
    ads.ensurePixels().then(() => {
      ads.track('purchase', { eventId: `purchase_${orderNo.value}`, orderNo: orderNo.value, value: toMajor(minor, curr), currency: curr })
    })
  }

  async function fetchOrderDetail() {
    if (isDisposed || !orderNo.value) return
    try {
      orderDetail.value = await orderApi.getOrderDetail(orderNo.value)
      if (paymentNo.value && paymentResultStatus(orderDetail.value?.brief?.status) === 'pending') {
        paymentStatus.value = (await orderApi.queryPaymentStatus(paymentNo.value)).status || ''
      }
      trackPurchase()
      if (resultStatus.value !== 'pending') {
        clearPollTimer()
      }
    } catch {}
  }

  function handleRetryPay() {
    if (orderNo.value) {
      router.replace(storeContext.path(`/payment-processing?orderNo=${encodeURIComponent(orderNo.value)}`))
    } else {
      router.replace(storeContext.path('/products'))
    }
  }

  onMounted(async () => {
    await fetchOrderDetail()
    if (isDisposed) return
    if (orderNo.value && resultStatus.value === 'pending') {
      clearPollTimer()
      pollTimer = setInterval(fetchOrderDetail, 3000)
    }
  })

  onUnmounted(() => {
    isDisposed = true
    clearPollTimer()
  })

  return reactive({ storeName, storeLogo, orderNo, orderDetail, resultStatus, payAmountDisplay, handleRetryPay, isLoggedIn })
}

export type PaymentResultPageVM = ReturnType<typeof usePaymentResultPage>
