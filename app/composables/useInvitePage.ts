import type { CouponItem } from '~/generated/api/consumer_bff.pb'
import type { ListMyInviteRecordsReply, MyInviteRecord, MyInviteReply } from '~/generated/api/consumer_growth.pb'
import { renderSVG } from 'uqr'
import { formatMoney } from '~/utils/money'

/**
 * 邀请有礼（G3 / G-f）：
 * GET /v1/consumer/invite 取当前商城进行中的活动、双方奖励、我的推广码与邀请统计；
 * GET /v1/consumer/invite/records 取我邀请的人（被邀请人只显示脱敏邮箱）。
 * 推广链接复用推荐关系的推广码：{商城}/r/{推广码}（新客经链接注册即产生邀请记录）。
 */
export function useInvitePage() {
  const { t } = useI18n()
  const { get } = useApi()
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
    if (c.type !== 'percentage' && Number(c.discountAmount || 0) > 0) parts.push(formatMoney(c.discountAmount, c.discountCurrency || 'USD'))
    if (Number(c.minOrderAmount || 0) > 0) parts.push(t('invite.minSpend', { amount: formatMoney(c.minOrderAmount, c.discountCurrency || 'USD') }))
    return parts.join(' · ')
  }

  /** 一侧奖励文案：余额「$5.00 商城余额」/ 券「券名 · $3.00」/ 无奖励为空串 */
  function rewardText(side: 'invitee' | 'inviter') {
    const v = invite.value
    if (!v) return ''
    const type = side === 'inviter' ? v.inviterRewardType : v.inviteeRewardType
    if (type === 'balance') {
      const amount = side === 'inviter' ? v.inviterRewardAmount : v.inviteeRewardAmount
      return t('invite.reward.balance', { amount: formatMoney(amount, v.currency || 'USD') })
    }
    if (type === 'coupon') return couponText(side === 'inviter' ? v.inviterCoupon : v.inviteeCoupon)
    return ''
  }

  /** 发放时机说明：纯券活动（注册触发）双方都在好友验证邮箱后即发；首单活动里被邀请人的券注册即发，
   * 余额与邀请人奖励等好友首个合格订单完成 + 冷却期 */
  function rewardWhen(side: 'invitee' | 'inviter') {
    const v = invite.value
    if (!v) return ''
    const type = side === 'inviter' ? v.inviterRewardType : v.inviteeRewardType
    if (v.triggerType === 'register' || (side === 'invitee' && type === 'coupon')) return t('invite.when.onRegister')
    return t('invite.when.afterFirstOrder', { days: v.cooldownDays || 7 })
  }

  /** 合格订单条件说明（满额 / 非余额支付） */
  const conditionText = computed(() => {
    const v = invite.value
    if (!v || v.triggerType === 'register') return '' // 纯券活动与订单无关
    const parts: string[] = []
    if (Number(v.firstOrderMinAmount || 0) > 0) parts.push(t('invite.cond.minAmount', { amount: formatMoney(v.firstOrderMinAmount, v.currency || 'USD') }))
    if (v.requireNonBalancePayment) parts.push(t('invite.cond.nonBalance'))
    return parts.join(t('invite.cond.sep'))
  })

  async function fetchInvite() {
    loading.value = true
    error.value = ''
    try {
      invite.value = await get<MyInviteReply>('/v1/consumer/invite')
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
      const r = await get<ListMyInviteRecordsReply>('/v1/consumer/invite/records', { page: nextPage, pageSize })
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

  onMounted(() => {
    fetchInvite()
    loadRecords(true)
  })

  return reactive({
    loading, error, invite, shareUrl, qrSvg, conditionText, rewardText, rewardWhen, fetchInvite,
    records, recordsTotal, recordsLoading, hasMore, loadMore: () => loadRecords(false),
  })
}

export type InvitePageVM = ReturnType<typeof useInvitePage>
