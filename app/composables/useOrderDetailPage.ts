import type {
  CardSecretItem,
  CheckoutCountryItem,
  ConsumerOrderItem,
  ConsumerPayMethodItem,
  InitiatePaymentReply,
  OrderDetailReply,
  OrderPayCampaignItem,
} from '~/generated/v1/consumer_bff.pb'
import { useI18n } from '#imports'
import { formatCampaignRule, formatIneligibleReason } from '~/utils/campaign'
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
  const authApi = useAuthApi()
  const toast = useToast()
  const storeContext = useStoreContext()

  const orderId = computed(() => route.params.id as string)

  const authStore = useAuthStore()
  const authModal = useAuthModal()
  const isLoggedIn = computed(() => authStore.isLoggedIn)

  const orderDetail = ref<OrderDetailReply | null>(null)
  const loading = ref(true)
  const selectedPayment = ref(authStore.isLoggedIn ? 'BALANCE' : '')
  const showPayPasswordModal = ref(false)
  const isPasswordSet = ref(true)
  const isCheckingPasswordStatus = ref(false)
  const payPassword = ref('')
  const confirmPayPassword = ref('')
  const paying = ref(false)

  watch(payPassword, (v) => {
    const clean = v.replace(/\D/g, '').slice(0, 6)
    if (clean !== v) payPassword.value = clean
  })

  watch(confirmPayPassword, (v) => {
    const clean = v.replace(/\D/g, '').slice(0, 6)
    if (clean !== v) confirmPayPassword.value = clean
  })

  async function checkPasswordSetStatus() {
    if (!authStore.isLoggedIn) {
      isPasswordSet.value = false
      return
    }
    isCheckingPasswordStatus.value = true
    try {
      const p = await authApi.getProfile()
      isPasswordSet.value = Boolean(p.paymentPasswordSet)
    } catch {
      isPasswordSet.value = true
    } finally {
      isCheckingPasswordStatus.value = false
    }
  }

  const balanceApi = useBalanceApi()
  const userBalance = ref(0)
  const userBalanceCurrency = ref('')

  const checkoutCountries = ref<CheckoutCountryItem[]>([])
  const selectedCountry = ref<CheckoutCountryItem | null>(null)
  const thirdPartyMethods = ref<ConsumerPayMethodItem[]>([])

  const walletMethod = computed<ConsumerPayMethodItem>(() => ({
    methodCode: 'BALANCE',
    name: t('orderConfirm.balancePay'),
    icon: undefined,
    payCurrency: userBalanceCurrency.value || orderDetail.value?.brief?.totalCurrency || 'USD',
    requiresPaymentPassword: true,
    feeRateBps: '0',
  }))

  const paymentMethods = computed<ConsumerPayMethodItem[]>(() => {
    if (!authStore.isLoggedIn) {
      return thirdPartyMethods.value
    }
    return [
      walletMethod.value,
      ...thirdPartyMethods.value,
    ]
  })

  const methodNameMap: Record<string, string> = {
    alipay: 'Alipay', alipay_hk: 'Alipay HK', wechat: 'WeChat Pay', wechat_pay: 'WeChat Pay',
    card: 'Visa / Mastercard', paypal: 'PayPal', paynow: 'PayNow', fpx: 'FPX', gcash: 'GCash',
    maya: 'Maya', stripe: 'Card', grabpay: 'GrabPay',
  }

  function getMethodName(m: ConsumerPayMethodItem): string {
    const code = m.methodCode || ''
    if (code.toUpperCase() === 'BALANCE') return t('orderConfirm.balancePay')
    if (m.name && typeof m.name === 'string' && m.name.trim() && m.name.trim() !== '0') return m.name.trim()
    const lower = code.toLowerCase()
    if (methodNameMap[lower]) return methodNameMap[lower]
    return String(code).replace(/_/g, ' ').replace(/\b\w/g, (ch: string) => ch.toUpperCase())
  }

  /** 已付订单的支付方式显示名：后端只回方式代码（如 card），按可选方式列表 / 内置名称映射成可读名称 */
  const paidMethodText = computed(() => {
    const code = orderDetail.value?.paymentMethod || ''
    if (!code) return ''
    const m = paymentMethods.value.find(x => x.methodCode.toLowerCase() === code.toLowerCase())
    return getMethodName(m ?? { ...walletMethod.value, methodCode: code, name: '' })
  })

  async function fetchBalance() {
    if (!authStore.isLoggedIn) return
    try {
      const balRes: any = await balanceApi.getBalance()
      if (balRes?.currentWallet) {
        userBalance.value = Number(balRes.currentWallet.balanceAmount || 0)
        userBalanceCurrency.value = balRes.currentWallet.currency || ''
      } else if (balRes && balRes.balanceAmount !== undefined) {
        userBalance.value = Number(balRes.balanceAmount)
        userBalanceCurrency.value = balRes.currency || ''
      }
    } catch {}
  }

  const isBalanceSelected = computed(() => authStore.isLoggedIn && selectedPayment.value.toUpperCase() === 'BALANCE')
  const isBalanceInsufficient = computed(() => {
    if (!isBalanceSelected.value) return false
    const due = Number(orderDetail.value?.payAmount || orderDetail.value?.brief?.totalAmount || 0)
    return userBalance.value < due
  })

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

  const currentSecretData = computed<ItemCardSecretData | null>(() => {
    if (!activeSecretItem.value) return null
    return itemCardSecrets.value[activeSecretItem.value.itemId] || null
  })

  const currentCards = computed<CardSecretItem[]>(() => currentSecretData.value?.cards || [])

  const secretRevealed = computed(() => !!currentSecretData.value && currentCards.value.length > 0)

  // 解析要素快照 JSON
  function parseElementValues(rawJson?: string): Record<string, any> {
    if (!rawJson) return {}
    try {
      const parsed = JSON.parse(rawJson)
      if (typeof parsed === 'object' && parsed !== null) return parsed
    } catch {}
    return {}
  }

  /** 接收账号：accountInfo 为空时按凭证弹窗同一口径，从首个明细行的下单要素里取账号 / 邮箱 */
  const receiverAccountText = computed(() => {
    const d = orderDetail.value
    if (d?.accountInfo) return d.accountInfo
    const ev = parseElementValues(d?.items?.[0]?.elementValues)
    return String(ev.account || ev.ACCOUNT || ev.email || ev.EMAIL || '')
  })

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

  /** 已付款/履约中/已完成（具备交付物凭证查看资格的状态） */
  const isPaidOrDelivering = computed(() => {
    const s = (orderDetail.value?.brief?.status || '').toLowerCase()
    return ['paid', 'completed', 'completed_abnormal', 'pending_complete'].includes(s)
  })

  // 是否展示交付按钮：已付款且已发货才展示（未发货时点开只会提示「尚未就绪」）；订单已完成的照常展示
  function shouldShowDeliverableButton(item: ConsumerOrderItem): boolean {
    if (!isPaidOrDelivering.value) {
      return false
    }
    const s = orderDetail.value?.brief?.status || ''
    if (!isFulfilled.value && s !== 'completed' && s !== 'completed_abnormal') {
      return false
    }
    return !!(item.cardSecretViewStatus || item.deliveryForm || isTopupDeliverable(item))
  }

  function getDeliverableButtonText(item: ConsumerOrderItem): string {
    return isTopupDeliverable(item) ? t('orderDetail.viewDeliveryDetail') : t('orderDetail.viewCardSecret')
  }

  function getDeliverableIcon(item: ConsumerOrderItem): string {
    return isTopupDeliverable(item) ? 'i-lucide-package-check' : 'i-lucide-key-round'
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
  const memberDiscountMinor = computed(() => Number(orderDetail.value?.memberDiscountAmount || 0))
  // brief.totalAmount 是订单总额（已扣会员折扣与券后的应付）；商品总额 = 应付 + 会员折扣 + 券抵扣
  const payableMinor = computed(() => Number(orderDetail.value?.brief?.totalAmount || 0))
  const productTotalMinor = computed(() => payableMinor.value + memberDiscountMinor.value + discountMinor.value)

  const isWaitPay = computed(() => {
    const s = (orderDetail.value?.brief?.status || '').toLowerCase()
    return ['wait_pay', 'unpaid', 'created', 'pending'].includes(s)
  })

  // 是否有支付成功单的手续费与实扣信息（后端仅在存在成功支付单时返回 chargedCurrency 与 chargedAmount/paymentFeeAmount）
  const hasPaidFeeInfo = computed(() => {
    const d = orderDetail.value
    return Boolean(d?.chargedCurrency && d.chargedAmount !== undefined)
  })

  // 待付款时展示当前支付方式的手续费；已支付等状态只有在后端返回了支付单手续费数据时才展示（避免未支付订单显示 0 手续费）
  const showFeeRow = computed(() => {
    if (isWaitPay.value) return true
    return hasPaidFeeInfo.value
  })

  const feeRatePercent = computed(() => {
    if (selectedPayment.value.toUpperCase() === 'BALANCE') return '0%'
    const bps = Number(currentMethod.value?.feeRateBps || 0)
    return `${(bps / 100).toFixed(bps % 100 === 0 ? 0 : 2)}%`
  })

  const orderCampaignsMap = ref<Record<string, OrderPayCampaignItem>>({})

  const currentOrderCampaign = computed<OrderPayCampaignItem | undefined>(() => {
    if (isBalanceSelected.value) return undefined
    return orderCampaignsMap.value[selectedPayment.value]
  })

  const campaignDiscountMinor = computed<number>(() => {
    if (isWaitPay.value) {
      if (!currentOrderCampaign.value?.eligible) return 0
      return Number(currentOrderCampaign.value.discountAmount || 0)
    }
    return Number(orderDetail.value?.payCampaignDiscountAmount || 0)
  })

  const campaignDiscountCurrency = computed<string>(() => {
    if (isWaitPay.value) {
      return currentOrderCampaign.value?.currency
        || orderDetail.value?.brief?.totalCurrency
        || 'USD'
    }
    return orderDetail.value?.chargedCurrency
      || orderDetail.value?.brief?.totalCurrency
      || 'USD'
  })

  const discountedPayableMinor = computed(() => {
    if (!isWaitPay.value) return payableMinor.value
    return Math.max(0, payableMinor.value - campaignDiscountMinor.value)
  })

  const estimatedFeeMinor = computed(() => {
    if (!isWaitPay.value) {
      if (hasPaidFeeInfo.value) {
        return Number(orderDetail.value?.paymentFeeAmount || 0)
      }
      return 0
    }
    if (selectedPayment.value.toUpperCase() === 'BALANCE') return 0
    const bps = Number(currentMethod.value?.feeRateBps || 0)
    if (bps <= 0 || !discountedPayableMinor.value) return 0
    return Math.round((discountedPayableMinor.value * bps) / 10000)
  })

  const feeAmountDisplay = computed(() => {
    if (isWaitPay.value) {
      const curr = (currentMethod.value?.payCurrency || orderDetail.value?.brief?.totalCurrency || 'USD')
      return formatMoney(estimatedFeeMinor.value, curr)
    }
    if (hasPaidFeeInfo.value) {
      const d = orderDetail.value!
      return formatMoney(d.paymentFeeAmount || '0', d.chargedCurrency)
    }
    return ''
  })

  const totalPayAmountDisplay = computed(() => {
    const curr = orderDetail.value?.brief?.totalCurrency || 'USD'
    if (isWaitPay.value) {
      return formatMoney(discountedPayableMinor.value + estimatedFeeMinor.value, curr)
    }
    const d = orderDetail.value
    // 已支付：优先展示实际扣款金额 chargedAmount（含手续费）
    if (hasPaidFeeInfo.value && d?.chargedAmount) {
      return formatMoney(d.chargedAmount, d.chargedCurrency || curr)
    }
    if (d?.payAmount) {
      return formatMoney(d.payAmount, d.payCurrency || curr)
    }
    return formatMoney(payableMinor.value, curr)
  })

  const showPaidRow = computed(() => {
    const d = orderDetail.value
    if (hasPaidFeeInfo.value) {
      return Boolean(d?.chargedCurrency && d.chargedCurrency !== d.brief?.totalCurrency)
    }
    return !!d?.payAmount && !!d.payCurrency && d.payCurrency !== d.brief?.totalCurrency
  })

  const statusDesc = computed(() => {
    if (!orderDetail.value?.brief) return ''
    const s = orderDetail.value.brief.status
    // 已交付待到期只描述「已付款」订单；退款 / 取消后履约状态仍停在 pending_complete，不能盖掉退款说明
    if (s === 'paid' && orderDetail.value.fulfillmentStatus === 'pending_complete') return t('orderDetail.awaitingExpiryDesc')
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

  // 只要付钱了（已付款、处理中、已发货、已完成等，排除未支付、已取消和已退款 / 退款中）就可以申请售后，没有处理中的售后才显示入口
  const afterSaleEligible = computed(() => {
    const s = String(orderDetail.value?.brief?.status || '').toLowerCase()
    const isPaid = !!s && !['wait_pay', 'pending_payment', 'cancelled', 'refunded', 'refunding'].includes(s)
    return (isPaid || !!orderDetail.value?.brief?.actions?.includes('after_sale'))
      && !hasActiveAfterSale.value
      && !orderDetail.value?.afterSaleUnavailable
  })
  // 售后申请要求登录；访客单注册后也不会归到新账号，所以访客改为提示联系商城客服
  const canApplyAfterSale = computed(() => afterSaleEligible.value && authStore.isLoggedIn)
  const showGuestAfterSaleHint = computed(() => afterSaleEligible.value && !authStore.isLoggedIn)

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
        // 已付款显示付款时间；待付款显示截止时间（payExpireAt 是截止时间，不能冒充付款时间）
        time: (orderDetail.value as { paidAt?: string }).paidAt
          ? formatDateTime((orderDetail.value as { paidAt?: string }).paidAt as string)
          : s === 'wait_pay' && orderDetail.value.payExpireAt
            ? t('orderDetail.payBy', { time: formatDateTime(orderDetail.value.payExpireAt) })
            : '',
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

  const isCompleted = computed(() => {
    const s = (orderDetail.value?.brief?.status || '').toLowerCase()
    return ['completed', 'completed_abnormal'].includes(s)
  })

  async function fetchOrderDetail() {
    loading.value = true
    try {
      if (!authStore.isLoggedIn) {
        await authStore.ensureGuestToken(storeContext.currentSlug.value)
      }
      orderDetail.value = await orderApi.getOrderDetail(orderId.value)
      await fetchPaymentMethods()
    } catch (err: any) {
      toast.add({ title: err.message || t('orderDetail.fetchDetailFailed'), color: 'error' })
    } finally {
      loading.value = false
    }
  }

  async function openSecretDialog(item: ConsumerOrderItem) {
    if (!shouldShowDeliverableButton(item)) return
    activeSecretItem.value = item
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

      // 卡密默认只拿脱敏值（X6），明文由 CardSecretPanel 二次验证后在内存里短暂展示，不落 localStorage。
      itemCardSecrets.value[itemId] = secretData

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

  /** 二次验证取当前明细的卡密明文（X6，游客免密授权），交给 CardSecretPanel 展示 60 秒。 */
  function revealCurrentCards(password = '') {
    const oId = orderDetail.value?.brief?.orderId || orderId.value
    const itemId = activeSecretItem.value?.itemId || ''
    return orderApi.revealCardSecret(oId, itemId, password).then((res) => {
      const cards = res.cards?.length ? res.cards : (res.cardSecret ? [{ cardNo: '', cardSecret: res.cardSecret, expiresAt: '' }] : [])
      const target = orderDetail.value?.items?.find(i => i.itemId === itemId)
      if (target) target.cardSecretViewStatus = res.viewStatus || target.cardSecretViewStatus
      return { cards }
    })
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

  async function fetchCheckoutCountries() {
    try {
      const res = await orderApi.listCheckoutCountries()
      checkoutCountries.value = res.items || []
      const orderRegion = orderDetail.value?.region || storeContext.store.value?.defaultCountry || 'US'
      selectedCountry.value = checkoutCountries.value.find(c => c.code === orderRegion) || checkoutCountries.value[0] || null
    } catch {
      checkoutCountries.value = []
    }
  }

  async function fetchThirdPartyMethods(countryCode?: string) {
    if (!isWaitPay.value || !orderDetail.value) return
    const code = countryCode || selectedCountry.value?.code || orderDetail.value.region || 'US'
    try {
      const result = await orderApi.listPayMethods(code)
      thirdPartyMethods.value = (result.items || []).filter(m => m.methodCode.toUpperCase() !== 'BALANCE')
      if (!authStore.isLoggedIn) {
        selectedPayment.value = thirdPartyMethods.value[0]?.methodCode || ''
      } else if (selectedPayment.value !== 'BALANCE' && !thirdPartyMethods.value.some(p => p.methodCode === selectedPayment.value)) {
        selectedPayment.value = thirdPartyMethods.value[0]?.methodCode || 'BALANCE'
      }
    } catch {
      thirdPartyMethods.value = []
      selectedPayment.value = authStore.isLoggedIn ? 'BALANCE' : ''
    }
  }

  async function fetchOrderPayCampaigns() {
    const orderNo = orderDetail.value?.brief?.orderNo
    if (!orderNo || !isWaitPay.value) {
      orderCampaignsMap.value = {}
      return
    }
    const methodCodes = thirdPartyMethods.value
      .map(m => m.methodCode)
      .filter(Boolean)
    if (!methodCodes.length) {
      orderCampaignsMap.value = {}
      return
    }
    try {
      const res = await orderApi.listOrderPayCampaigns(orderNo, methodCodes)
      const map: Record<string, OrderPayCampaignItem> = {}
      for (const item of res.items || []) {
        map[item.methodCode] = item
      }
      orderCampaignsMap.value = map
    } catch {
      orderCampaignsMap.value = {}
    }
  }

  async function onCountryChange(e: Event) {
    const code = (e.target as HTMLSelectElement).value
    const country = checkoutCountries.value.find(c => c.code === code)
    if (country) {
      selectedCountry.value = country
      await fetchThirdPartyMethods(country.code)
      await fetchOrderPayCampaigns()
    }
  }

  async function fetchPaymentMethods() {
    if (!isWaitPay.value || !orderDetail.value) return
    await Promise.all([
      authStore.isLoggedIn ? fetchBalance() : Promise.resolve(),
      fetchCheckoutCountries(),
    ])
    await fetchThirdPartyMethods(selectedCountry.value?.code)
    await fetchOrderPayCampaigns()
    const previous = (orderDetail.value.paymentMethod || '').toUpperCase()
    if (authStore.isLoggedIn && (previous === 'BALANCE' || !previous)) {
      selectedPayment.value = 'BALANCE'
    } else {
      selectedPayment.value = paymentMethods.value.find(m => m.methodCode.toUpperCase() === previous)?.methodCode
        || paymentMethods.value[0]?.methodCode || ''
    }
  }

  async function handlePayNow() {
    if (!orderDetail.value?.brief) return
    if (!currentMethod.value) {
      toast.add({ title: t('orderDetail.noPayMethod'), color: 'error' })
      return
    }
    if (isBalanceInsufficient.value) {
      toast.add({ title: t('orderConfirm.balanceInsufficient'), color: 'warning', icon: 'i-lucide-triangle-alert' })
      return
    }
    if (currentMethod.value.requiresPaymentPassword) {
      payPassword.value = ''
      confirmPayPassword.value = ''
      showPayPasswordModal.value = true
      await checkPasswordSetStatus()
      return
    }
    await doInitiatePayment()
  }

  async function doInitiatePayment(paymentPassword = '') {
    if (!orderDetail.value?.brief || !currentMethod.value) return
    paying.value = true
    try {
      const orderNo = orderDetail.value.brief.orderNo
      const isBalance = selectedPayment.value.toUpperCase() === 'BALANCE'
      const countryCode = isBalance
        ? (orderDetail.value.region || storeContext.store.value?.defaultCountry || 'US')
        : (selectedCountry.value?.code || orderDetail.value.region || 'US')

      const isOKPay = currentMethod.value.methodCode.toUpperCase() === 'OKPAY'
      const returnPath = isOKPay
        ? `/payment-processing?orderNo=${encodeURIComponent(orderNo)}`
        : paymentResultPath(orderNo)
      const request = {
        orderNo,
        methodCode: currentMethod.value.methodCode,
        countryCode,
        returnUrl: new URL(storeContext.path(returnPath), window.location.origin).toString(),
        paymentPassword,
      }
      function isExistingPaymentError(err: any): boolean {
        return ['PAY_STATUS_INVALID', 'PAYMENT_EXISTS', 'ALREADY_EXISTS'].some(s => err.reason?.includes(s) || err.message?.includes(s))
      }

      let payInit: InitiatePaymentReply
      try {
        payInit = await orderApi.initiatePayment(orderNo, request)
      } catch (err: any) {
        if (!isExistingPaymentError(err)) throw err
        payInit = await orderApi.switchPayMethod(orderNo, request)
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
        await navigateTo(storeContext.path(paymentResultPath(orderNo, payInit.paymentNo || '')))
      }
    } catch (err: any) {
      if (
        err?.reason === 'PAYMENT_PASSWORD_NOT_SET' ||
        err?.message?.includes('尚未设置支付密码') ||
        err?.message?.includes('PAYMENT_PASSWORD_NOT_SET')
      ) {
        isPasswordSet.value = false
        payPassword.value = ''
        confirmPayPassword.value = ''
        showPayPasswordModal.value = true
        toast.add({
          title: t('profile.setPayPwdModalTitle'),
          description: t('orderConfirm.setPayPasswordDesc'),
          color: 'warning',
          icon: 'i-lucide-shield-alert',
        })
        return
      }
      toast.add({ title: err.message || t('orderDetail.payInitFailed'), color: 'error' })
    } finally {
      paying.value = false
    }
  }

  async function confirmPasswordPay() {
    if (payPassword.value.length !== 6) {
      toast.add({ title: t('orderConfirm.payPasswordInvalid'), color: 'warning' })
      return
    }

    if (!isPasswordSet.value) {
      if (confirmPayPassword.value.length !== 6) {
        toast.add({ title: t('profile.toastEnter6DigitPin'), color: 'warning' })
        return
      }
      if (payPassword.value !== confirmPayPassword.value) {
        toast.add({ title: t('profile.toastPinMismatch'), color: 'warning', icon: 'i-lucide-triangle-alert' })
        return
      }
    }

    try {
      if (!isPasswordSet.value) {
        paying.value = true
        await authApi.setPaymentPassword({ password: payPassword.value })
        isPasswordSet.value = true
        toast.add({ title: t('profile.toastPinSet'), color: 'success', icon: 'i-lucide-circle-check' })
      }
      showPayPasswordModal.value = false
      await doInitiatePayment(payPassword.value)
    } catch (err: any) {
      if (
        err?.reason === 'PAYMENT_PASSWORD_NOT_SET' ||
        err?.message?.includes('尚未设置支付密码') ||
        err?.message?.includes('PAYMENT_PASSWORD_NOT_SET')
      ) {
        isPasswordSet.value = false
        payPassword.value = ''
        confirmPayPassword.value = ''
        showPayPasswordModal.value = true
        toast.add({
          title: t('profile.setPayPwdModalTitle'),
          description: t('orderConfirm.setPayPasswordDesc'),
          color: 'warning',
          icon: 'i-lucide-shield-alert',
        })
        return
      }
      toast.add({ title: err.message || t('orderConfirm.passwordPayFailed'), color: 'error' })
    } finally {
      paying.value = false
    }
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
    const target = storeContext.path(`/after-sale?afterSaleOrderId=${oId}`)
    if (!authStore.isLoggedIn) {
      authModal.openRegister({ redirect: target })
      return
    }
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
    orderDetail, loading, paymentMethods, selectedPayment, showPayPasswordModal, payPassword, confirmPayPassword,
    isPasswordSet, isCheckingPasswordStatus, paying,
    userBalance, userBalanceCurrency, getMethodName, paidMethodText, receiverAccountText, isBalanceSelected, isBalanceInsufficient,
    checkoutCountries, selectedCountry, walletMethod, thirdPartyMethods, onCountryChange,
    cardLoading, secretDialogOpen, activeSecretItem, currentSecretData, currentCards, secretRevealed,
    isCurrentTopup, isCurrentRedeemUrl, currentTopupElements, displayItems, discountMinor, memberDiscountMinor, payableMinor, productTotalMinor, showPaidRow,
    currentMethod, feeRatePercent, estimatedFeeMinor, feeAmountDisplay, totalPayAmountDisplay,
    hasPaidFeeInfo, showFeeRow,
    orderCampaignsMap, currentOrderCampaign, campaignDiscountMinor, campaignDiscountCurrency, discountedPayableMinor,
    statusDesc, statusText, statusBadgeClass, statusIcon, isValidityUrgent, canApplyAfterSale, showGuestAfterSaleHint, timelineSteps,
    countdown, isWaitPay, isCompleted,
    shouldShowDeliverableButton, getDeliverableButtonText, getDeliverableIcon,
    afterSaleStatusText, afterSaleBadgeClass, openSecretDialog, viewCardSecret, revealCurrentCards,
    copyText, handleCancelOrder, handlePayNow, confirmPasswordPay, handleBuyAgain, handleContactCS,
    handleApplyAfterSale, openAfterSaleDetail,
    isLoggedIn,
  })
}

export type OrderDetailPageVM = ReturnType<typeof useOrderDetailPage>
