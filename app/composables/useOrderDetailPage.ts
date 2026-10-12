import type {
  CardSecretItem,
  ConsumerOrderItem,
  ConsumerPayMethodItem,
  InitiatePaymentReply,
  OrderDetailReply,
} from '~/generated/api/consumer_bff.pb'
import { formatDateTime } from '~/utils/money'
import { paymentResultPath } from '~/utils/payment-result'

interface ItemCardSecretData {
  cards: CardSecretItem[]
  deliveryForm?: string
  kind?: string
  elementValues?: string
  viewStatus?: string
  masked?: boolean
}

/** 订单详情：状态与进度、商品与交付物（卡密 / 直充 / 兑换链接）、待付款订单换方式支付、取消、售后入口。 */
export function useOrderDetailPage() {
  const { t } = useI18n()
  const route = useRoute()
  const orderApi = useOrderApi()
  const toast = useToast()
  const storeContext = useStoreContext()

  const orderId = computed(() => route.params.id as string)

  const orderDetail = ref<OrderDetailReply | null>(null)
  const loading = ref(true)
  const paymentMethods = ref<ConsumerPayMethodItem[]>([])
  const selectedPayment = ref('')
  const showPayPasswordModal = ref(false)
  const payPassword = ref('')
  const paying = ref(false)
  const currentMethod = computed(() =>
    paymentMethods.value.find(method => method.methodCode === selectedPayment.value),
  )

  watch(payPassword, (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 6)
    if (digits !== value) payPassword.value = digits
  })

  // 卡密与交付详情逻辑
  const itemCardSecrets = ref<Record<string, ItemCardSecretData>>({})
  const cardLoading = ref<Record<string, boolean>>({})
  const secretDialogOpen = ref(false)
  const activeSecretItem = ref<ConsumerOrderItem | null>(null)

  function getCachedSecretKey(oId: string, itemId: string) {
    return `card_secrets_${oId}_${itemId || 'single'}`
  }

  const currentSecretData = computed<ItemCardSecretData | null>(() => {
    if (!activeSecretItem.value) return null
    return itemCardSecrets.value[activeSecretItem.value.itemId] || null
  })

  const currentCards = computed<CardSecretItem[]>(() => currentSecretData.value?.cards || [])

  const secretRevealed = computed(() => !!currentSecretData.value && currentCards.value.length > 0)
  const secretMaskedTip = computed(() => t('orderDetail.cardSecretMaskedTip'))

  function secretItemTitle(index: number) {
    return t('orderDetail.cardSecretItemTitle', { index })
  }

  function safeRedeemHref(value: string) {
    try {
      const url = new URL(value)
      return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : ''
    } catch {
      return ''
    }
  }

  // 解析要素快照 JSON
  function parseElementValues(rawJson?: string): Record<string, any> {
    if (!rawJson) return {}
    try {
      const parsed = JSON.parse(rawJson)
      if (typeof parsed === 'object' && parsed !== null) return parsed
    } catch {}
    return {}
  }

  // 判断特定 item 是否为直充（非卡密，无凭证）
  function isTopupDeliverable(item?: ConsumerOrderItem | null): boolean {
    if (!item) return false
    const cached = itemCardSecrets.value[item.itemId]
    if (cached) {
      if (cached.deliveryForm === 'TOPUP' || cached.kind === 'topup' || cached.kind === 'DIRECT') return true
      if (cached.deliveryForm && ['KEY_SINGLE', 'KEY_PAIR', 'REDEEM_URL'].includes(cached.deliveryForm)) return false
    }
    const anyItem = item as any
    if (anyItem.deliveryForm === 'TOPUP' || anyItem.kind === 'topup' || anyItem.kind === 'DIRECT') return true
    if (anyItem.deliveryForm && ['KEY_SINGLE', 'KEY_PAIR', 'REDEEM_URL'].includes(anyItem.deliveryForm)) return false
    // cardSecretViewStatus 为空串 = 非发码型商品（直充等）；只在没有任何缓存数据时才以此为 fallback
    if (!cached && item.cardSecretViewStatus === '') return true
    return false
  }

  // 判断特定 item 是否为兑换链接
  function isRedeemUrlDeliverable(item?: ConsumerOrderItem | null): boolean {
    if (!item) return false
    const cached = itemCardSecrets.value[item.itemId]
    if (cached?.deliveryForm === 'REDEEM_URL') return true
    return (item as any).deliveryForm === 'REDEEM_URL'
  }

  // 当前激活 item 是否为直充
  const isCurrentTopup = computed(() => {
    if (!activeSecretItem.value) return false
    if (currentSecretData.value) {
      if (currentSecretData.value.deliveryForm === 'TOPUP' || currentSecretData.value.kind === 'topup' || currentSecretData.value.kind === 'DIRECT') {
        return true
      }
      if (
        currentCards.value.length === 0
        && !currentSecretData.value.cards?.length
        && !['KEY_SINGLE', 'KEY_PAIR', 'REDEEM_URL'].includes(currentSecretData.value.deliveryForm || '')
      ) {
        return true
      }
    }
    return isTopupDeliverable(activeSecretItem.value)
  })

  // 当前激活 item 是否为兑换链接
  const isCurrentRedeemUrl = computed(() => {
    if (!activeSecretItem.value) return false
    return currentSecretData.value?.deliveryForm === 'REDEEM_URL' || isRedeemUrlDeliverable(activeSecretItem.value)
  })

  // 获取当前直充要素对象
  const currentTopupElements = computed(() => {
    const raw = currentSecretData.value?.elementValues || activeSecretItem.value?.elementValues || ''
    return parseElementValues(raw)
  })

  // 是否展示交付按钮
  function shouldShowDeliverableButton(item: ConsumerOrderItem): boolean {
    if (item.cardSecretViewStatus) return true
    const status = (orderDetail.value?.brief?.status || '').toLowerCase()
    return ['paid', 'completed', 'completed_abnormal', 'pending_complete'].includes(status)
  }

  function getDeliverableButtonText(item: ConsumerOrderItem): string {
    return isTopupDeliverable(item) ? t('orderDetail.viewDeliveryDetail') : t('orderDetail.viewCardSecret')
  }

  function getDeliverableIcon(item: ConsumerOrderItem): string {
    return isTopupDeliverable(item) ? 'i-lucide-package-check' : 'i-lucide-key-round'
  }

  function openUrlInNewTab(url: string) {
    if (!url) return
    if (import.meta.client) {
      window.open(url, '_blank')
    }
  }

  // Items to render: API items, or a single synthetic row built from the brief
  const displayItems = computed<ConsumerOrderItem[]>(() => {
    const d = orderDetail.value
    if (!d?.brief) return []
    if (d.items && d.items.length > 0) return d.items
    return [
      {
        itemId: '',
        cardSecretViewStatus: '',
        productId: '',
        productName: d.brief.productName,
        skuId: '',
        skuName: d.brief.skuSpec,
        qty: d.brief.quantity,
        unitPrice: d.brief.totalAmount,
        currency: d.brief.totalCurrency,
        elementValues: '',
        deliveryForm: '',
      },
    ]
  })

  const discountMinor = computed(() =>
    Number(orderDetail.value?.couponDiscountAmount || orderDetail.value?.discountAmount || 0),
  )
  // brief.totalAmount 是订单总额（已扣券后的应付）；商品总额 = 应付 + 券抵扣
  const payableMinor = computed(() => Number(orderDetail.value?.brief?.totalAmount || 0))
  const productTotalMinor = computed(() => payableMinor.value + discountMinor.value)
  const showPaidRow = computed(() => {
    const d = orderDetail.value
    return !!d?.payAmount && !!d.payCurrency && d.payCurrency !== d.brief?.totalCurrency
  })

  const statusDesc = computed(() => {
    if (!orderDetail.value?.brief) return ''
    if (orderDetail.value.fulfillmentStatus === 'pending_complete') return t('orderDetail.awaitingExpiryDesc')
    const s = orderDetail.value.brief.status
    const map: Record<string, string> = {
      wait_pay: t('orderDetail.waitPayDesc'),
      paid: t('orderDetail.paidDesc'),
      completed: t('orderDetail.completedDesc'),
      cancelled: t('orderDetail.cancelledDesc'),
      refunding: t('orderDetail.refundingDesc'),
      refunded: t('orderDetail.refundedDesc'),
    }
    return map[s] || t('orderDetail.processingDesc')
  })

  const statusTextMap = computed<Record<string, string>>(() => ({
    wait_pay: t('orders.statusPendingPayment'),
    paid: t('orders.statusPaid'),
    completed: t('orders.statusCompleted'),
    cancelled: t('orders.statusCancelled'),
    refunding: t('afterSale.statusRefunding'),
    refunded: t('afterSale.statusRefunded'),
  }))

  const statusText = computed(() => {
    const s = orderDetail.value?.brief?.status || ''
    return statusTextMap.value[s] || s
  })

  const statusBadgeClass = computed(() => {
    const s = orderDetail.value?.brief?.status || ''
    const map: Record<string, string> = {
      wait_pay: 'badge--yellow',
      paid: 'badge--violet',
      processing: 'badge--violet',
      completed: 'badge--green',
      refunding: 'badge--yellow',
      refunded: 'badge--neutral',
      cancelled: 'badge--neutral',
      failed: 'badge--red',
    }
    return map[s] || 'badge--neutral'
  })

  const statusIcon = computed(() => {
    const s = orderDetail.value?.brief?.status || ''
    const map: Record<string, string> = {
      wait_pay: 'i-lucide-timer',
      paid: 'i-lucide-package',
      completed: 'i-lucide-circle-check',
      cancelled: 'i-lucide-circle-x',
      refunding: 'i-lucide-rotate-ccw',
      refunded: 'i-lucide-undo-2',
      failed: 'i-lucide-circle-alert',
    }
    return map[s] || 'i-lucide-receipt-text'
  })

  /**
   * 履约是否已经发出货。
   *
   * 订单状态与履约状态是**两条独立状态机**：发货只推进 fulfillment_status
   * （pending_confirmation → assigned → shipped），而 order_status 一路停在 paid，
   * 要等商品使用有效期结束才变 completed。
   */
  const isFulfilled = computed(() => {
    const f = orderDetail.value?.fulfillmentStatus || ''
    return ['shipped', 'delivered', 'pending_complete', 'fulfilled', 'completed'].includes(f)
  })

  // Wait-pay countdown (based on payExpireAt)
  const now = ref(Date.now())
  let countdownTimer: ReturnType<typeof setInterval> | undefined
  const countdown = computed(() => {
    const exp = orderDetail.value?.payExpireAt
    if (!exp) return ''
    const end = new Date(exp).getTime()
    if (Number.isNaN(end)) return ''
    const total = Math.max(0, Math.floor((end - now.value) / 1000))
    const h = Math.floor(total / 3600)
    const m = Math.floor((total % 3600) / 60)
    const sec = total % 60
    const p = (n: number) => String(n).padStart(2, '0')
    return h > 0 ? `${p(h)}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`
  })

  const isValidityUrgent = computed(() => {
    const value = orderDetail.value?.usageValidUntil
    if (!value) return false
    const deadline = new Date(value).getTime()
    return Number.isFinite(deadline) && deadline - now.value <= 24 * 60 * 60 * 1000
  })

  const hasActiveAfterSale = computed(() =>
    ['pending', 'approved', 'refunding'].includes(orderDetail.value?.afterSale?.status || ''),
  )

  // 能否申请售后以服务端下发的动作为准（已付款待确认完成、已完成都可申请），没有处理中的售后才显示入口
  const canApplyAfterSale = computed(() =>
    !!orderDetail.value?.brief?.actions?.includes('after_sale')
    && !hasActiveAfterSale.value
    && !orderDetail.value?.afterSaleUnavailable,
  )

  function afterSaleStatusText(status: string) {
    const map: Record<string, string> = {
      pending: t('afterSale.asPending'),
      approved: t('afterSale.asApproved'),
      rejected: t('afterSale.asRejected'),
      refunding: t('afterSale.asRefunding'),
      refunded: t('afterSale.asRefunded'),
    }
    return map[status] || status
  }

  function afterSaleBadgeClass(status: string) {
    const map: Record<string, string> = {
      pending: 'badge--yellow',
      approved: 'badge--green',
      rejected: 'badge--red',
      refunding: 'badge--violet',
      refunded: 'badge--green',
    }
    return map[status] || 'badge--neutral'
  }

  const timelineSteps = computed(() => {
    if (!orderDetail.value?.brief) return []
    const brief = orderDetail.value.brief
    const s = brief.status
    const paid = ['paid', 'completed'].includes(s)
    return [
      {
        label: t('orderDetail.stepSubmit'),
        time: formatDateTime(brief.createdAt),
        state: 'completed',
      },
      {
        label: t('orderDetail.stepPayConfirm'),
        time: orderDetail.value.payExpireAt ? formatDateTime(orderDetail.value.payExpireAt) : '',
        state: s === 'wait_pay' ? 'active' : 'completed',
      },
      // 已发货 = 这一步完成；已付款但还没发货 = 进行中；没付款 = 还没轮到
      {
        label: t('orderDetail.stepFulfillment'),
        time: '',
        state: isFulfilled.value ? 'completed' : paid ? 'active' : '',
      },
      // 「已完成」仍以订单状态为准：卡密发出之后还有使用有效期，不能一发货就当整单结束
      {
        label: t('orderDetail.stepCompleted'),
        time: '',
        state: s === 'completed' ? 'completed' : isFulfilled.value ? 'active' : '',
      },
    ]
  })

  const isWaitPay = computed(() => {
    const s = (orderDetail.value?.brief?.status || '').toLowerCase()
    return ['wait_pay', 'unpaid', 'created', 'pending'].includes(s)
  })

  const isCompleted = computed(() => {
    const s = (orderDetail.value?.brief?.status || '').toLowerCase()
    return ['completed', 'completed_abnormal'].includes(s)
  })

  async function fetchOrderDetail() {
    loading.value = true
    try {
      orderDetail.value = await orderApi.getOrderDetail(orderId.value)
      await fetchPaymentMethods()
    } catch (err: any) {
      toast.add({ title: err.message || t('orderDetail.fetchDetailFailed'), color: 'error' })
    } finally {
      loading.value = false
    }
  }

  async function openSecretDialog(item: ConsumerOrderItem) {
    activeSecretItem.value = item
    const oId = orderDetail.value?.brief?.orderId || orderId.value
    const key = getCachedSecretKey(oId, item.itemId)

    // 内存中没有就从 localStorage 恢复（已查看过的交付物不会因刷新而丢失）
    if (!itemCardSecrets.value[item.itemId] && import.meta.client) {
      try {
        const cached = localStorage.getItem(key)
        if (cached) {
          const parsed = JSON.parse(cached)
          if (parsed) itemCardSecrets.value[item.itemId] = parsed
        }
      } catch {
        // ignore
      }
    }

    secretDialogOpen.value = true

    // 尚未拉取过，或为直充形态，自动静默拉取交付详情
    if (!itemCardSecrets.value[item.itemId] || isTopupDeliverable(item)) {
      await viewCardSecret(item.itemId)
    }
  }

  async function viewCardSecret(itemId: string) {
    if (cardLoading.value[itemId]) return
    cardLoading.value[itemId] = true
    try {
      const oId = orderDetail.value?.brief?.orderId || orderId.value
      const res = await orderApi.getCardSecret(oId, itemId)

      let cards: CardSecretItem[] = []
      if (res.cards && res.cards.length > 0) {
        cards = res.cards
      } else if (res.cardSecret) {
        cards = [{ cardNo: '', cardSecret: res.cardSecret, expiresAt: '' }]
      }

      const secretData: ItemCardSecretData = {
        cards,
        deliveryForm: res.deliveryForm,
        kind: res.kind,
        elementValues: res.elementValues,
        viewStatus: res.viewStatus,
        masked: res.masked,
      }

      itemCardSecrets.value[itemId] = secretData

      // 持久化到 localStorage，避免刷新后无法查看
      if (import.meta.client) {
        try {
          localStorage.setItem(getCachedSecretKey(oId, itemId), JSON.stringify(secretData))
        } catch {
          // ignore
        }
      }

      if (activeSecretItem.value && activeSecretItem.value.itemId === itemId) {
        activeSecretItem.value.cardSecretViewStatus = res.viewStatus || 'viewed'
      }
      const targetItem = orderDetail.value?.items?.find(i => i.itemId === itemId)
      if (targetItem) targetItem.cardSecretViewStatus = res.viewStatus || 'viewed'
    } catch (err: any) {
      toast.add({ title: err.message || t('orderDetail.getCardFailed'), color: 'error' })
    } finally {
      cardLoading.value[itemId] = false
    }
  }

  function copyAllCards() {
    if (!currentCards.value.length) return
    const lines = currentCards.value.map((c, idx) => {
      const prefix = currentCards.value.length > 1 ? `[${idx + 1}] ` : ''
      if (c.cardNo) {
        return `${prefix}${t('orderDetail.cardNoLabel')}: ${c.cardNo}  ${t('orderDetail.cardSecretKeyLabel')}: ${c.cardSecret}`
      }
      return `${prefix}${c.cardSecret}`
    })
    copyText(lines.join('\n'), t('orderDetail.allCardsCopied'))
  }

  /**
   * 复制到剪贴板。
   *
   * navigator.clipboard 只在安全上下文（HTTPS 或 localhost）里存在；http 下退回
   * execCommand('copy')。两条路都不通时才提示失败，且不谎称是网络问题。
   */
  async function copyText(text: string, customToastTitle?: string) {
    if (!text) return
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text)
      } else {
        const ta = document.createElement('textarea')
        ta.value = text
        // 放在视口外并只读，避免页面跳动与手机端弹出键盘
        ta.setAttribute('readonly', '')
        ta.style.position = 'fixed'
        ta.style.top = '-9999px'
        document.body.appendChild(ta)
        ta.select()
        const ok = document.execCommand('copy')
        document.body.removeChild(ta)
        if (!ok) throw new Error('execCommand copy failed')
      }
      toast.add({ title: customToastTitle || t('common.copied'), color: 'success', icon: 'i-lucide-circle-check' })
    } catch {
      toast.add({ title: t('common.copyFailed'), color: 'error' })
    }
  }

  async function handleCancelOrder() {
    if (!orderDetail.value?.brief) return
    try {
      await orderApi.cancelOrder(orderDetail.value.brief.orderId)
      toast.add({ title: t('orders.orderCancelledToast'), color: 'neutral' })
      await fetchOrderDetail()
    } catch (err: any) {
      toast.add({ title: err.message || t('orderDetail.cancelOrderFailed'), color: 'error' })
    }
  }

  async function fetchPaymentMethods() {
    if (!isWaitPay.value || !orderDetail.value) return
    try {
      const result = await orderApi.listPayMethods(orderDetail.value.region || 'US')
      paymentMethods.value = result.items || []
      const previous = orderDetail.value.paymentMethod
      selectedPayment.value
        = paymentMethods.value.find(method => method.methodCode.toLowerCase() === previous.toLowerCase())?.methodCode
          || paymentMethods.value[0]?.methodCode
          || ''
    } catch (err: any) {
      paymentMethods.value = []
      selectedPayment.value = ''
      toast.add({ title: err.message || t('orderDetail.noPayMethod'), color: 'error' })
    }
  }

  async function handlePayNow() {
    if (!orderDetail.value?.brief) return
    if (!currentMethod.value) {
      toast.add({ title: t('orderDetail.noPayMethod'), color: 'error' })
      return
    }
    if (currentMethod.value.requiresPaymentPassword) {
      payPassword.value = ''
      showPayPasswordModal.value = true
      return
    }
    await doInitiatePayment()
  }

  async function doInitiatePayment(paymentPassword = '') {
    if (!orderDetail.value?.brief || !currentMethod.value) return
    paying.value = true
    try {
      const orderNo = orderDetail.value.brief.orderNo
      const isOKPay = currentMethod.value.methodCode.toUpperCase() === 'OKPAY'
      const returnPath = isOKPay
        ? `/payment-processing?orderNo=${encodeURIComponent(orderNo)}`
        : paymentResultPath(orderNo)
      const request = {
        orderNo,
        methodCode: currentMethod.value.methodCode,
        countryCode: orderDetail.value.region || 'US',
        returnUrl: new URL(storeContext.path(returnPath), window.location.origin).toString(),
        paymentPassword,
      }
      let payInit: InitiatePaymentReply
      try {
        payInit = await orderApi.switchPayMethod(orderNo, request)
      } catch (err: any) {
        if (!['PAYMENT_ORDER_NOT_FOUND', 'PAY_STATUS_INVALID'].includes(err.reason)) throw err
        payInit = await orderApi.initiatePayment(orderNo, request)
      }
      if (isOKPay && payInit.clientActionType === 'redirect' && payInit.clientActionPayload) {
        window.location.assign(payInit.clientActionPayload)
        return
      }
      if (payInit.clientActionPayload) {
        window.open(payInit.clientActionPayload, '_blank')
        await navigateTo({
          path: storeContext.path('/payment-processing'),
          query: { orderNo, paymentNo: payInit.paymentNo || '' },
        })
      } else {
        await navigateTo(storeContext.path(paymentResultPath(orderNo)))
      }
    } catch (err: any) {
      toast.add({ title: err.message || t('orderDetail.payInitFailed'), color: 'error' })
    } finally {
      paying.value = false
    }
  }

  async function confirmPasswordPay() {
    if (payPassword.value.length !== 6) return
    await doInitiatePayment(payPassword.value)
  }

  /**
   * 订单只带平台商品标识，没有本商城的 storeProductId，无法安全地跳回商品页重下：
   * 提示后带用户回本商城商品列表重新选。
   */
  function handleBuyAgain() {
    toast.add({ title: t('storeContext.features.rebuyUnavailable'), color: 'warning', icon: 'i-lucide-triangle-alert' })
    navigateTo(storeContext.path('/products'))
  }

  function handleContactCS() {
    navigateTo(storeContext.path('/customer-service'))
  }

  function handleApplyAfterSale() {
    const oId = orderDetail.value?.brief?.orderId || orderDetail.value?.brief?.orderNo || ''
    navigateTo({ path: storeContext.path('/after-sale'), query: { afterSaleOrderId: oId } })
  }

  function openAfterSaleDetail() {
    const id = orderDetail.value?.afterSale?.id
    if (id) navigateTo(storeContext.path(`/after-sale/${id}`))
  }

  onMounted(() => {
    fetchOrderDetail()
    countdownTimer = setInterval(() => {
      now.value = Date.now()
    }, 1000)
  })

  onUnmounted(() => {
    if (countdownTimer) clearInterval(countdownTimer)
  })

  return reactive({
    orderDetail, loading, paymentMethods, selectedPayment, showPayPasswordModal, payPassword, paying,
    cardLoading, secretDialogOpen, activeSecretItem, currentSecretData, currentCards, secretRevealed, secretMaskedTip,
    isCurrentTopup, isCurrentRedeemUrl, currentTopupElements, displayItems, discountMinor, payableMinor, productTotalMinor, showPaidRow,
    statusDesc, statusText, statusBadgeClass, statusIcon, isValidityUrgent, canApplyAfterSale, timelineSteps,
    countdown, isWaitPay, isCompleted,
    secretItemTitle, safeRedeemHref, shouldShowDeliverableButton, getDeliverableButtonText, getDeliverableIcon,
    openUrlInNewTab, afterSaleStatusText, afterSaleBadgeClass, openSecretDialog, viewCardSecret, copyAllCards,
    copyText, handleCancelOrder, handlePayNow, confirmPasswordPay, handleBuyAgain, handleContactCS,
    handleApplyAfterSale, openAfterSaleDetail,
  })
}

export type OrderDetailPageVM = ReturnType<typeof useOrderDetailPage>
