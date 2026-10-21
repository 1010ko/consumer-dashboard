import type { MyAgentReply, MyDistributionSummaryReply, MyInviteReply } from '~/generated/api/consumer_growth.pb'

/**
 * 推广中心：邀请好友 / 分销 / 代理三个入口的汇总页，每张卡只显示接口给得出的状态。
 * 复用三个页面各自的概览接口；某个接口失败时该卡不显示状态，不阻断其他卡。
 */
export function usePromotePage() {
  const { get } = useApi()

  const loading = ref(true)
  const invite = ref<MyInviteReply | null>(null)
  const distribution = ref<MyDistributionSummaryReply | null>(null)
  const agent = ref<MyAgentReply | null>(null)

  async function fetchAll() {
    loading.value = true
    const [i, d, a] = await Promise.allSettled([
      get<MyInviteReply>('/v1/consumer/invite'),
      get<MyDistributionSummaryReply>('/v1/consumer/distribution/summary'),
      get<MyAgentReply>('/v1/consumer/agent'),
    ])
    invite.value = i.status === 'fulfilled' ? i.value : null
    distribution.value = d.status === 'fulfilled' ? d.value : null
    agent.value = a.status === 'fulfilled' ? a.value : null
    loading.value = false
  }

  onMounted(fetchAll)

  return reactive({ loading, invite, distribution, agent })
}

export type PromotePageVM = ReturnType<typeof usePromotePage>
