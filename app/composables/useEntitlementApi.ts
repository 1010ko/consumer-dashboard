import type {
  CardSecretItem,
  ClaimGrantBFFReply,
  GetElementOptionsReply,
  ListMyEntitlementsBFFReply,
  MyEntitlementItem,
  OrderElementDescriptorReply,
  RedeemCodeBFFReply,
} from '~/generated/api/consumer_bff.pb'
import type { ActivityClaimReply, ActivityMine, ActivityView, GrantClaimCover, GrantClaimMine } from '~/utils/grant-claim'

/**
 * 权益行（X3 使用管理）：生成类型之外的新字段在这里本地补齐（generated 不改）。
 * status：unused | in_use | delivered | delivery_failed | expired。
 */
export type EntitlementItem = MyEntitlementItem & {
  skuId?: string
  /** 领取（获得）时刻，时间线第一格 */
  claimedAt?: string
  /** 交付完成时刻（仅 delivered） */
  completedAt?: string
  /** 权益使用能力开关：false 时「去使用」置灰 */
  usageEnabled?: boolean
}

export type EntitlementListReply = Omit<ListMyEntitlementsBFFReply, 'items'> & {
  items: EntitlementItem[]
  usageEnabled?: boolean
}

/** 权益交付物（卡密默认脱敏，masked=true；二次验证后为明文）。 */
export interface EntitlementDeliverable {
  kind: string
  cards: CardSecretItem[]
  elementValues: string
  deliveryForm: string
  masked?: boolean
}

/** 使用管理的 Tab → 列表 status 筛选值。 */
export type EntitlementTab = 'unused' | 'in_use' | 'delivered' | 'expired'

/**
 * 企业福利相关 API 封装（领取 / 兑换码 / 我的权益）
 *
 * 对接接口：
 *   GET  /v1/consumer/grants/claim-view            (public) 按领取链接 token 看封面（不读登录态）
 *   GET  /v1/consumer/grants/claim-view/me         (auth)   按领取链接 token 看本人状态与内容
 *   POST /v1/consumer/grants/claim                 (auth)   领取：余额入账商城余额，商品生成权益
 *   POST /v1/consumer/redemption-codes/redeem      (auth)   邮箱发放兑换码兑换，回执带 entitlementId
 *   GET  /v1/consumer/entitlements                 (auth)   我的权益（当前商城；status: unused|in_use|delivered|expired，空=全部）
 *   GET  /v1/consumer/entitlements/{id}            (auth)   我的权益详情
 *   POST /v1/consumer/entitlements/{id}/use        (auth)   去使用（elementValues = 下单要素 JSON 字符串）
 *   GET  /v1/consumer/entitlements/{id}/deliverable         (auth)   交付物（卡密脱敏）
 *   POST /v1/consumer/entitlements/{id}/deliverable/reveal  (auth)   登录密码二次验证后取明文
 *   GET  /v1/consumer/products/{productId}/order-elements   (public) 商品下单要素定义（决定是否弹表单）
 *   GET  /v1/consumer/activities/{pathKey}/{code}        (public) 活动封面（不读登录态）
 *   GET  /v1/consumer/activities/{pathKey}/{code}/me     (auth)   本人状态与内容（t = 邮件个人凭证，可选）
 *   POST /v1/consumer/activities/{pathKey}/{code}/claim  (auth)   活动领取（自选礼包带 optionId）
 */
export function useEntitlementApi() {
  const { get, post } = useApi()

  function getGrantClaimView(claimToken: string): Promise<GrantClaimCover> {
    return get<GrantClaimCover>('/v1/consumer/grants/claim-view', { claimToken })
  }

  function getMyGrantClaimView(claimToken: string): Promise<GrantClaimMine> {
    return get<GrantClaimMine>('/v1/consumer/grants/claim-view/me', { claimToken })
  }

  function claimGrant(claimToken: string): Promise<ClaimGrantBFFReply> {
    return post<ClaimGrantBFFReply>('/v1/consumer/grants/claim', { claimToken })
  }

  function redeemCode(code: string): Promise<RedeemCodeBFFReply> {
    return post<RedeemCodeBFFReply>('/v1/consumer/redemption-codes/redeem', { code })
  }

  function listMyEntitlements(params: { status?: string, page?: number, pageSize?: number } = {}): Promise<EntitlementListReply> {
    return get<EntitlementListReply>('/v1/consumer/entitlements', params)
  }

  function getMyEntitlement(id: string): Promise<EntitlementItem> {
    return get<EntitlementItem>(`/v1/consumer/entitlements/${encodeURIComponent(id)}`)
  }

  const entitlementPath = (id: string) => `/v1/consumer/entitlements/${encodeURIComponent(id)}`

  function consumeEntitlement(id: string, elementValues: Record<string, string>): Promise<{ id: string, status: string, usedAt: string }> {
    return post(`${entitlementPath(id)}/use`, { elementValues: JSON.stringify(elementValues) })
  }

  function getEntitlementDeliverable(id: string): Promise<EntitlementDeliverable> {
    return get<EntitlementDeliverable>(`${entitlementPath(id)}/deliverable`)
  }

  function revealEntitlementDeliverable(id: string, password: string): Promise<EntitlementDeliverable> {
    return post<EntitlementDeliverable>(`${entitlementPath(id)}/deliverable/reveal`, { password })
  }

  function getElementDescriptor(productId: string): Promise<OrderElementDescriptorReply> {
    return get<OrderElementDescriptorReply>(`/v1/consumer/products/${encodeURIComponent(productId)}/order-elements`)
  }

  function getElementOptions(productId: string, skuId: string, atomCode: string): Promise<GetElementOptionsReply> {
    return get<GetElementOptionsReply>(`/v1/consumer/products/${encodeURIComponent(productId)}/element-options`, { skuId, atomCode })
  }

  const activityPath = (pathKey: string, activityCode: string) =>
    `/v1/consumer/activities/${encodeURIComponent(pathKey)}/${encodeURIComponent(activityCode)}`

  function getActivity(pathKey: string, activityCode: string): Promise<ActivityView> {
    return get<ActivityView>(activityPath(pathKey, activityCode))
  }

  function getMyActivity(pathKey: string, activityCode: string, t: string): Promise<ActivityMine> {
    return get<ActivityMine>(`${activityPath(pathKey, activityCode)}/me`, t ? { t } : undefined)
  }

  function claimActivity(pathKey: string, activityCode: string, body: { t?: string, optionId?: string }): Promise<ActivityClaimReply> {
    return post<ActivityClaimReply>(`${activityPath(pathKey, activityCode)}/claim`, body)
  }

  return {
    getGrantClaimView, getMyGrantClaimView, claimGrant, redeemCode, listMyEntitlements, getMyEntitlement,
    consumeEntitlement, getEntitlementDeliverable, revealEntitlementDeliverable, getElementDescriptor, getElementOptions,
    getActivity, getMyActivity, claimActivity,
  }
}
