import type { ListMyMemberLogsReply, MemberLevelBenefitView, MemberLevelBrief, MyMemberLog, MyMemberReply } from '~/generated/v1/consumer_growth.pb'

/**
 * 我的会员（C8）：本商户的会员等级按近 12 个月（滚动 365 天）商城消费额（USD）自动升降。
 * GET /v1/consumer/member 取当前等级、下一级差额、全部等级梯度与下次复核日；
 * GET /v1/consumer/member/logs 取等级变动记录（加载更多）。金额一律 USD minor units。
 */
export function useMemberPage() {
  const { t, locale } = useI18n()
  const { get } = useApi()

  const loading = ref(true)
  const error = ref('')
  const member = ref<MyMemberReply | null>(null)

  const logs = ref<MyMemberLog[]>([])
  const logsTotal = ref(0)
  const logsLoading = ref(false)
  let logsPage = 0
  const pageSize = 20

  /** 折扣文案：9500 → 「9.5 折」/「5% off」；≥ 10000 为无折扣 */
  function discountText(bps: number | string | undefined): string {
    const n = Number(bps || 10000)
    if (n >= 10000) return t('member.noDiscount')
    return t('member.discount', { zhe: n / 1000, pct: (10000 - n) / 100 })
  }

  /** 一条等级权益的文案：折扣按范围说明（同一件商品命中多条时按最优惠的一条成交），券写明升级时发几张 */
  function benefitText(b: MemberLevelBenefitView): string {
    if (b.type === 'coupon') {
      const names = b.couponNameI18n ?? {}
      const name = names[locale.value] || Object.values(names)[0] || ''
      return t('member.benefitCoupon', { name, qty: b.quantity || 1 })
    }
    const rate = discountText(b.payRateBps)
    if (b.scope === 'category') return t('member.benefitCategory', { count: b.targetCount, rate })
    if (b.scope === 'products') return t('member.benefitProducts', { count: b.targetCount, rate })
    return t('member.benefitAll', { rate })
  }

  /** 等级权益文案列表；没有任何权益时为「无折扣」 */
  function benefitTexts(level: MemberLevelBrief | undefined): string[] {
    const texts = (level?.benefits ?? []).map(benefitText)
    return texts.length ? texts : [t('member.noDiscount')]
  }

  /** 变动前无等级的升级是首次成为会员，不叫「升级」 */
  function reasonText(reason: string, fromLevelName = '-'): string {
    if (!fromLevelName && (reason === 'spend_upgrade' || reason === 'config_upgrade')) reason = 'initial'
    const key = `member.reason.${reason}`
    const text = t(key)
    return text === key ? reason : text
  }

  /** 等级名称：商户为当前语言填了名称就用它，否则回退默认名称（name_i18n 尚未进生成类型） */
  function levelName(level: MemberLevelBrief | undefined): string {
    if (!level) return ''
    const names = (level as MemberLevelBrief & { nameI18n?: Record<string, string> }).nameI18n
    return names?.[locale.value] || level.name
  }

  function isCurrent(level: MemberLevelBrief): boolean {
    return !!member.value?.level && member.value.level.id === level.id
  }

  /** 到下一级的进度（0~100）：从当前级门槛起算；已最高级为 100 */
  const progress = computed(() => {
    const m = member.value
    if (!m?.nextLevel) return 100
    const from = Number(m.level?.spendThresholdAmount || 0)
    const to = Number(m.nextLevel.spendThresholdAmount || 0)
    if (to <= from) return 100
    const pct = ((Number(m.rollingSpendAmount || 0) - from) / (to - from)) * 100
    return Math.min(100, Math.max(0, pct))
  })

  const hasMoreLogs = computed(() => logs.value.length < logsTotal.value)

  async function fetchMember() {
    loading.value = true
    error.value = ''
    try {
      member.value = await get<MyMemberReply>('/v1/consumer/member')
    } catch (err: any) {
      error.value = err?.message || t('common.networkError')
      member.value = null
    } finally {
      loading.value = false
    }
  }

  async function loadMoreLogs() {
    if (logsLoading.value) return
    logsLoading.value = true
    try {
      const r = await get<ListMyMemberLogsReply>('/v1/consumer/member/logs', { page: logsPage + 1, pageSize })
      logsPage++
      logs.value.push(...(r.items ?? []))
      logsTotal.value = Number(r.total ?? 0)
    } catch {
      // 记录取不到不阻断等级展示
    } finally {
      logsLoading.value = false
    }
  }

  onMounted(() => {
    fetchMember()
    loadMoreLogs()
  })

  return reactive({
    loading, error, member, logs, logsLoading, hasMoreLogs, progress,
    benefitTexts, reasonText, levelName, isCurrent, fetchMember, loadMoreLogs,
  })
}

export type MemberPageVM = ReturnType<typeof useMemberPage>
