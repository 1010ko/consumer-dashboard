import type { MyDistributionSummaryReply } from '~/generated/api/consumer_growth.pb'

/**
 * 分销中心（G2 / G-e）：活动期内非代理的已登录消费者即分销员。
 * GET /v1/consumer/distribution/summary 取进行中活动、推广码与待结算 / 已入账；
 * GET /v1/consumer/distribution/commissions 取佣金明细。佣金一律 USD，入商城余额（不支持提现）。
 */
export function useDistributionPage() {
  const { t } = useI18n()
  const { get } = useApi()
  const storeContext = useStoreContext()

  const loading = ref(true)
  const error = ref('')
  const summary = ref<MyDistributionSummaryReply | null>(null)
  const commissions = useCommissionList('/v1/consumer/distribution/commissions')

  /** 推广链接：{商城域名}/r/{推广码} */
  const shareUrl = computed(() => {
    const code = summary.value?.shareCode
    if (!code || import.meta.server) return ''
    return new URL(storeContext.path(`/r/${encodeURIComponent(code)}`), window.location.origin).toString()
  })

  /** 计佣方式文案：比例「订单实付的 10%」/ 固定「每件 $1.00」 */
  const commissionText = computed(() => {
    const s = summary.value
    if (!s) return ''
    return s.commissionMode === 'fixed'
      ? t('distribution.fixed', { amount: formatMoney(s.fixedAmount, s.currency || 'USD') })
      : t('distribution.rate', { rate: Number(s.rateBps || 0) / 100 })
  })

  async function fetchSummary() {
    loading.value = true
    error.value = ''
    try {
      summary.value = await get<MyDistributionSummaryReply>('/v1/consumer/distribution/summary')
    } catch (err: any) {
      error.value = err?.message || t('common.networkError')
      summary.value = null
    } finally {
      loading.value = false
    }
  }

  onMounted(() => {
    fetchSummary()
    commissions.reload()
  })

  return reactive({ loading, error, summary, commissions, shareUrl, commissionText, fetchSummary })
}

export type DistributionPageVM = ReturnType<typeof useDistributionPage>
