import type { ListMyCommissionsReply, MyCommission } from '~/generated/api/consumer_growth.pb'

/**
 * 佣金明细列表（G1 / G2）：分销佣金、代理佣金、代理订单三个接口回包相同，共用这一套状态筛选 + 加载更多。
 * 状态原值 pending / maturing / held / crediting（入账中）/ credited / cancelled，空串 = 全部。
 */
export function useCommissionList(path: string) {
  const { get } = useApi()

  const status = ref('')
  const items = ref<MyCommission[]>([])
  const total = ref(0)
  const loading = ref(false)
  const pageSize = 20
  let page = 0
  // 切换筛选时丢弃旧请求的回包
  let seq = 0

  const hasMore = computed(() => items.value.length < total.value)

  async function load(reset: boolean) {
    if (!reset && loading.value) return
    const mine = ++seq
    const nextPage = reset ? 1 : page + 1
    loading.value = true
    try {
      const r = await get<ListMyCommissionsReply>(path, { status: status.value || undefined, page: nextPage, pageSize })
      if (mine !== seq) return
      page = nextPage
      items.value = reset ? (r.items ?? []) : [...items.value, ...(r.items ?? [])]
      total.value = Number(r.total ?? 0)
    } catch {
      if (mine === seq && reset) {
        items.value = []
        total.value = 0
      }
    } finally {
      if (mine === seq) loading.value = false
    }
  }

  function setStatus(s: string) {
    status.value = s
    load(true)
  }

  return reactive({
    status, items, loading, hasMore, setStatus,
    reload: () => load(true),
    loadMore: () => load(false),
  })
}

export type CommissionListVM = ReturnType<typeof useCommissionList>
