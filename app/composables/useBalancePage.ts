import type {
  ConsumerPayMethodItem,
  ConsumerStoreWallet,
  ConsumerWalletTransactionItem,
} from '~/generated/api/consumer_bff.pb'
import { useI18n } from '#imports'
import { pendingRechargeKey, rechargeResultStatus, returnedPaymentNo } from '~/utils/recharge-result'
import { formatMoney, getCurrencySymbol, toMajor, toMinor } from '~/utils/money'

/** 余额：余额与冻结、充值（选额/选国家/选方式/轮询支付结果）、流水筛选。 */
export function useBalancePage() {
  const { t } = useI18n()
  const route = useRoute()
  const balanceApi = useBalanceApi()
  const globalApi = useGlobalApi()
  const orderApi = useOrderApi()
  const regionLangStore = useRegionLangStore()
  const toast = useToast()

  const loading = ref(true)
  const error = ref('')

  // Balance
  const balanceAmount = ref('0')
  const currency = ref('USD')
  const otherWallets = ref<ConsumerStoreWallet[]>([])
  const totalAmountUsd = ref('0')
  const frozenAmount = ref('0')

  // Recharge options (USD minor units, API driven with fallback)
  const presets = ref<number[]>([1000, 2000, 5000, 10000, 20000, 50000])
  const minAmount = ref(500)

  // Countries (API driven with fallback)
  const regionOptions = ref<{ code: string; name: string; currency: string }[]>([
    { code: 'HK', name: 'Hong Kong', currency: 'HKD' },
    { code: 'SG', name: 'Singapore', currency: 'SGD' },
    { code: 'MY', name: 'Malaysia', currency: 'MYR' },
    { code: 'PH', name: 'Philippines', currency: 'PHP' },
    { code: 'US', name: 'United States', currency: 'USD' },
  ])
  const selectedCountry = ref(regionOptions.value[0]!.code)
  let countryTouched = false
  const selectedRegion = computed(() => regionOptions.value.find(r => r.code === selectedCountry.value) ?? regionOptions.value[0]!)

  // FX rates: USD → currency
  const fxRates = ref<Record<string, number>>({})

  // Pay methods
  const payMethods = ref<ConsumerPayMethodItem[]>([])
  const payMethodLoading = ref(false)
  const selectedPaymentMethod = ref('')
  // 充值是往余额里打钱，所以不能再用「从余额扣款」的方式来付——那是拿自己的钱补自己。
  // 是否验支付密码与是否扣余额是两件事，不能用 requiresPaymentPassword 代替方式类型。
  const currentPaymentMethods = computed(() => payMethods.value.filter(m => m.methodCode !== 'BALANCE'))
  const selectedMethod = computed(() => currentPaymentMethods.value.find(m => m.methodCode === selectedPaymentMethod.value))
  const payCurrency = computed(() => selectedMethod.value?.payCurrency || selectedRegion.value.currency || currency.value || 'USD')

  // 汇率计算：从当前钱包币种 (currency.value) 折算到扣款支付币种 (payCurrency.value)
  const fxRate = computed(() => {
    const from = currency.value
    const to = payCurrency.value
    if (!from || !to || from === to) return 1

    const rateFrom = from === 'USD' ? 1 : (fxRates.value[from] ?? 0)
    const rateTo = to === 'USD' ? 1 : (fxRates.value[to] ?? 0)

    if (rateFrom <= 0 || rateTo <= 0) return 0
    return rateTo / rateFrom
  })

  const payMethodNames: Record<string, string> = {
    alipay: 'Alipay',
    alipay_hk: 'Alipay HK',
    wechat: 'WeChat Pay',
    wechat_pay: 'WeChat Pay',
    card: 'Credit / Debit Card',
    stripe: 'Stripe',
    paypal: 'PayPal',
    paynow: 'PayNow',
    fpx: 'FPX',
    gcash: 'GCash',
    maya: 'Maya',
    applepay: 'Apple Pay',
    googlepay: 'Google Pay',
  }

  // 兜底用：后端没给 name 时才走这张表。方式名是运营在后台逐语言配的**业务内容**
  // （契约 ConsumerPayMethodItem.name 已按请求语言取好），优先用它——运营新配的方式
  // 不可能出现在这张写死的表里，只查表的话会显示成一串裸方式码。
  function payMethodLabel(code: string) {
    return payMethodNames[code.toLowerCase()] ?? code.replace(/_/g, ' ').toUpperCase()
  }

  // Amount (当前钱包币种最小单位)
  const selectedAmount = ref(0)
  const customAmountInput = ref('')

  const currencySymbol = computed(() => getCurrencySymbol(currency.value))

  const finalAmountMinor = computed(() => {
    if (customAmountInput.value) {
      const val = parseFloat(customAmountInput.value)
      return isNaN(val) || val <= 0 ? 0 : toMinor(val, currency.value)
    }
    return selectedAmount.value
  })

  // 兼容别名
  const finalUsdMinor = computed(() => finalAmountMinor.value)

  const feeRatePercent = computed(() => {
    const bps = Number(selectedMethod.value?.feeRateBps || 0)
    if (bps <= 0) return ''
    return `${(bps / 100).toFixed(bps % 100 === 0 ? 0 : 2)}%`
  })

  const estimatedPrincipalMinor = computed(() => {
    if (payCurrency.value === currency.value) {
      return finalAmountMinor.value
    }
    if (!fxRate.value) return 0
    const majorFrom = toMajor(finalAmountMinor.value, currency.value)
    const majorTo = majorFrom * fxRate.value
    return toMinor(majorTo, payCurrency.value)
  })

  const estimatedFeeAmountMinor = computed(() => {
    const bps = Number(selectedMethod.value?.feeRateBps || 0)
    if (bps <= 0 || !estimatedPrincipalMinor.value) return 0
    return Math.round((estimatedPrincipalMinor.value * bps) / 10000)
  })

  const estimatedFeeAmount = computed(() => {
    return formatMoney(estimatedFeeAmountMinor.value, payCurrency.value)
  })

  const estimatedPayAmount = computed(() => {
    if (payCurrency.value !== currency.value && !fxRate.value) return '—'
    const totalMinor = estimatedPrincipalMinor.value + estimatedFeeAmountMinor.value
    return formatMoney(totalMinor, payCurrency.value)
  })

  function selectPresetAmount(amt: number) {
    selectedAmount.value = amt
    customAmountInput.value = ''
  }

  function handleCustomInput() {
    if (customAmountInput.value) selectedAmount.value = 0
  }

  // Recharge modal
  const showRechargeModal = ref(false)
  const rechargeStage = ref<'form' | 'polling' | 'success' | 'failed'>('form')
  const submitting = ref(false)
  const rechargeResult = reactive({
    orderNo: '',
    paymentNo: '',
    payAmount: '',
    chargedAmount: '',
    principalPayAmount: '',
    feeAmount: '',
    payCurrency: 'USD',
    creditedAmount: '',
    payMethodName: '',
  })

  let pollTimer: ReturnType<typeof setTimeout> | null = null
  let pollStartedAt = 0
  const POLL_INTERVAL = 2000
  const POLL_TIMEOUT = 120_000

  async function fetchPayMethodsForCountry(countryCode: string) {
    payMethodLoading.value = true
    try {
      const res = await orderApi.listPayMethods(countryCode)
      payMethods.value = res?.items ?? []
    } catch {
      payMethods.value = []
    } finally {
      payMethodLoading.value = false
      if (!currentPaymentMethods.value.find(m => m.methodCode === selectedPaymentMethod.value)) {
        selectedPaymentMethod.value = currentPaymentMethods.value[0]?.methodCode ?? ''
      }
    }
  }

  function onCountryChange() {
    countryTouched = true
    fetchPayMethodsForCountry(selectedCountry.value)
  }

  function openRechargeModal() {
    rechargeStage.value = 'form'
    if (!selectedAmount.value && !customAmountInput.value) {
      selectedAmount.value = presets.value[1] ?? presets.value[0] ?? 0
    }
    showRechargeModal.value = true
    fetchPayMethodsForCountry(selectedCountry.value)
  }

  function stopPolling() {
    if (pollTimer) clearTimeout(pollTimer)
    pollTimer = null
  }

  // 充值支付的轮询回包里 orderNo / orderStatus 是充值单号与充值单状态（success = 已入账）。
  function startPolling(immediate = false) {
    stopPolling()
    pollStartedAt = Date.now()
    const tick = async () => {
      if (rechargeStage.value !== 'polling' || !showRechargeModal.value) return
      try {
        const res = await orderApi.queryPaymentStatus(rechargeResult.paymentNo)
        if (res.orderNo && !rechargeResult.orderNo) rechargeResult.orderNo = res.orderNo
        const outcome = rechargeResultStatus(res.status, res.orderStatus)
        if (outcome === 'success') {
          await fillRechargeAmounts()
          rechargeStage.value = 'success'
          refreshAll()
          return
        }
        if (outcome === 'failed') {
          rechargeStage.value = 'failed'
          return
        }
      } catch {
        // Keep polling until timeout
      }
      if (Date.now() - pollStartedAt > POLL_TIMEOUT) {
        rechargeStage.value = 'failed'
        return
      }
      pollTimer = setTimeout(tick, POLL_INTERVAL)
    }
    pollTimer = setTimeout(tick, immediate ? 0 : POLL_INTERVAL)
  }

  // 回跳时没有暂存（换了标签页等）才用：按充值记录补齐成功页的金额。
  async function fillRechargeAmounts() {
    if (rechargeResult.creditedAmount || !rechargeResult.orderNo) return
    try {
      const res = await balanceApi.listRechargeOrders({ page: 1, pageSize: 20 })
      const item = res?.items?.find(i => i.rechargeNo === rechargeResult.orderNo)
      if (!item) return
      rechargeResult.creditedAmount = item.creditedAmount
      const principal = Number(item.principalPayAmount || 0)
      const fee = Number(item.feeAmount || 0)
      rechargeResult.principalPayAmount = item.principalPayAmount || '0'
      rechargeResult.feeAmount = item.feeAmount || '0'
      rechargeResult.payAmount = item.principalPayAmount || '0'
      rechargeResult.chargedAmount = String(principal + fee)
      rechargeResult.payCurrency = item.payCurrency || rechargeResult.payCurrency
    } catch {}
  }

  // 跳转型收银台（PSP / 假收银台）付完会带着 ?paymentNo= 回到本页：接着轮询这笔充值的结果并给出成功 / 失败提示。
  function resumeReturnedRecharge() {
    const paymentNo = returnedPaymentNo(route.query)
    if (!paymentNo) return
    // 用 history.replaceState 去掉 paymentNo：router.replace 会让按 fullPath 作 key 的页面重新挂载，结果弹窗随之丢失
    const url = new URL(window.location.href)
    url.searchParams.delete('paymentNo')
    window.history.replaceState(window.history.state, '', url)

    Object.assign(rechargeResult, {
      orderNo: '',
      paymentNo,
      payAmount: '',
      chargedAmount: '',
      principalPayAmount: '',
      feeAmount: '',
      payCurrency: 'USD',
      creditedAmount: '',
      payMethodName: '',
    })
    try {
      const key = pendingRechargeKey(paymentNo)
      const saved = sessionStorage.getItem(key)
      sessionStorage.removeItem(key)
      if (saved) Object.assign(rechargeResult, JSON.parse(saved), { paymentNo })
    } catch {}

    showRechargeModal.value = true
    rechargeStage.value = 'polling'
    startPolling(true)
  }

  async function submitRecharge() {
    if (finalAmountMinor.value <= 0 || finalAmountMinor.value < minAmount.value) {
      toast.add({ title: t('balance.inputValidAmountToast'), description: t('balance.minAmountTip', { amount: formatMoney(minAmount.value, currency.value) }), color: 'warning', icon: 'i-lucide-triangle-alert' })
      return
    }
    if (!selectedPaymentMethod.value) {
      toast.add({ title: t('balance.noPayMethods'), color: 'warning', icon: 'i-lucide-triangle-alert' })
      return
    }

    submitting.value = true
    try {
      const res = await balanceApi.createRecharge({
        amount: String(finalAmountMinor.value),
        countryCode: selectedCountry.value,
        methodCode: selectedPaymentMethod.value,
        returnUrl: window.location.href,
      })

      rechargeResult.orderNo = res.rechargeNo
      rechargeResult.paymentNo = res.paymentNo
      rechargeResult.payAmount = res.payAmount || String(finalAmountMinor.value)
      rechargeResult.feeAmount = res.feeAmount || '0'
      rechargeResult.chargedAmount = res.chargedAmount || String(Number(rechargeResult.payAmount) + Number(rechargeResult.feeAmount))
      rechargeResult.principalPayAmount = res.payAmount || String(finalAmountMinor.value)
      rechargeResult.payCurrency = res.payCurrency || payCurrency.value
      rechargeResult.creditedAmount = String(finalAmountMinor.value)
      rechargeResult.payMethodName = selectedMethod.value?.name || payMethodLabel(selectedPaymentMethod.value)

      // Third-party cashier redirect (Stripe / PayPal / Cashier URL)：回跳后按 paymentNo 取回展示信息
      if (res.clientActionType === 'redirect' && res.clientActionPayload) {
        if (res.paymentNo) {
          try {
            sessionStorage.setItem(pendingRechargeKey(res.paymentNo), JSON.stringify({ ...rechargeResult }))
          } catch {}
        }
        window.location.href = res.clientActionPayload
        return
      }

      if (res.paymentNo) {
        rechargeStage.value = 'polling'
        startPolling()
      } else {
        rechargeStage.value = 'success'
        refreshAll()
      }
    } catch (err: any) {
      toast.add({ title: t('balance.rechargeFailedToast'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
    } finally {
      submitting.value = false
    }
  }

  // 回跳后的失败页点「重试」回到表单时，支付方式还没拉过（正常打开弹窗时由 openRechargeModal 拉取）。
  watch(rechargeStage, (stage) => {
    if (stage === 'form' && showRechargeModal.value && !payMethods.value.length && !payMethodLoading.value) {
      fetchPayMethodsForCountry(selectedCountry.value)
    }
  })

  watch(showRechargeModal, (open) => {
    if (open) return
    stopPolling()
    if (rechargeStage.value !== 'form') {
      rechargeStage.value = 'form'
      customAmountInput.value = ''
    }
  })

  // Transactions
  const txFilter = ref('all')
  const txLoading = ref(false)
  const txList = ref<ConsumerWalletTransactionItem[]>([])

  const txTabs = computed(() => [
    { key: 'all', label: t('common.all') },
    { key: 'recharge', label: t('balance.typeRecharge') },
    { key: 'consume', label: t('balance.typeConsume') },
    { key: 'refund', label: t('balance.typeRefund') },
  ])

  const bizTypeKeys: Record<string, string> = {
    recharge: 'balance.typeRecharge',
    consume: 'balance.typeConsume',
    refund: 'balance.typeRefund',
    grant_receive: 'balance.typeGrantReceive',
    commission: 'balance.typeCommission',
    invite_reward: 'balance.typeInviteReward',
  }

  function bizTypeLabel(type: string) {
    const key = bizTypeKeys[type]
    return key ? t(key) : type || t('balance.allDetails')
  }

  function isIncome(tx: ConsumerWalletTransactionItem): boolean {
    const dir = String(tx.direction || '').toLowerCase().trim()
    if (dir === 'in' || dir === 'income' || dir === 'inflow' || dir === 'plus') return true
    if (dir === 'out' || dir === 'expense' || dir === 'outflow' || dir === 'minus') return false

    const biz = String(tx.bizType || '').toLowerCase().trim()
    if (biz === 'recharge' || biz === 'refund') return true
    if (biz === 'consume') return false

    if (tx.balanceAfter !== undefined && tx.balanceBefore !== undefined) {
      return Number(tx.balanceAfter) > Number(tx.balanceBefore)
    }
    return false
  }

  function switchTxFilter(filter: string) {
    txFilter.value = filter
    fetchTxList()
  }

  async function fetchTxList() {
    txLoading.value = true
    try {
      const res = await balanceApi.listWalletTransactions({ tab: txFilter.value, page: 1, pageSize: 50 })
      txList.value = res?.items ?? []
    } catch {
      txList.value = []
    } finally {
      txLoading.value = false
    }
  }

  async function fetchBalance() {
    const bal = await balanceApi.getBalance()
    balanceAmount.value = bal?.currentWallet?.balanceAmount ?? '0'
    currency.value = bal?.currentWallet?.currency || 'USD'
    otherWallets.value = bal?.otherWallets ?? []
    totalAmountUsd.value = bal?.totalAmountUsd ?? '0'
    frozenAmount.value = '0'
  }

  function refreshAll() {
    fetchBalance().catch(() => {})
    fetchTxList()
  }

  async function fetchData() {
    loading.value = true
    error.value = ''
    try {
      await fetchBalance()
    } catch (err: any) {
      error.value = err?.message || t('common.networkError')
    }

    // Recharge presets & minimum
    try {
      const opts = await balanceApi.getRechargeOptions()
      if (opts?.currency) currency.value = opts.currency
      if (opts?.presets?.length) presets.value = opts.presets.map(p => Number(p)).filter(n => n > 0)
      if (opts?.minAmount) minAmount.value = Number(opts.minAmount) || minAmount.value
    } catch {}

    // Countries
    if (regionLangStore.availableRegions.length > 0) {
      regionOptions.value = regionLangStore.availableRegions.map(r => ({ code: r.code, name: r.name, currency: r.currency || 'USD' }))
    } else {
      try {
        const regRes = await globalApi.listRegions()
        if (regRes?.items?.length) {
          regionOptions.value = regRes.items.map(r => ({ code: r.code, name: r.name, currency: r.currency || 'USD' }))
        }
      } catch {}
    }
    const preferred = regionOptions.value.find(r => r.code === regionLangStore.region)
    if (preferred && !countryTouched) {
      selectedCountry.value = preferred.code
    } else if (!regionOptions.value.find(r => r.code === selectedCountry.value) && regionOptions.value.length > 0) {
      selectedCountry.value = regionOptions.value[0]!.code
    }

    // FX rates
    try {
      const fxRes = await globalApi.getFxRates()
      const map: Record<string, number> = {}
      for (const f of fxRes?.items ?? []) {
        const rate = Number(f.rateE8 || 0) / 1e8
        if (rate <= 0) continue
        if (f.fromCurrency === 'USD') map[f.toCurrency] = rate
        else if (f.toCurrency === 'USD' && !map[f.fromCurrency]) map[f.fromCurrency] = 1 / rate
      }
      fxRates.value = map
    } catch {}

    loading.value = false
  }

  onMounted(() => {
    if (regionLangStore.region && regionOptions.value.find(r => r.code === regionLangStore.region)) {
      selectedCountry.value = regionLangStore.region
    }
    fetchData()
    fetchTxList()
    resumeReturnedRecharge()
  })

  onBeforeUnmount(stopPolling)

  return reactive({
    loading, error, balanceAmount, frozenAmount, currency, otherWallets, totalAmountUsd, presets, minAmount, regionOptions, selectedCountry,
    payMethodLoading, selectedPaymentMethod, currentPaymentMethods, selectedMethod, payCurrency, fxRate, payMethodLabel,
    selectedAmount, customAmountInput, currencySymbol, finalAmountMinor, finalUsdMinor,
    estimatedPayAmount, estimatedFeeAmount, estimatedFeeAmountMinor, feeRatePercent, selectPresetAmount, handleCustomInput,
    showRechargeModal, rechargeStage, submitting, rechargeResult, onCountryChange, openRechargeModal, submitRecharge,
    txFilter, txLoading, txList, txTabs, bizTypeLabel, isIncome, switchTxFilter, fetchData,
  })
}

export type BalancePageVM = ReturnType<typeof useBalancePage>
