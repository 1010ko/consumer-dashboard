import type {
  ListMyAgentTeamReply,
  ListMyPayoutAccountsReply,
  ListMyWithdrawalsReply,
  MyAgentApplication,
  MyAgentReply,
  MyCommissionWalletReply,
  MyPayoutAccount,
  MyShareReply,
  MyTeamMember,
  MyWithdrawRule,
  MyWithdrawal,
} from '~/generated/v1/consumer_growth.pb'

/**
 * 代理（G1 / G-d）：申请、代理中心、佣金钱包与提现。
 *
 * - GET /v1/consumer/agent：是否代理、层级、状态、招募码、最近一次申请、名下客户与佣金汇总。
 * - 非代理：POST /v1/consumer/agent/applications 申请（招募码可选，?recruit= 预填；邮箱须已验证）。
 * - 代理：
 *   - 佣金钱包（恒 USD，独立于商城余额，可提现）：
 *     - GET /v1/consumer/agent/commission-wallet
 *     - GET /v1/consumer/agent/withdraw-rule
 *   - 收款账户：
 *     - GET /v1/consumer/agent/payout-accounts
 *     - POST /v1/consumer/agent/payout-accounts
 *     - PUT /v1/consumer/agent/payout-accounts/{id}（accountNo 留空表示不改）
 *     - DELETE /v1/consumer/agent/payout-accounts/{id}
 *   - 提现：
 *     - POST /v1/consumer/agent/withdrawals（需带 clientToken 防重提交）
 *     - GET /v1/consumer/agent/withdrawals（提现记录与状态）
 *   - 邀请/招募/明细：
 *     - 邀请链接 {商城域名}/r/{推广码}（GET /v1/consumer/growth/share）
 *     - 招募链接 {商城域名}/agent?recruit={招募码} 与团队（一级代理）
 *     - 佣金明细 / 代理订单共用 useCommissionList
 */
