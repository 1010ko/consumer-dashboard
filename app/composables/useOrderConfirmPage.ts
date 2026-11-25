import type {
  CheckoutCountryItem,
  CheckoutMethodPricing,
  DescriptorField,
  ElementOption,
  PayMethodCampaign,
  PreviewCheckoutReply,
} from '~/generated/v1/consumer_bff.pb'
import type { StoreCheckoutItem } from '~/types/store'
import { useI18n } from '#imports'
import { loadCheckoutDraft } from '~/utils/checkout-draft'
import { formatMoney, toMajor } from '~/utils/money'
import { pickOrderElements } from '~/utils/order-elements'
import { hasBalanceMethod, reconcilePayMethod } from '~/utils/pay-methods'
import { paymentResultPath } from '~/utils/payment-result'
import { storeSkuIdOf } from '~/utils/store-context'

interface CheckoutItem {
  storeProductId: string
  storeSkuId: string
  name: string
  spec: string
  image: string
  /** 单价（最小货币单位） */
  priceAmount: number
  priceCurrency: string
  quantity: number
}

interface CheckoutCoupon {
  userCouponId: string
  name: string
  isPercent: boolean
  /** 展示用面值：满减券为「符号 + 金额」，折扣券为折扣数 */
  valueText: string
  condition: string
  expiresAt: string
}

interface PayMethodOption {
  key: string
  name: string
  iconUrl: string
  payCurrency: string
  requiresPaymentPassword: boolean
  feeRateBps: string
  campaign?: PayMethodCampaign
}

/**
 * 下单确认：按 query 的 storeProductId / storeSkuId / quantity / elements 取商品与下单要素，
 * 结算预览、本单可用券、提交订单都走商城接口（apiPath），建单后发起支付并跳支付处理页。
 *
 * 接受会员或游客下单：游客自动签发/保留 30 天游客凭证，按零售价结算，不享会员折扣且不能使用持券，
 * 必填通知邮箱，不支持余额等需要付款人账户认证的支付方式。
 */
