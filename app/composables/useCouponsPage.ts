import type { ConsumerCoupon } from '~/composables/useCouponApi'
import { toMajor, formatMoney } from '~/utils/money'

/** 我的优惠券：领券中心 + 三种状态分别取数，面值/门槛/标签文案与后台口径一致。 */
export function useCouponsPage() {
  const { t } = useI18n()
  const toast = useToast()
  const couponApi = useCouponApi()

  const activeTab = ref('available')
  const loading = ref(true)

  const availableList = ref<ConsumerCoupon[]>([])
  const usedList = ref<ConsumerCoupon[]>([])
  const expiredList = ref<ConsumerCoupon[]>([])
  /** 领券中心：本商城可领的券（未领取，无 status） */
  const claimableList = ref<ConsumerCoupon[]>([])
  const claimingId = ref('')

  const tabs = computed(() => [
    { key: 'claim', label: t('coupons.tabClaim'), count: claimableList.value.length },
    { key: 'available', label: t('coupons.tabAvailable'), count: availableList.value.length },
    { key: 'used', label: t('coupons.tabUsed'), count: usedList.value.length },
    { key: 'expired', label: t('coupons.tabExpired'), count: expiredList.value.length },
  ])

  const currentTabCoupons = computed(() => {
    if (activeTab.value === 'claim') return claimableList.value
    if (activeTab.value === 'available') return availableList.value
    if (activeTab.value === 'used') return usedList.value
    return expiredList.value
  })

  function isPercentage(c: any): boolean {
    const raw = String(c.type || c.couponType || '').toLowerCase()
    return raw.includes('percent')
  }

  function getStatus(c: any): 'available' | 'used' | 'expired' {
    const s = String(c.status || '').toLowerCase()
    if (s.includes('used')) return 'used'
    if (s.includes('expire')) return 'expired'
    return 'available'
  }

  function isAvailable(c: any): boolean {
    return getStatus(c) === 'available'
  }

  /**
   * 标签文案：与后台完全保持一致
   * 1. 折扣券
   * 2. 满减券（门槛 > 0）
   * 3. 无门槛券（门槛 == 0）
   */
  function getCouponTag(c: any): string {
    if (isPercentage(c)) {
      return t('coupons.typePercentage')
    }
    const min = Number(c.minOrderAmount ?? c.thresholdAmount ?? 0)
    if (min > 0) {
      return t('coupons.typeDiscount')
    }
    return t('coupons.typeNoThreshold')
  }

  const currencySymbolMap: Record<string, string> = {
    PHP: '₱', MYR: 'RM', THB: '฿', VND: '₫', SGD: 'S$', CNY: '¥', HKD: 'HK$',
    TWD: 'NT$', JPY: '¥', KRW: '₩', USD: '$', IDR: 'Rp', GBP: '£', EUR: '€',
    AUD: 'A$', CAD: 'C$',
  }

  /**
   * 面值显示：
   * - 满减/无门槛券：$12
   * - 折扣券：8 折
   */
  function getValueInfo(c: any) {
    if (isPercentage(c)) {
      const rawVal = Number(c.discountAmount ?? c.valueAmount ?? 0)
      let pct = rawVal
      if (rawVal > 100) {
        pct = rawVal / 10
      }
      const formatted = Number.isInteger(pct) ? String(pct) : pct.toFixed(1)
      return {
        isPercent: true,
        val: formatted,
        unit: t('coupons.discountOff'),
        symbol: '',
      }
    }

    // 满减/无门槛券
    const rawAmt = c.discountAmount ?? c.valueAmount ?? '0'
    const currency = (c.discountCurrency ?? c.valueCurrency ?? 'USD').toUpperCase()
    const major = toMajor(rawAmt, currency)
    const formatted = Number.isInteger(major) ? String(major) : major.toFixed(2)
    const symbol = currencySymbolMap[currency] || currency
    return {
      isPercent: false,
      currency,
      symbol,
      val: formatted,
    }
  }

  /** 适用范围标签：全场 / 指定商品 / 指定分类（scope 原值来自后端） */
  function getScopeLabel(c: any): string {
    if (c.scope === 'product') return t('coupons.scopeProduct')
    if (c.scope === 'category') return t('coupons.scopeCategory')
    return t('coupons.allUniversal')
  }

  /** 门槛说明：与后台一致展示「无门槛」或「满 100 可用」 */
  function getThresholdText(c: any): string {
    const min = Number(c.minOrderAmount ?? c.thresholdAmount ?? 0)
    const currency = (c.discountCurrency ?? c.valueCurrency ?? 'USD').toUpperCase()
    if (min > 0) {
      return t('coupons.minSpend', { amount: formatMoney(min, currency) })
    }
    return t('coupons.noThreshold')
  }

  async function fetchCoupons() {
    loading.value = true
    try {
      const [availRes, usedRes, expiredRes, claimRes] = await Promise.allSettled([
        couponApi.listCoupons('available'),
        couponApi.listCoupons('used'),
        couponApi.listCoupons('expired'),
        couponApi.listAvailableCoupons(),
      ])

      const avail = availRes.status === 'fulfilled' ? (availRes.value?.items ?? []) : []
      const used = usedRes.status === 'fulfilled' ? (usedRes.value?.items ?? []) : []
      const expired = expiredRes.status === 'fulfilled' ? (expiredRes.value?.items ?? []) : []

      availableList.value = avail.map(c => ({ ...c, status: c.status || 'available' }))
      usedList.value = used.map(c => ({ ...c, status: c.status || 'used' }))
      expiredList.value = expired.map(c => ({ ...c, status: c.status || 'expired' }))
      claimableList.value = claimRes.status === 'fulfilled' ? (claimRes.value?.items ?? []) : []
    } catch {
      availableList.value = []
      usedList.value = []
      expiredList.value = []
      claimableList.value = []
    } finally {
      loading.value = false
    }
  }

  /** 领券成功后刷新：可领集剔除达上限的券，「可使用」里多一张 */
  async function claim(couponId: string) {
    if (!couponId || claimingId.value) return
    claimingId.value = couponId
    try {
      await couponApi.claimCoupon(couponId)
      toast.add({ title: t('coupons.claimSuccess'), color: 'success', icon: 'i-lucide-check' })
      await fetchCoupons()
    } catch (err: any) {
      toast.add({ title: err?.message || t('common.actionFailed'), color: 'error', icon: 'i-lucide-alert-circle' })
    } finally {
      claimingId.value = ''
    }
  }

  onMounted(() => {
    fetchCoupons()
  })

  return reactive({
    activeTab, loading, tabs, currentTabCoupons, claimingId,
    getStatus, isAvailable, getCouponTag, getValueInfo, getThresholdText, getScopeLabel, claim,
  })
}

export type CouponsPageVM = ReturnType<typeof useCouponsPage>
