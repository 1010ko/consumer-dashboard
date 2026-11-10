import type {
  ConsumerWheelBFF,
  WheelActivity,
  WheelDrawRequest,
  WheelGetRequest,
  WheelMeReply,
  WheelRecord,
  WheelRecordsReply,
  WheelRecordsRequest,
} from '~/generated/api/consumer_wheel.pb'

/**
 * 大转盘消费端 API 封装
 * 实现 ConsumerWheelBFF 接口定义，严格对应 v1/consumer_wheel.proto
 */
export function useWheelApi(): ConsumerWheelBFF {
  const { get, post } = useApi()

  /**
   * 大转盘活动详情：仅当前商城可访问，扇区按 position 升序返回
   * GET /v1/consumer/wheels/{id}
   */
  async function GetWheel(request: WheelGetRequest): Promise<WheelActivity> {
    const id = request.id || 'default'
    return await get<WheelActivity>(`/v1/consumer/wheels/${encodeURIComponent(id)}`)
  }

  /**
   * 本人当日剩余抽奖次数
   * GET /v1/consumer/wheels/{id}/me
   */
  async function GetWheelMe(request: WheelGetRequest): Promise<WheelMeReply> {
    const id = request.id || 'default'
    return await get<WheelMeReply>(`/v1/consumer/wheels/${encodeURIComponent(id)}/me`)
  }

  /**
   * 转盘抽奖：服务端确定中奖扇区，前端按返回位置停止动画；同一 request_id 重试返回原结果
   * POST /v1/consumer/wheels/{id}/draw
   * 严格遵循 Protobuf 单字段映射，传递 requestId 与 revision
   */
  async function DrawWheel(request: WheelDrawRequest): Promise<WheelRecord> {
    const id = request.id || 'default'
    return await post<WheelRecord>(`/v1/consumer/wheels/${encodeURIComponent(id)}/draw`, {
      requestId: request.requestId,
      revision: request.revision,
    })
  }

  /**
   * 本人大转盘中奖记录：限定当前商城和当前用户
   * GET /v1/consumer/wheels/{id}/records
   */
  async function GetMyWheelRecords(request: WheelRecordsRequest): Promise<WheelRecordsReply> {
    const id = request.id || 'default'
    const query = {
      page: request.page || 1,
      pageSize: request.pageSize || 20,
      page_size: request.pageSize || 20,
    }
    return await get<WheelRecordsReply>(`/v1/consumer/wheels/${encodeURIComponent(id)}/records`, query)
  }

  return {
    GetWheel,
    GetWheelMe,
    DrawWheel,
    GetMyWheelRecords,
  }
}