export function useOrderConfirmPage() {
  const { t } = useI18n()
  const route = useRoute()
  const router = useRouter()
  const productApi = useProductApi()
  const orderApi = useOrderApi()
  const balanceApi = useBalanceApi()
  const authStore = useAuthStore()
  const regionLangStore = useRegionLangStore()
  const storeContext = useStoreContext()
  const ads = useAdTracking()
  const toast = useToast()

  const isLoggedIn = computed(() => authStore.isLoggedIn)
  const isGuest = computed(() => !authStore.isLoggedIn)

  function openLogin() {
    router.push({ path: route.path, query: { ...route.query, auth: 'login' } })
  }

  const loading = ref(true)
  const submitting = ref(false)

  const items = ref<CheckoutItem[]>([])
  /** 通知邮箱：会员预填账号邮箱，游客必填 */
  const notifyEmail = ref('')
  // 访客再输一次邮箱：卡密只发这个邮箱，填错就取不到货（G31）
  const notifyEmailConfirm = ref('')
  const elementValues = ref<Record<string, string>>({})
  const descriptorFields = ref<DescriptorField[]>([])
  const descriptorFailed = ref(false)
  const elementOptionsMap = ref<Record<string, ElementOption[]>>({})

  /** 商城所属国家：支付国家的默认值；余额挂在商城钱包上，恒按它选路 */
  const storeCountry = computed(() => storeContext.store.value?.defaultCountry || regionLangStore.region || 'US')
  /** 支付国家选择器：只列当前商城能付的国家，选中项决定可用第三方方式与扣款币种 */
  const checkoutCountries = ref<CheckoutCountryItem[]>([])
  const selectedCountry = ref<CheckoutCountryItem | null>(null)
  const payCountry = computed(() => selectedCountry.value?.code || storeCountry.value)

  const showCouponModal = ref(false)
  const selectedCoupon = ref<CheckoutCoupon | null>(null)
  const availableCoupons = ref<CheckoutCoupon[]>([])

  const selectedPayment = ref('BALANCE')
  const userBalance = ref(0) // cents
  const userBalanceCurrency = ref('')
  const thirdPartyMethods = ref<PayMethodOption[]>([])
  /** 余额在商城所属国家可用（未停用且选得到路），由服务端列表决定 */
  const balanceAvailable = ref(false)
  const showBalance = computed(() => authStore.isLoggedIn && balanceAvailable.value)

  const walletMethod = computed<PayMethodOption>(() => ({
    key: 'BALANCE',
    name: t('orderConfirm.balancePay'),
    iconUrl: '',
    payCurrency: userBalanceCurrency.value || baseCurrency.value,
    requiresPaymentPassword: true,
    feeRateBps: '0',
  }))

  const paymentMethods = computed<PayMethodOption[]>(() => {
    return showBalance.value ? [walletMethod.value, ...thirdPartyMethods.value] : thirdPartyMethods.value
  })

  const isBalanceSelected = computed(() => authStore.isLoggedIn && selectedPayment.value === 'BALANCE')
  const isBalanceInsufficient = computed(() => isBalanceSelected.value && userBalance.value < finalTotal.value)

  /** 当前选中的方式（要判它需不需要支付密码） */
  const currentMethod = computed(() => paymentMethods.value.find(m => m.key === selectedPayment.value))

  /** 已创建但尚未支付的订单号（避免重复下单） */
  const pendingOrderNo = ref('')

  /**
   * 防重复提交令牌：同一份下单意图（商品/数量/券）只生成一次，提交失败重试时复用，
   * 后端据此返回同一张单；数量或券变了就是另一份下单意图，换新令牌。
   */
  function newClientToken(): string {
    return `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  }
  let clientToken = newClientToken()

  const previewResult = ref<PreviewCheckoutReply | null>(null)
  /** 结算预览失败的原因（已本地化），展示在费用明细里 */
  const previewError = ref('')
  let previewSeq = 0

  function getFieldLabel(atomCode: string): string {
    const map: Record<string, string> = {
      ACCOUNT: t('orderConfirm.atomAccount'),
      SERVER: t('orderConfirm.atomServer'),
      REGION: t('orderConfirm.atomRegion'),
      EMAIL: t('orderConfirm.atomEmail'),
      ROLE_ID: t('orderConfirm.atomRoleId'),
      CHARACTER_NAME: t('orderConfirm.atomCharacterName'),
      PLAYER_TAG: t('orderConfirm.atomPlayerTag'),
    }
    return map[atomCode] || atomCode
  }

  function getFieldPlaceholder(atomCode: string): string {
    if (atomCode === 'ACCOUNT') return t('orderConfirm.phAccount')
    if (atomCode === 'EMAIL') return t('orderConfirm.phEmail')
    if (atomCode === 'SERVER') return t('orderConfirm.phServer')
    if (atomCode === 'ROLE_ID') return t('orderConfirm.phRoleId')
    return t('orderConfirm.phDefault', { label: getFieldLabel(atomCode) })
  }

  interface ActiveFieldItem {
    atomCode: string
    label: string
    required: boolean
    control: string
    optionsMode: string
  }

  const activeFields = computed<ActiveFieldItem[]>(() => {
    return descriptorFields.value.map(f => ({
      atomCode: f.atomCode,
      label: getFieldLabel(f.atomCode),
      required: f.required,
      control: f.control,
      optionsMode: f.optionsMode,
    }))
  })

  function isSelectField(field: ActiveFieldItem): boolean {
    return field.control === 'SELECT' || field.optionsMode === 'LOOKUP' || (elementOptionsMap.value[field.atomCode]?.length ?? 0) > 0
  }

  function getFieldValue(atomCode: string): string {
    return elementValues.value[atomCode] || ''
  }

  function setFieldValue(atomCode: string, val: string) {
    elementValues.value[atomCode] = val
  }

  // 商品自带「接收邮箱」要素时，卡密就发这个邮箱：不再另填通知邮箱（访客再确认一次）（G31 / U21 体验修正）
  const emailFromElement = computed(() => activeFields.value.some(f => f.atomCode === 'EMAIL'))
  function effectiveNotifyEmail(): string {
    return (emailFromElement.value ? getFieldValue('EMAIL') : notifyEmail.value).trim()
  }

  function getFieldOptions(field: ActiveFieldItem) {
    const opts = elementOptionsMap.value[field.atomCode] || []
    return opts.map(opt => ({ label: opt.nativeName || opt.value, value: opt.value }))
  }

  const methodNameMap: Record<string, string> = {
    alipay: 'Alipay', alipay_hk: 'Alipay HK', wechat: 'WeChat Pay', wechat_pay: 'WeChat Pay',
    card: 'Visa / Mastercard', paypal: 'PayPal', paynow: 'PayNow', fpx: 'FPX', gcash: 'GCash',
    maya: 'Maya', stripe: 'Card', grabpay: 'GrabPay',
  }

  function getMethodName(m: any): string {
    const code = m.methodCode || m.code || ''
    if (code.toUpperCase() === 'BALANCE') return t('orderConfirm.balancePay')
    // 后端返的 name 是运营在后台逐语言配好的展示名，优先用它；若异常（如 '0'）则兜底走映射表
    if (m.name && typeof m.name === 'string' && m.name.trim() && m.name.trim() !== '0') return m.name.trim()
    if (m.title && typeof m.title === 'string' && m.title.trim()) return m.title.trim()
    const lower = code.toLowerCase()
    if (methodNameMap[lower]) return methodNameMap[lower]
    return String(code).replace(/_/g, ' ').replace(/\b\w/g, (ch: string) => ch.toUpperCase())
  }

  /** 结算币（商品币）：预览回来前用商品自己的币种 */
  const baseCurrency = computed(() => previewResult.value?.currency || items.value[0]?.priceCurrency || 'USD')

  /** 金额一律按最小货币单位计算与格式化 */
  function fmtBase(minor: number | string | undefined | null): string {
    return formatMoney(minor, baseCurrency.value)
  }

  const subtotal = computed(() => {
    if (previewResult.value?.subtotalAmount) return Number(previewResult.value.subtotalAmount)
    return items.value.reduce((sum, i) => sum + i.priceAmount * i.quantity, 0)
  })

  /** 会员折扣（C8）：先于券计算；展示顺序 小计 → 会员折扣 → 优惠券 → 应付 */
  const memberDiscount = computed(() => Number(previewResult.value?.memberDiscountAmount || 0))

  const couponDiscount = computed(() => Number(previewResult.value?.discountAmount || 0))

  const finalTotal = computed(() => {
    if (previewResult.value?.payableAmount) return Number(previewResult.value.payableAmount)
    return Math.max(0, subtotal.value - memberDiscount.value - couponDiscount.value)
  })

  const methodPricingsMap = computed<Record<string, CheckoutMethodPricing>>(() => {
    const map: Record<string, CheckoutMethodPricing> = {}
    for (const p of previewResult.value?.methodPricings || []) {
      map[p.methodCode] = p
      map[p.methodCode.toUpperCase()] = p
    }
    return map
  })

  const currentMethodPricing = computed<CheckoutMethodPricing | undefined>(() => {
    const key = selectedPayment.value || ''
    return methodPricingsMap.value[key] || methodPricingsMap.value[key.toUpperCase()]
  })

  const campaignDiscount = computed(() => {
    if (currentMethodPricing.value) {
      return Number(currentMethodPricing.value.campaignDiscountAmount || 0)
    }
    return 0
  })

  const feeRatePercent = computed(() => {
    if (selectedPayment.value === 'BALANCE') return '0%'
    const bps = currentMethodPricing.value?.feeRateBps !== undefined
      ? Number(currentMethodPricing.value.feeRateBps)
      : Number(currentMethod.value?.feeRateBps || 0)
    return `${(bps / 100).toFixed(bps % 100 === 0 ? 0 : 2)}%`
  })

  const estimatedFeeAmountMinor = computed(() => {
    if (selectedPayment.value === 'BALANCE') return 0
    if (currentMethodPricing.value?.feeAmount !== undefined) {
      return Number(currentMethodPricing.value.feeAmount || 0)
    }
    const bps = Number(currentMethod.value?.feeRateBps || 0)
    if (bps <= 0) return 0
    const basePay = Number(previewResult.value?.payAmount || 0)
    if (!basePay) return 0
    return Math.round((basePay * bps) / 10000)
  })

  const feeAmountDisplay = computed(() => {
    const curr = currentMethodPricing.value?.currency
      || previewResult.value?.payCurrency
      || baseCurrency.value
    return formatMoney(estimatedFeeAmountMinor.value, curr)
  })

  const payAmountDisplay = computed(() => {
    if (currentMethodPricing.value?.chargedAmount !== undefined) {
      return formatMoney(
        currentMethodPricing.value.chargedAmount,
        currentMethodPricing.value.currency || baseCurrency.value,
      )
    }
    if (selectedPayment.value === 'BALANCE') {
      return fmtBase(finalTotal.value)
    }
    if (previewResult.value?.payAmount && previewResult.value.payCurrency) {
      const basePay = Number(previewResult.value.payAmount)
      const total = basePay + estimatedFeeAmountMinor.value
      return formatMoney(total, previewResult.value.payCurrency)
    }
    return fmtBase(finalTotal.value)
  })

  const fxNote = computed(() => {
    if (selectedPayment.value === 'BALANCE') return ''
    const payCurrency = currentMethodPricing.value?.currency || previewResult.value?.payCurrency
    const rate = Number(previewResult.value?.fxRateE8 || 0)
    if (!payCurrency || payCurrency === baseCurrency.value || !rate) return ''
    return `1 ${baseCurrency.value} ≈ ${(rate / 1e8).toFixed(4)} ${payCurrency}`
  })

  function checkoutItems(withElements = false): StoreCheckoutItem[] {
    const elements = withElements ? JSON.stringify(pickOrderElements(activeFields.value, getFieldValue)) : undefined
    return items.value.map(i => ({
      storeProductId: i.storeProductId,
      storeSkuId: i.storeSkuId,
      qty: i.quantity,
      ...(elements !== undefined ? { elementValues: elements } : {}),
    }))
  }

  async function fetchCheckoutCountries() {
    try {
      const res = await orderApi.listCheckoutCountries()
      checkoutCountries.value = res.items ?? []
      selectedCountry.value = checkoutCountries.value.find(c => c.code === storeCountry.value) || checkoutCountries.value[0] || null
    } catch {
      checkoutCountries.value = []
    }
  }

  /** 本单可用第三方支付方式（按选中的支付国家，BALANCE 独立常驻） */
  async function fetchPayMethods() {
    try {
      const payRes = await orderApi.listPayMethods(payCountry.value)
      thirdPartyMethods.value = (payRes.items ?? [])
        .filter(m => m.methodCode.toUpperCase() !== 'BALANCE')
        .map(m => ({
          key: m.methodCode,
          name: getMethodName(m),
          iconUrl: m.icon?.url || '',
          payCurrency: m.payCurrency || '',
          requiresPaymentPassword: !!m.requiresPaymentPassword,
          feeRateBps: m.feeRateBps || '0',
          campaign: m.campaign,
        }))
      if (!authStore.isLoggedIn) {
        selectedPayment.value = thirdPartyMethods.value[0]?.key || ''
      } else {
        selectedPayment.value = reconcilePayMethod(selectedPayment.value, thirdPartyMethods.value.map(p => p.key), balanceAvailable.value)
      }
    } catch {
      thirdPartyMethods.value = []
      selectedPayment.value = showBalance.value ? 'BALANCE' : ''
    }
  }

  /** 余额恒按商城所属国家选路：问一次该国的可用方式，含 BALANCE 才展示；取不到时照旧展示，由发起支付兜底 */
  async function fetchBalanceAvailable() {
    try {
      const res = await orderApi.listPayMethods(storeCountry.value)
      balanceAvailable.value = hasBalanceMethod(res.items)
    } catch {
      balanceAvailable.value = true
    }
  }

  function toCheckoutCoupon(c: any): CheckoutCoupon {
    const currency = (c.valueCurrency || 'USD').toUpperCase()
    const isPercent = String(c.couponType || '').toLowerCase().includes('percent')
    let valueText: string
    if (isPercent) {
      const raw = Number(c.valueAmount || 0)
      const pct = raw > 100 ? raw / 10 : raw
      valueText = Number.isInteger(pct) ? String(pct) : pct.toFixed(1)
    } else {
      valueText = formatMoney(c.valueAmount, currency)
    }
    const minVal = Number(c.thresholdAmount || 0)
    const condition = minVal > 0
      ? t('coupons.minSpend', { amount: formatMoney(minVal, (c.thresholdCurrency || currency).toUpperCase()) })
      : t('coupons.noThreshold')
    return {
      userCouponId: c.userCouponId,
      name: c.title || c.name || (isPercent ? t('coupons.typePercentage') : t('orderConfirm.couponTitle')),
      isPercent,
      valueText,
      condition,
      expiresAt: c.expiresAt,
    }
  }

  /** 3. 本单可用券（会员专属；后端只返回本单能抵扣的券） */
  async function fetchOrderCoupons() {
    if (!authStore.isLoggedIn || items.value.length === 0) {
      availableCoupons.value = []
      selectedCoupon.value = null
      return
    }
    try {
      const couponRes = await orderApi.listOrderCoupons({ items: checkoutItems() })
      availableCoupons.value = (couponRes.items ?? []).map(toCheckoutCoupon)
    } catch {
      availableCoupons.value = []
    }
    // 数量变化后当前券可能不再可用
    if (selectedCoupon.value && !availableCoupons.value.some(c => c.userCouponId === selectedCoupon.value?.userCouponId)) {
      selectedCoupon.value = null
    }
  }

  /** 4. 结算预览：商品 / 数量 / 券 / 国家变化时重算 */
  async function triggerPreviewCheckout() {
    if (items.value.length === 0) return
    const seq = ++previewSeq
    try {
      const methodCodes = [
        ...(showBalance.value ? ['BALANCE'] : []),
        ...thirdPartyMethods.value.map(m => m.key).filter(Boolean),
      ]
      const res = await orderApi.previewCheckout({
        items: checkoutItems(),
        userCouponId: authStore.isLoggedIn ? (selectedCoupon.value?.userCouponId || '') : '',
        countryCode: payCountry.value,
        methodCodes: Array.from(new Set(methodCodes)),
      })
      if (seq !== previewSeq) return
      previewResult.value = res
      previewError.value = ''
    } catch (err: any) {
      if (seq !== previewSeq) return
      // 券在两次请求之间失效：去掉券再算一次，而不是让整单卡在报错上
      if (err?.reason === 'COUPON_NOT_APPLICABLE' && selectedCoupon.value) {
        toast.add({ title: err.message, color: 'warning', icon: 'i-lucide-triangle-alert' })
        await resetPendingOrder()
        selectedCoupon.value = null
        await fetchOrderCoupons()
        await triggerPreviewCheckout()
        return
      }
      previewResult.value = null
      previewError.value = err?.message || t('common.networkError')
    }
  }


  function onSelectPaymentMethod(methodKey: string) {
    selectedPayment.value = methodKey
  }

  /** 下单意图变了（数量 / 券）：作废本页已建未付的单，并换新的防重令牌 */
  async function resetPendingOrder() {
    clientToken = newClientToken()
    if (pendingOrderNo.value) {
      const oldNo = pendingOrderNo.value
      pendingOrderNo.value = ''
      try {
        await orderApi.cancelPayment(oldNo)
      } catch {}
    }
  }

  /** 换支付国家：已建未付的单按旧国家定了扣款币种，作废重建 */
  async function onCountryChange(e: Event) {
    const code = (e.target as HTMLSelectElement).value
    const country = checkoutCountries.value.find(c => c.code === code)
    if (!country) return
    await resetPendingOrder()
    selectedCountry.value = country
    await fetchPayMethods()
    await triggerPreviewCheckout()
  }

  async function selectCoupon(coupon: CheckoutCoupon | null) {
    await resetPendingOrder()
    selectedCoupon.value = coupon
    showCouponModal.value = false
    await triggerPreviewCheckout()
  }

  function normalizeQuantity(qty: number): number {
    return Math.max(1, Math.floor(Number(qty) || 1))
  }

  async function setItemQty(item: CheckoutItem, qty: number) {
    const next = normalizeQuantity(qty)
    if (next === item.quantity) return
    await resetPendingOrder()
    item.quantity = next
    await fetchOrderCoupons()
    await triggerPreviewCheckout()
  }

  function onQtyInput(item: CheckoutItem, e: Event) {
    const input = e.target as HTMLInputElement
    setItemQty(item, Number(input.value))
    input.value = String(item.quantity)
  }

  /** 商品 + 下单要素描述符（要素选项按所选商城 SKU 取） */
  async function loadProduct(storeProductId: string, requestedStoreSkuId: string) {
    const [product, elementDescRes] = await Promise.all([
      productApi.getProductDetail(storeProductId),
      productApi.getOrderElementDescriptor(storeProductId).catch(() => null),
    ])
    const sku = product.skus.find(candidate => storeSkuIdOf(candidate) === requestedStoreSkuId)
      || product.skus.find(candidate => candidate.available)
      || product.skus[0]
    if (!sku) return

    const storeSkuId = storeSkuIdOf(sku)
    elementOptionsMap.value = {}
    if (!elementDescRes || !Array.isArray(elementDescRes.fields)) {
      descriptorFailed.value = true
      descriptorFields.value = []
    } else {
      descriptorFailed.value = false
      descriptorFields.value = elementDescRes.fields
      await Promise.all(elementDescRes.fields
        .filter(field => field.optionsMode === 'LOOKUP')
        .map(async (field) => {
          try {
            const optRes = await productApi.getElementOptions(storeProductId, storeSkuId, field.atomCode)
            if (optRes?.items?.length) elementOptionsMap.value[field.atomCode] = optRes.items
          } catch {
            toast.add({ title: t('orderConfirm.elementsUnavailable'), color: 'error' })
          }
        }))
    }

    items.value = [{
      storeProductId,
      storeSkuId,
      name: product.name,
      spec: sku.specName || t('common.standardSpec'),
      image: product.coverImageUrl,
      priceAmount: Number(sku.priceAmount || 0),
      priceCurrency: sku.priceCurrency || 'USD',
      quantity: normalizeQuantity(Number(route.query.quantity || 1)),
    }]
  }

  async function loadData() {
    loading.value = true
    items.value = []
    previewResult.value = null
    previewError.value = ''

    // 游客交易：如果未登录，先确保当前商城获得有效游客 JWT（30 天有效期）
    if (!authStore.isLoggedIn) {
      const slug = storeContext.store.value?.storeSlug
      try {
        await authStore.ensureGuestToken(slug)
      } catch (err: any) {
        toast.add({ title: err?.message || t('common.networkError'), color: 'error' })
      }
    }

    // 只有商品页带过来的选择才能预填业务账号；通知邮箱预填账号邮箱。
    // 填写项优先取商品页存的暂存（不进地址）；旧链接 / 存储不可用时才从地址读。
    const draft = loadCheckoutDraft(String(route.query.storeProductId || ''))
    notifyEmail.value = draft?.notifyEmail || (route.query.notifyEmail as string) || authStore.user?.email || ''
    const values: Record<string, string> = { ...draft?.elements }
    if (!draft && route.query.elements) {
      try {
        const parsed = JSON.parse(route.query.elements as string)
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('invalid checkout elements')
        }
        for (const [key, value] of Object.entries(parsed)) {
          if (typeof value === 'string') values[key] = value
        }
      } catch {
        toast.add({ title: t('orderConfirm.elementsUnavailable'), color: 'error' })
      }
    }
    values.ACCOUNT = values.ACCOUNT || draft?.account || (route.query.account as string) || ''
    values.EMAIL = values.EMAIL || draft?.email || (route.query.email as string) || authStore.user?.email || ''
    values.SERVER = values.SERVER || draft?.server || (route.query.server as string) || ''
    elementValues.value = values

    const storeProductId = String(route.query.storeProductId || '')
    if (storeProductId) {
      try {
        await loadProduct(storeProductId, String(route.query.storeSkuId || ''))
      } catch (err: any) {
        items.value = []
        toast.add({ title: err?.message || t('common.networkError'), color: 'error' })
      }
    }

    if (items.value.length) {
      await Promise.all([
        fetchCheckoutCountries(),
        authStore.isLoggedIn ? fetchOrderCoupons() : Promise.resolve(),
        authStore.isLoggedIn ? fetchBalanceAvailable() : Promise.resolve(),
        authStore.isLoggedIn
          ? (async () => {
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
            })()
          : Promise.resolve(),
      ])
      // 支付方式依赖选中的国家
      await fetchPayMethods()
      await triggerPreviewCheckout()
    }

    loading.value = false
  }

  /** 5a. 提交商城订单；本页已建未付的单直接复用 */
  async function ensureOrderNo(): Promise<string> {
    if (pendingOrderNo.value) return pendingOrderNo.value

    if (!authStore.isLoggedIn) {
      await authStore.ensureGuestToken(storeContext.store.value?.storeSlug)
    }

    const countryCode = isBalanceSelected.value ? storeCountry.value : payCountry.value

    const orderRes = await orderApi.createOrder({
      items: checkoutItems(true),
      userCouponId: authStore.isLoggedIn ? (selectedCoupon.value?.userCouponId || '') : '',
      countryCode,
      clientToken,
      notifyEmail: effectiveNotifyEmail(),
    })

    pendingOrderNo.value = orderRes.orderNo
    // 投放像素「下单」：event_id 与服务端回传一致（checkout_{订单号}）；金额 = 扣券后应付（商品币），与回传 / GMV 同口径
    const currency = orderRes.currency || baseCurrency.value
    ads.track('checkout', { eventId: `checkout_${orderRes.orderNo}`, orderNo: orderRes.orderNo, value: toMajor(orderRes.payableAmount || 0, currency), currency })
    return orderRes.orderNo
  }

  /** 支付回跳地址：带上商城路径前缀，回来后仍落在本商城 */
  function storeUrl(path: string): string {
    return new URL(storeContext.path(path), window.location.origin).toString()
  }

  function processingPath(query: Record<string, string>): string {
    return `/payment-processing?${new URLSearchParams(query).toString()}`
  }

  /** 5b. 确认支付：需要验密的方式交给支付处理页承接密码输入 */
  async function handleConfirmPay() {
    if (!pendingOrderNo.value) {
      if (!authStore.isLoggedIn) {
        const email = effectiveNotifyEmail()
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          toast.add({
            title: t('orderConfirm.notifyEmailRequired'),
            description: t('orderConfirm.guestEmailNotice'),
            color: 'warning',
            icon: 'i-lucide-triangle-alert',
          })
          const el = document.getElementById(emailFromElement.value ? 'element-input-EMAIL' : 'notify-email-input')
          if (el) el.focus()
          return
        }
        if (notifyEmailConfirm.value.trim().toLowerCase() !== email.toLowerCase()) {
          toast.add({
            title: t('orderConfirm.notifyEmailMismatch'),
            color: 'warning',
            icon: 'i-lucide-triangle-alert',
          })
          const el = document.getElementById('notify-email-confirm-input')
          if (el) el.focus()
          return
        }
      }
      if (descriptorFailed.value) {
        toast.add({ title: t('orderConfirm.elementsUnavailable'), color: 'error' })
        return
      }
      for (const field of activeFields.value) {
        if (field.required && isSelectField(field) && getFieldOptions(field).length === 0) {
          toast.add({ title: t('orderConfirm.elementsUnavailable'), color: 'error' })
          return
        }
        if (field.required && !getFieldValue(field.atomCode).trim()) {
          toast.add({ title: t('orderConfirm.pleaseFillField', { label: field.label }), color: 'warning', icon: 'i-lucide-triangle-alert' })
          return
        }
      }
    }
    if (!currentMethod.value) {
      toast.add({ title: t('orderDetail.noPayMethod'), color: 'error' })
      return
    }

    if (isBalanceInsufficient.value) {
      toast.add({ title: t('orderConfirm.balanceInsufficient'), color: 'warning', icon: 'i-lucide-triangle-alert' })
      return
    }

    submitting.value = true
    try {
      const orderNo = await ensureOrderNo()

      if (currentMethod.value.requiresPaymentPassword) {
        router.replace(storeContext.path(processingPath({ orderNo, needPassword: '1', methodCode: selectedPayment.value })))
        return
      }

      try {
        await doInitiatePayment(orderNo)
      } catch (err: any) {
        toast.add({ title: t('orderDetail.payInitFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
      }
    } catch (err: any) {
      // 预览后会员等级 / 折扣变了：重新预览让用户看到最新应付，再自行提交
      if (err?.reason === 'MEMBER_DISCOUNT_MISMATCH') {
        toast.add({ title: err.message, color: 'warning', icon: 'i-lucide-triangle-alert' })
        await triggerPreviewCheckout()
        return
      }
      toast.add({ title: t('orderConfirm.createOrderFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
    } finally {
      submitting.value = false
    }
  }

  /**
   * 发起支付（所有方式共用）。
   *
   * 内部账户支付当场完成，没有 clientActionPayload：直接去结果页；
   * OKPay 方式在本页跳转，回跳处理页再核验支付状态；其余方式新开收银台并进处理页轮询。
   */
  async function doInitiatePayment(orderNo: string) {
    const countryCode = isBalanceSelected.value ? storeCountry.value : payCountry.value

    const isOKPay = selectedPayment.value.toUpperCase() === 'OKPAY'
    const payInit = await orderApi.initiatePayment(orderNo, {
      orderNo,
      methodCode: selectedPayment.value,
      countryCode,
      returnUrl: isOKPay ? storeUrl(processingPath({ orderNo })) : storeUrl(paymentResultPath(orderNo)),
      paymentPassword: '',
    })

    if (isOKPay && payInit?.clientActionType === 'redirect' && payInit.clientActionPayload) {
      const target = new URL(payInit.clientActionPayload)
      if (!['https:', 'http:'].includes(target.protocol)) {
        throw new Error('Invalid payment redirect URL')
      }
      window.location.assign(target.href)
      return
    }
    if (payInit?.clientActionPayload) {
      window.open(payInit.clientActionPayload, '_blank')
      router.replace(storeContext.path(processingPath({ orderNo, paymentNo: payInit.paymentNo || '', methodCode: selectedPayment.value })))
      return
    }
    router.replace(storeContext.path(paymentResultPath(orderNo, payInit?.paymentNo || '')))
  }

  watch(() => authStore.token, async (newToken, oldToken) => {
    if (newToken && !oldToken) {
      await resetPendingOrder()
      notifyEmail.value = authStore.user?.email || notifyEmail.value
      await Promise.all([
        fetchOrderCoupons(),
        fetchBalanceAvailable(),
        (async () => {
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
        })(),
      ])
      await fetchPayMethods()
      await triggerPreviewCheckout()
    }
  })

  onMounted(() => {
    loadData()
  })

  return reactive({
    loading, submitting, items, notifyEmail, notifyEmailConfirm, emailFromElement, descriptorFailed, activeFields,
    checkoutCountries, selectedCountry, showCouponModal, selectedCoupon, availableCoupons,
    selectedPayment, userBalance, userBalanceCurrency, walletMethod, thirdPartyMethods, showBalance,
    paymentMethods, currentMethod, isBalanceSelected, isBalanceInsufficient, previewError,
    methodPricingsMap, currentMethodPricing, campaignDiscount,
    subtotal, memberDiscount, couponDiscount, finalTotal, payAmountDisplay, feeAmountDisplay, estimatedFeeAmountMinor, feeRatePercent, fxNote,
    fmtBase, isSelectField, getFieldValue, setFieldValue, getFieldOptions, getFieldPlaceholder,
    onCountryChange, onSelectPaymentMethod, selectCoupon, setItemQty, onQtyInput,
    loadData, handleConfirmPay,
    isLoggedIn, isGuest, openLogin,
  })
}

export type OrderConfirmPageVM = ReturnType<typeof useOrderConfirmPage>
