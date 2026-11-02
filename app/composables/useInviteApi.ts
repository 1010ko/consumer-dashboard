import type {
  ClaimMyInviteGoodsRequest,
  InviteReward,
  ListMyInviteRecordsReply,
  ListMyInviteRecordsRequest,
  ListMyInviteRewardsReply,
  ListMyInviteRewardsRequest,
  MyInviteReply,
} from '~/generated/api/consumer_growth.pb'

/**
 * 邀请有礼（Growth 3 / G-f）API 封装
 *
 * 对接接口（均需 Auth）：
 *   GET  /v1/consumer/invite                         我的邀请主页数据（活动、规则、双方奖励、推广码、统计）
 *   GET  /v1/consumer/invite/records                 我邀请的好友记录列表
 *   GET  /v1/consumer/invite/rewards                 我的奖励列表（邀请人与被邀请人侧明细）
 *   POST /v1/consumer/invite/rewards/{id}/claim      领取商品赠品奖励（提交下单要素 elementValues）
 */
export function useInviteApi() {
  const { get, post } = useApi()

  /** 我的邀请活动主页信息 */
  function getMyInvite(): Promise<MyInviteReply> {
    return get<MyInviteReply>('/v1/consumer/invite')
  }

  /** 我邀请的好友记录列表 */
  function listMyInviteRecords(params: Partial<ListMyInviteRecordsRequest>): Promise<ListMyInviteRecordsReply> {
    return get<ListMyInviteRecordsReply>('/v1/consumer/invite/records', params as Record<string, any>)
  }

  /** 我的邀请奖励列表（包含邀请人侧与被邀请人侧奖励） */
  function listMyInviteRewards(params?: Partial<ListMyInviteRewardsRequest>): Promise<ListMyInviteRewardsReply> {
    return get<ListMyInviteRewardsReply>('/v1/consumer/invite/rewards', params as Record<string, any>)
  }

  /** 领取邀请获得的商品赠品 */
  function claimMyInviteGoods(id: string, elementValues: Record<string, any> | string = {}): Promise<InviteReward> {
    const body: ClaimMyInviteGoodsRequest = {
      id,
      elementValues: typeof elementValues === 'string' ? elementValues : JSON.stringify(elementValues),
    }
    return post<InviteReward>(`/v1/consumer/invite/rewards/${encodeURIComponent(id)}/claim`, body)
  }

  return {
    getMyInvite,
    listMyInviteRecords,
    listMyInviteRewards,
    claimMyInviteGoods,
  }
}

