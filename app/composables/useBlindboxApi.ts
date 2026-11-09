import type {
  BlindboxActivity,
  BlindboxDrawRequest,
  BlindboxGetRequest,
  BlindboxMeReply,
  BlindboxRecord,
  BlindboxRecordsReply,
  BlindboxRecordsRequest,
  ConsumerBlindboxBFF,
} from '~/generated/api/consumer_blindbox.pb'

/**
 * 盲盒消费端 API 封装
 * 实现 ConsumerBlindboxBFF 接口定义，严格对应 v1/consumer_blindbox.proto
 */
export function useBlindboxApi(): ConsumerBlindboxBFF {
  const { get, post } = useApi()

  /**
   * 盲盒活动详情：仅当前商城可访问
   * GET /v1/consumer/blindboxes/{id}
   */
  async function GetBlindbox(request: BlindboxGetRequest): Promise<BlindboxActivity> {
    const id = request.id || 'default'
    return await get<BlindboxActivity>(`/v1/consumer/blindboxes/${encodeURIComponent(id)}`)
  }

  /**
   * 本人当日剩余抽奖次数
   * GET /v1/consumer/blindboxes/{id}/me
   */
  async function GetBlindboxMe(request: BlindboxGetRequest): Promise<BlindboxMeReply> {
    const id = request.id || 'default'
    return await get<BlindboxMeReply>(`/v1/consumer/blindboxes/${encodeURIComponent(id)}/me`)
  }

  /**
   * 开启盲盒：奖品发完自动移出奖池，同一 request_id 重试返回原结果
   * POST /v1/consumer/blindboxes/{id}/draw
   */
  async function DrawBlindbox(request: BlindboxDrawRequest): Promise<BlindboxRecord> {
    const id = request.id || 'default'
    return await post<BlindboxRecord>(`/v1/consumer/blindboxes/${encodeURIComponent(id)}/draw`, {
      requestId: request.requestId,
    })
  }

  /**
   * 本人盲盒中奖记录：只查询当前商城、当前登录用户
   * GET /v1/consumer/blindboxes/{id}/records
   */
  async function GetMyBlindboxRecords(request: BlindboxRecordsRequest): Promise<BlindboxRecordsReply> {
    const id = request.id || 'default'
    const query = {
      page: request.page || 1,
      pageSize: request.pageSize || 20,
      page_size: request.pageSize || 20,
    }
    return await get<BlindboxRecordsReply>(`/v1/consumer/blindboxes/${encodeURIComponent(id)}/records`, query)
  }

  return {
    GetBlindbox,
    GetBlindboxMe,
    DrawBlindbox,
    GetMyBlindboxRecords,
  }
}
