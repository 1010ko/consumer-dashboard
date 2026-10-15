import type {
  ListMyAgentTeamReply,
  MyAgentApplication,
  MyAgentReply,
  MyShareReply,
  MyTeamMember,
} from '~/generated/api/consumer_growth.pb'

/**
 * 代理（G1 / G-d）：申请与代理中心合一。
 *
 * - GET /v1/consumer/agent：是否代理、层级、状态、招募码（一级可招募时有值）、最近一次申请、名下客户与佣金汇总。
 * - 非代理：POST /v1/consumer/agent/applications 申请（招募码可选，?recruit= 预填；邮箱须已验证）。
 * - 代理：邀请链接 {商城域名}/r/{推广码}（GET /v1/consumer/growth/share）；一级代理另有招募链接
 *   {商城域名}/agent?recruit={招募码} 与团队（GET /v1/consumer/agent/team）；二级代理不展示任何招募入口。
 * - 佣金明细 / 代理订单共用 useCommissionList。严格两级、无等级；佣金入商城余额，不支持提现。
 */
export function useAgentPage() {
  const { t } = useI18n()
  const { get, post } = useApi()
  const route = useRoute()
  const toast = useToast()
  const storeContext = useStoreContext()

  const loading = ref(true)
  const error = ref('')
  const agent = ref<MyAgentReply | null>(null)
  const shareCode = ref('')

  const isAgent = computed(() => !!agent.value?.isAgent)
  const isFirstTier = computed(() => isAgent.value && agent.value?.tier === 1)
  const latestApplication = computed(() => agent.value?.latestApplication)
  const applicationPending = computed(() => latestApplication.value?.status === 'pending')

  // ===== 申请 =====
  const form = reactive({
    recruitCode: typeof route.query.recruit === 'string' ? route.query.recruit : '',
    remark: '',
  })
  const submitting = ref(false)
  const emailNotVerified = ref(false)

  async function apply() {
    if (submitting.value) return
    submitting.value = true
    emailNotVerified.value = false
    try {
      const app = await post<MyAgentApplication>('/v1/consumer/agent/applications', {
        recruitCode: form.recruitCode.trim(),
        remark: form.remark.trim(),
      })
      if (agent.value) agent.value.latestApplication = app
      toast.add({ title: t('agent.applySubmitted'), color: 'success', icon: 'i-lucide-circle-check' })
    } catch (err: any) {
      if (err?.reason === 'GROWTH_EMAIL_NOT_VERIFIED') {
        emailNotVerified.value = true
        return
      }
      toast.add({ title: err?.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
      // 已有待审 / 已是代理：页面状态过期了，刷新
      if (err?.reason === 'AGENT_APPLICATION_PENDING' || err?.reason === 'AGENT_ALREADY_ACTIVE') fetchAgent()
    } finally {
      submitting.value = false
    }
  }

  // ===== 代理中心 =====
  function absoluteUrl(path: string): string {
    if (import.meta.server) return ''
    return new URL(storeContext.path(path), window.location.origin).toString()
  }

  const inviteUrl = computed(() => (shareCode.value ? absoluteUrl(`/r/${encodeURIComponent(shareCode.value)}`) : ''))
  const recruitUrl = computed(() => {
    const code = agent.value?.recruitCode
    return isFirstTier.value && code ? absoluteUrl(`/agent?recruit=${encodeURIComponent(code)}`) : ''
  })

  const activeTab = ref<'commissions' | 'orders' | 'team'>('commissions')
  const commissions = useCommissionList('/v1/consumer/agent/commissions')
  const orders = useCommissionList('/v1/consumer/agent/orders')

  const team = ref<MyTeamMember[]>([])
  const teamTotal = ref(0)
  const teamLoading = ref(false)
  let teamPage = 0
  const hasMoreTeam = computed(() => team.value.length < teamTotal.value)

  async function loadMoreTeam() {
    if (teamLoading.value) return
    teamLoading.value = true
    try {
      const r = await get<ListMyAgentTeamReply>('/v1/consumer/agent/team', { page: teamPage + 1, pageSize: 20 })
      teamPage++
      team.value.push(...(r.items ?? []))
      teamTotal.value = Number(r.total ?? 0)
    } catch {
      // 团队取不到不阻断代理中心
    } finally {
      teamLoading.value = false
    }
  }

  async function fetchAgent() {
    loading.value = true
    error.value = ''
    try {
      agent.value = await get<MyAgentReply>('/v1/consumer/agent')
    } catch (err: any) {
      error.value = err?.message || t('common.networkError')
      agent.value = null
    } finally {
      loading.value = false
    }
    if (!agent.value?.isAgent) return
    get<MyShareReply>('/v1/consumer/growth/share')
      .then((r) => { shareCode.value = r?.code || '' })
      .catch(() => {})
    commissions.reload()
    orders.reload()
    if (isFirstTier.value) {
      team.value = []
      teamTotal.value = 0
      teamPage = 0
      loadMoreTeam()
    }
  }

  onMounted(fetchAgent)

  return reactive({
    loading, error, agent, isAgent, isFirstTier, latestApplication, applicationPending,
    form, submitting, emailNotVerified, apply,
    inviteUrl, recruitUrl, activeTab, commissions, orders,
    team, teamLoading, hasMoreTeam, loadMoreTeam, fetchAgent,
  })
}

export type AgentPageVM = ReturnType<typeof useAgentPage>
