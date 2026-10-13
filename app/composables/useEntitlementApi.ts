import type {
  ClaimGrantBFFReply,
  GrantClaimViewBFF,
  ListMyEntitlementsBFFReply,
  MyEntitlementItem,
  RedeemCodeBFFReply,
} from '~/generated/api/consumer_bff.pb'

/**
 * 企业福利相关 API 封装（领取 / 兑换码 / 我的权益）
 *
 * 对接接口：
 *   GET  /v1/consumer/grants/claim-view            (public) 按领取链接 token 看领取信息（登录可选）
 *   POST /v1/consumer/grants/claim                 (auth)   领取：余额入账商城余额，商品生成权益
 *   POST /v1/consumer/redemption-codes/redeem      (auth)   邮箱发放兑换码兑换，回执带 entitlementId
 *   GET  /v1/consumer/entitlements                 (auth)   我的权益（status: unused|used|expired，空=全部）
 *   GET  /v1/consumer/entitlements/{id}            (auth)   我的权益详情
 */
export function useEntitlementApi() {
  const { get, post } = useApi()

  function getGrantClaimView(claimToken: string): Promise<GrantClaimViewBFF> {
    return get<GrantClaimViewBFF>('/v1/consumer/grants/claim-view', { claimToken })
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

  return { getGrantClaimView, claimGrant, redeemCode, listMyEntitlements, getMyEntitlement }
}