export function useAgentPage() {
  const { t } = useI18n()
  const { get, post, put, del } = useApi()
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

  // ===== 代理中心与链接 =====
  function absoluteUrl(path: string): string {
    if (import.meta.server) return ''
    return new URL(storeContext.path(path), window.location.origin).toString()
  }

  const inviteUrl = computed(() => (shareCode.value ? absoluteUrl(`/r/${encodeURIComponent(shareCode.value)}`) : ''))
  const recruitUrl = computed(() => {
    const code = agent.value?.recruitCode
    return isFirstTier.value && code ? absoluteUrl(`/agent?recruit=${encodeURIComponent(code)}`) : ''
  })

  // ===== Tabs =====
  const initialTab = (typeof route.query.tab === 'string' && ['commissions', 'withdrawals', 'orders', 'team'].includes(route.query.tab))
    ? (route.query.tab as 'commissions' | 'withdrawals' | 'orders' | 'team')
    : 'commissions'
  const activeTab = ref<'commissions' | 'withdrawals' | 'orders' | 'team'>(initialTab)

  const commissions = useCommissionList('/v1/consumer/agent/commissions')
  const orders = useCommissionList('/v1/consumer/agent/orders')

  // ===== 团队 =====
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

  // ===== 佣金钱包 =====
  const wallet = ref<MyCommissionWalletReply | null>(null)
  const walletLoading = ref(false)

  async function fetchWallet() {
    walletLoading.value = true
    try {
      wallet.value = await get<MyCommissionWalletReply>('/v1/consumer/agent/commission-wallet')
    } catch {
      // 从未入过代理佣金或网络异常时，兜底保证可读
      if (!wallet.value) {
        wallet.value = {
          availableAmount: '0',
          frozenAmount: '0',
          withdrawnAmount: '0',
          currency: 'USD',
        }
      }
    } finally {
      walletLoading.value = false
    }
  }

  // ===== 提现规则 =====
  const withdrawRule = ref<MyWithdrawRule | null>(null)

  async function fetchWithdrawRule() {
    try {
      withdrawRule.value = await get<MyWithdrawRule>('/v1/consumer/agent/withdraw-rule')
    } catch {
      // 提现规则获取失败兜底
    }
  }

  // ===== 收款账户管理 =====
  const payoutAccounts = ref<MyPayoutAccount[]>([])
  const payoutAccountsLoading = ref(false)

  async function fetchPayoutAccounts() {
    payoutAccountsLoading.value = true
    try {
      const r = await get<ListMyPayoutAccountsReply>('/v1/consumer/agent/payout-accounts')
      payoutAccounts.value = r.items ?? []
    } catch {
      payoutAccounts.value = []
    } finally {
      payoutAccountsLoading.value = false
    }
  }

  async function createPayoutAccount(payload: {
    accountType: string
    holderName: string
    accountNo: string
    bankName?: string
    remark?: string
  }) {
    const res = await post<MyPayoutAccount>('/v1/consumer/agent/payout-accounts', payload)
    toast.add({ title: t('agent.accountSaved'), color: 'success', icon: 'i-lucide-circle-check' })
    await fetchPayoutAccounts()
    return res
  }

  async function updatePayoutAccount(
    id: string,
    payload: {
      accountType: string
      holderName: string
      accountNo?: string
      bankName?: string
      remark?: string
    },
  ) {
    const res = await put<MyPayoutAccount>(`/v1/consumer/agent/payout-accounts/${encodeURIComponent(id)}`, payload)
    toast.add({ title: t('agent.accountSaved'), color: 'success', icon: 'i-lucide-circle-check' })
    await fetchPayoutAccounts()
    return res
  }

  async function deletePayoutAccount(id: string) {
    await del(`/v1/consumer/agent/payout-accounts/${encodeURIComponent(id)}`)
    toast.add({ title: t('agent.accountDeleted'), color: 'success', icon: 'i-lucide-circle-check' })
    await fetchPayoutAccounts()
  }

  // ===== 提现申请 =====
  const submittingWithdrawal = ref(false)

  async function submitWithdrawal(data: { payoutAccountId: string; amount: string; clientToken: string }) {
    if (submittingWithdrawal.value) return
    submittingWithdrawal.value = true
    try {
      const res = await post<MyWithdrawal>('/v1/consumer/agent/withdrawals', data)
      toast.add({ title: t('agent.withdrawSubmitted'), color: 'success', icon: 'i-lucide-circle-check' })
      // 刷新钱包余额与提现单列表
      fetchWallet()
      reloadWithdrawals()
      return res
    } catch (err: any) {
      toast.add({ title: err?.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
      throw err
    } finally {
      submittingWithdrawal.value = false
    }
  }

  // ===== 提现记录列表 =====
  const withdrawals = ref<MyWithdrawal[]>([])
  const withdrawalsTotal = ref(0)
  const withdrawalsLoading = ref(false)
  const withdrawalsStatus = ref('')
  let withdrawalsPage = 0
  let withdrawalsSeq = 0
  const hasMoreWithdrawals = computed(() => withdrawals.value.length < withdrawalsTotal.value)

  async function loadWithdrawals(reset: boolean) {
    if (!reset && withdrawalsLoading.value) return
    const mine = ++withdrawalsSeq
    const nextPage = reset ? 1 : withdrawalsPage + 1
    withdrawalsLoading.value = true
    try {
      const r = await get<ListMyWithdrawalsReply>('/v1/consumer/agent/withdrawals', {
        status: withdrawalsStatus.value || undefined,
        page: nextPage,
        pageSize: 20,
      })
      if (mine !== withdrawalsSeq) return
      withdrawalsPage = nextPage
      withdrawals.value = reset ? (r.items ?? []) : [...withdrawals.value, ...(r.items ?? [])]
      withdrawalsTotal.value = Number(r.total ?? 0)
    } catch {
      if (mine === withdrawalsSeq && reset) {
        withdrawals.value = []
        withdrawalsTotal.value = 0
      }
    } finally {
      if (mine === withdrawalsSeq) withdrawalsLoading.value = false
    }
  }

  function setWithdrawalsStatus(s: string) {
    withdrawalsStatus.value = s
    loadWithdrawals(true)
  }

  function reloadWithdrawals() {
    loadWithdrawals(true)
  }

  function loadMoreWithdrawals() {
    loadWithdrawals(false)
  }

  // ===== 弹窗开关 =====
  const showWithdrawModal = ref(false)
  const showPayoutAccountsModal = ref(false)

  // ===== 初始数据加载 =====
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

    fetchWallet()
    fetchWithdrawRule()
    fetchPayoutAccounts()
    reloadWithdrawals()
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
    loading,
    error,
    agent,
    isAgent,
    isFirstTier,
    latestApplication,
    applicationPending,
    form,
    submitting,
    emailNotVerified,
    apply,
    inviteUrl,
    recruitUrl,
    activeTab,
    commissions,
    orders,
    team,
    teamLoading,
    hasMoreTeam,
    loadMoreTeam,
    fetchAgent,
    // 钱包与提现相关
    wallet,
    walletLoading,
    fetchWallet,
    withdrawRule,
    fetchWithdrawRule,
    payoutAccounts,
    payoutAccountsLoading,
    fetchPayoutAccounts,
    createPayoutAccount,
    updatePayoutAccount,
    deletePayoutAccount,
    submittingWithdrawal,
    submitWithdrawal,
    withdrawals,
    withdrawalsTotal,
    withdrawalsLoading,
    withdrawalsStatus,
    hasMoreWithdrawals,
    loadMoreWithdrawals,
    setWithdrawalsStatus,
    reloadWithdrawals,
    showWithdrawModal,
    showPayoutAccountsModal,
  })
}

export type AgentPageVM = ReturnType<typeof useAgentPage>
