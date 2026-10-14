import type {
  ClaimGrantBFFReply,
  ListMyEntitlementsBFFReply,
  MyEntitlementItem,
  RedeemCodeBFFReply,
} from '~/generated/api/consumer_bff.pb'
import type { ActivityClaimReply, ActivityMine, ActivityView, GrantClaimCover, GrantClaimMine } from '~/utils/grant-claim'

/**
 * 企业福利相关 API 封装（领取 / 兑换码 / 我的权益）
 *
 * 对接接口：
 *   GET  /v1/consumer/grants/claim-view            (public) 按领取链接 token 看封面（不读登录态）
 *   GET  /v1/consumer/grants/claim-view/me         (auth)   按领取链接 token 看本人状态与内容
 *   POST /v1/consumer/grants/claim                 (auth)   领取：余额入账商城余额，商品生成权益
 *   POST /v1/consumer/redemption-codes/redeem      (auth)   邮箱发放兑换码兑换，回执带 entitlementId
 *   GET  /v1/consumer/entitlements                 (auth)   我的权益（status: unused|used|expired，空=全部）
 *   GET  /v1/consumer/entitlements/{id}            (auth)   我的权益详情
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

  function listMyEntitlements(params: { status?: string, page?: number, pageSize?: number } = {}): Promise<ListMyEntitlementsBFFReply> {
    return get<ListMyEntitlementsBFFReply>('/v1/consumer/entitlements', params)
  }

  function getMyEntitlement(id: string): Promise<MyEntitlementItem> {
    return get<MyEntitlementItem>(`/v1/consumer/entitlements/${encodeURIComponent(id)}`)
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

  return { getGrantClaimView, getMyGrantClaimView, claimGrant, redeemCode, listMyEntitlements, getMyEntitlement, getActivity, getMyActivity, claimActivity }
}
