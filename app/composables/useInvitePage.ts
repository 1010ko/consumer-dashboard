import type { CouponItem } from '~/generated/api/consumer_bff.pb'
import type { InviteReward, MyInviteRecord, MyInviteReply } from '~/generated/api/consumer_growth.pb'
import { renderSVG } from 'uqr'
import { formatMoney } from '~/utils/money'

/**
 * 邀请有礼（Growth 3 / G-f）：
 * GET /v1/consumer/invite          取当前商城进行中的活动、双方奖励、我的推广码与邀请统计；
 * GET /v1/consumer/invite/records  取我邀请的人（被邀请人只显示脱敏邮箱与奖励明细）；
 * GET /v1/consumer/invite/rewards  取我的全部邀请奖励；
 * POST /v1/consumer/invite/rewards/{id}/claim 领取商品赠品奖励。
 */
export function useInvitePage() {
  const { t } = useI18n()
  const toast = useToast()
  const inviteApi = useInviteApi()
  const storeContext = useStoreContext()

  const loading = ref(true)
  const error = ref('')
  const invite = ref<MyInviteReply | null>(null)

  // ===== 邀请记录（加载更多）=====
  const records = ref<MyInviteRecord[]>([])
  const recordsTotal = ref(0)
  const recordsLoading = ref(false)
  const pageSize = 20
  let page = 0
  const hasMore = computed(() => records.value.length < recordsTotal.value)

  // ===== 领取商品赠品 =====
  const claimingRewardId = ref('')

  /** 推广链接：{商城域名}/r/{推广码} */
  const shareUrl = computed(() => {
    const code = invite.value?.shareCode
    if (!code || import.meta.server) return ''
    return new URL(storeContext.path(`/r/${encodeURIComponent(code)}`), window.location.origin).toString()
  })

  /** 推广链接二维码（SVG 字符串，前端本地生成，不经第三方服务） */
  const qrSvg = computed(() => (shareUrl.value ? renderSVG(shareUrl.value, { border: 2 }) : ''))

  function couponText(c: CouponItem | undefined) {
    if (!c) return t('invite.reward.coupon')
    const parts = [c.name || t('invite.reward.coupon')]
    if (c.type !== 'percentage' && Number(c.discountAmount || 0) > 0) {
      parts.push(formatMoney(c.discountAmount, c.discountCurrency || 'USD'))
    }
    if (Number(c.minOrderAmount || 0) > 0) {
      parts.push(t('invite.minSpend', { amount: formatMoney(c.minOrderAmount, c.discountCurrency || 'USD') }))
    }
    return parts.join(' · ')
  }

  /** 一侧奖励文案：余额「$5.00 商城余额」/ 券「券名 · $3.00」/ 赠品「商品赠品 × 1」/ 无奖励为空串 */
  function rewardText(side: 'invitee' | 'inviter') {
    const v = invite.value
    if (!v) return ''
    const cfg = side === 'inviter' ? v.inviterReward : v.inviteeReward
    if (!cfg) return ''
    const parts: string[] = []
    if (cfg.balance && Number(cfg.balance.amount || 0) > 0) {
      parts.push(t('invite.reward.balance', { amount: formatMoney(cfg.balance.amount, v.currency || 'USD') }))
    }
    if (cfg.coupon) {
      const c = side === 'inviter' ? v.inviterCoupon : v.inviteeCoupon
      const base = couponText(c)
      parts.push(cfg.coupon.quantity > 1 ? `${base} × ${cfg.coupon.quantity}` : base)
    }
    if (cfg.goods) {
      parts.push(t('invite.reward.goods', { count: cfg.goods.quantity || 1 }))
    }
    return parts.join(' + ')
  }

  /** 发放时机说明：纯注册任务注册即发；含订单条件则好友达成全部订单条件 + 冷却期后发放 */
  function rewardWhen(side: 'invitee' | 'inviter') {
    const v = invite.value
    if (!v) return ''
    const conds = v.achievementConditions || []
    if (conds.length === 1 && conds[0] === 'register') {
      return t('invite.when.onRegister')
    }
    return t('invite.when.afterOrderConditions', { days: v.cooldownDays || 7 })
  }

  /** 合格订单条件说明（首单满额 / 累计消费 / 非余额支付） */
  const conditionText = computed(() => {
    const v = invite.value
    if (!v) return ''
    const conds = v.achievementConditions || []
    if (conds.length === 1 && conds[0] === 'register') return ''
    const parts: string[] = []
    if (conds.includes('register')) {
      parts.push(t('invite.cond.register'))
    }
    if (conds.includes('first_paid_order')) {
      const rule = v.firstOrderRule
      if (rule && Number(rule.minAmount || 0) > 0) {
        parts.push(t('invite.cond.minAmount', { amount: formatMoney(rule.minAmount, v.currency || 'USD') }))
      } else {
        parts.push(t('invite.cond.firstPaid'))
      }
      if (rule?.requireNonBalancePayment) parts.push(t('invite.cond.nonBalance'))
    }
    if (conds.includes('cumulative_spend')) {
      const rule = v.cumulativeSpendRule
      if (rule && Number(rule.minAmount || 0) > 0) {
        parts.push(t('invite.cond.cumulativeSpend', { amount: formatMoney(rule.minAmount, v.currency || 'USD') }))
      }
      if (rule?.requireNonBalancePayment) parts.push(t('invite.cond.nonBalance'))
    }
    return parts.join(t('invite.cond.sep'))
  })

  /** 好友记录中的奖励展示信息 */
  function recordRewardInfo(record: MyInviteRecord) {
    const reward = record.reward
    if (!reward) return null
    const cfg = reward.config
    let title = ''
    const isVoided = reward.status === 'voided'
    if (cfg?.balance && Number(cfg.balance.amount || 0) > 0) {
      title = `+${formatMoney(cfg.balance.amount, reward.currency || 'USD')}`
    } else if (cfg?.coupon) {
      title = `${t('invite.reward.coupon')} × ${cfg.coupon.quantity || 1}`
    } else if (cfg?.goods) {
      title = t('invite.reward.goods', { count: cfg.goods.quantity || 1 })
    }
    return {
      status: reward.status,
      title,
      isVoided,
      isClaimable: reward.status === 'claimable',
      rewardId: reward.id,
      orderNo: reward.orderNo,
    }
  }

  async function fetchInvite() {
    loading.value = true
    error.value = ''
    try {
      invite.value = await inviteApi.getMyInvite()
    } catch (err: any) {
      error.value = err?.message || t('common.networkError')
      invite.value = null
    } finally {
      loading.value = false
    }
  }

  async function loadRecords(reset: boolean) {
    if (recordsLoading.value) return
    const nextPage = reset ? 1 : page + 1
    recordsLoading.value = true
    try {
      const r = await inviteApi.listMyInviteRecords({ page: nextPage, pageSize })
      page = nextPage
      records.value = reset ? (r.items ?? []) : [...records.value, ...(r.items ?? [])]
      recordsTotal.value = Number(r.total ?? 0)
    } catch {
      if (reset) {
        records.value = []
        recordsTotal.value = 0
      }
    } finally {
      recordsLoading.value = false
    }
  }

  /** 领取商品赠品奖励 */
  async function claimGoods(rewardId: string, elementValues: Record<string, any> = {}) {
    if (!rewardId || claimingRewardId.value) return
    claimingRewardId.value = rewardId
    try {
      await inviteApi.claimMyInviteGoods(rewardId, elementValues)
      toast.add({ title: t('invite.claimSuccess'), color: 'success' })
      await Promise.all([loadRecords(true), fetchInvite()])
    } catch (err: any) {
      toast.add({ title: err?.message || t('common.actionFailed'), color: 'error' })
    } finally {
      claimingRewardId.value = ''
    }
  }

  onMounted(() => {
    fetchInvite()
    loadRecords(true)
  })

  return reactive({
    loading, error, invite, shareUrl, qrSvg, conditionText, rewardText, rewardWhen, fetchInvite,
    records, recordsTotal, recordsLoading, hasMore, loadMore: () => loadRecords(false),
    recordRewardInfo, claimGoods, claimingRewardId,
  })
}

export type InvitePageVM = ReturnType<typeof useInvitePage>
