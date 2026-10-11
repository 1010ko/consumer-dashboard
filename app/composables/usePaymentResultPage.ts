import { formatMoney } from '~/utils/money'
import { paymentResultStatus } from '~/utils/payment-result'

/** 支付结果：状态只从订单读（不信 query），待定态每 3 秒刷新一次直到终态。 */
export function usePaymentResultPage() {
  const route = useRoute()
  const router = useRouter()
  const orderApi = useOrderApi()
  const storeContext = useStoreContext()
  const storeName = computed(() => storeContext.storeName.value)
  const storeLogo = computed(() => storeContext.store.value?.branding.logoUrl || '')

  const orderNo = computed(() => (route.query.orderNo as string) || (route.query.orderId as string) || '')

  const orderDetail = ref<any>(null)
  const resultStatus = computed(() => paymentResultStatus(orderDetail.value?.brief?.status))
  let pollTimer: ReturnType<typeof setInterval> | undefined

  const payAmountDisplay = computed(() => {
    const curr = orderDetail.value?.payCurrency || orderDetail.value?.brief?.totalCurrency || 'USD'
    const minor = orderDetail.value?.payAmount || orderDetail.value?.brief?.totalAmount || 0
    return formatMoney(minor, curr)
  })

  async function fetchOrderDetail() {
    if (!orderNo.value) return
    try {
      orderDetail.value = await orderApi.getOrderDetail(orderNo.value)
      if (resultStatus.value !== 'pending' && pollTimer) {
        clearInterval(pollTimer)
        pollTimer = undefined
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
    if (orderNo.value && resultStatus.value === 'pending') {
      pollTimer = setInterval(fetchOrderDetail, 3000)
    }
  })

  onUnmounted(() => {
    if (pollTimer) clearInterval(pollTimer)
  })

  return reactive({ storeName, storeLogo, orderNo, orderDetail, resultStatus, payAmountDisplay, handleRetryPay })
}

export type PaymentResultPageVM = ReturnType<typeof usePaymentResultPage>
