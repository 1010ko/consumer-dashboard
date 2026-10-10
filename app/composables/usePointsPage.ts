/** 积分明细行（GET /v1/consumer/points；bizType 原值 manual_adjust = 商家调整，文案归语言包） */
export interface PointTransactionItem {
  id: string
  change: string
  balanceAfter: string
  bizType: string
  reason: string
  createdAt: string
}

interface ListMyPointsReply {
  balance: string
  items?: PointTransactionItem[]
  total: string
}

/**
 * 我的积分：本商户的积分余额 + 明细（积分归商户，GET /v1/consumer/points）。
 * 第二期积分只由商家手动调整；随消费累计、抵扣随商城下单开放。
 */
export function usePointsPage() {
  const { t } = useI18n()
  const { get } = useApi()

  const loading = ref(true)
  const error = ref('')
  const balance = ref(0)
  const items = ref<PointTransactionItem[]>([])
  const total = ref(0)
  const page = ref(1)
  const pageSize = 20

  function bizTypeText(bizType: string): string {
    const key = `points.bizType.${bizType}`
    const text = t(key)
    return text === key ? bizType : text
  }

  async function fetchPoints() {
    loading.value = true
    error.value = ''
    try {
      const r = await get<ListMyPointsReply>('/v1/consumer/points', { page: page.value, pageSize })
      balance.value = Number(r.balance ?? 0)
      items.value = r.items ?? []
      total.value = Number(r.total ?? 0)
    } catch (err: any) {
      error.value = err?.message || t('common.networkError')
      items.value = []
    } finally {
      loading.value = false
    }
  }

  function goPage(p: number) {
    page.value = p
    fetchPoints()
  }

  const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))

  onMounted(fetchPoints)

  return reactive({
    loading, error, balance, items, total, page, pageCount,
    bizTypeText, fetchPoints, goPage,
  })
}

export type PointsPageVM = ReturnType<typeof usePointsPage>
