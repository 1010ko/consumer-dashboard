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
  // OKPay 拒收带 & 的回跳地址，回到这里时只带 paymentNo：凭支付单反查订单号（resolveOrderNo）
  const resolvedOrderNo = ref('')
  const orderNo = computed(() => (route.query.orderNo as string) || (route.query.orderId as string) || resolvedOrderNo.value)
  const paymentNo = computed(() => (route.query.paymentNo as string) || '')

  const orderDetail = ref<any>(null)
  const paymentStatus = ref('')
  const paymentInfo = ref<any>(null)
  const resultStatus = computed(() => paymentResultStatus(orderDetail.value?.brief?.status, paymentStatus.value))
  let pollTimer: ReturnType<typeof setInterval> | undefined
  let isDisposed = false

  function clearPollTimer() {
    if (pollTimer) {
      clearInterval(pollTimer)
      pollTimer = undefined
    }
  }

  const campaignDiscountMinor = computed(() => {
    const d = orderDetail.value
    if (d?.payCampaignDiscountAmount) {
      return Number(d.payCampaignDiscountAmount)
    }
    if (paymentInfo.value?.discountAmount) {
      return Number(paymentInfo.value.discountAmount)
    }
    return 0
  })

  const campaignDiscountCurrency = computed(() => {
    return orderDetail.value?.chargedCurrency
      || paymentInfo.value?.currency
      || orderDetail.value?.payCurrency
      || orderDetail.value?.brief?.totalCurrency
      || 'USD'
  })

  const payAmountDisplay = computed(() => {
    const d = orderDetail.value
    if (d?.chargedAmount) {
      return formatMoney(d.chargedAmount, d.chargedCurrency || d.payCurrency || 'USD')
    }
    if (paymentInfo.value?.chargedAmount) {
      return formatMoney(paymentInfo.value.chargedAmount, paymentInfo.value.currency || 'USD')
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
    // 金额口径与服务端回传 / 投放概览 GMV 一致：扣券后应付（商品币），不含支付手续费、不按支付币折算
    const d = orderDetail.value
    const curr = d?.brief?.totalCurrency || 'USD'
    const minor = d?.brief?.totalAmount || 0
    ads.ensurePixels().then(() => {
      ads.track('purchase', { eventId: `purchase_${orderNo.value}`, orderNo: orderNo.value, value: toMajor(minor, curr), currency: curr })
    })
  }

  async function resolveOrderNo() {
    if (orderNo.value || !paymentNo.value) return
    try {
      resolvedOrderNo.value = (await orderApi.queryPaymentStatus(paymentNo.value)).orderNo || ''
    } catch {}
  }

  async function fetchOrderDetail() {
    if (isDisposed || !orderNo.value) return
    try {
      orderDetail.value = await orderApi.getOrderDetail(orderNo.value)
      if (paymentNo.value) {
        try {
          const pInfo = await orderApi.queryPaymentStatus(paymentNo.value)
          paymentInfo.value = pInfo
          if (paymentResultStatus(orderDetail.value?.brief?.status) === 'pending') {
            paymentStatus.value = pInfo.status || ''
          }
        } catch {}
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
    await resolveOrderNo()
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

  return reactive({
    storeName, storeLogo, orderNo, orderDetail, paymentInfo, resultStatus,
    payAmountDisplay, campaignDiscountMinor, campaignDiscountCurrency,
    handleRetryPay, isLoggedIn,
  })
}

export type PaymentResultPageVM = ReturnType<typeof usePaymentResultPage>
