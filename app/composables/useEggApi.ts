import type {
  ConsumerEggBFF,
  EggActivity,
  EggDrawRequest,
  EggGetRequest,
  EggMeReply,
  EggRecord,
  EggRecordsReply,
  EggRecordsRequest,
} from '~/generated/api/consumer_egg.pb'

/**
 * 砸金蛋消费端 API 封装
 * 实现 ConsumerEggBFF 接口定义，严格对应 v1/consumer_egg.proto
 */
export function useEggApi(): ConsumerEggBFF {
  const { get, post } = useApi()

  /**
   * 砸金蛋活动详情：仅当前商城可访问，金蛋按 position 升序返回
   * GET /v1/consumer/eggs/{id}
   */
  async function GetEgg(request: EggGetRequest): Promise<EggActivity> {
    const id = request.id || 'default'
    return await get<EggActivity>(`/v1/consumer/eggs/${encodeURIComponent(id)}`)
  }

  /**
   * 本人当日剩余砸蛋次数
   * GET /v1/consumer/eggs/{id}/me
   */
  async function GetEggMe(request: EggGetRequest): Promise<EggMeReply> {
    const id = request.id || 'default'
    return await get<EggMeReply>(`/v1/consumer/eggs/${encodeURIComponent(id)}/me`)
  }

  /**
   * 砸蛋抽奖：服务端决定中奖金蛋，前端按返回位置播放动画；同一 request_id 重试返回原结果
   * POST /v1/consumer/eggs/{id}/draw
   * 严格遵循 Protobuf 字段映射，传递 requestId 与 revision
   */
  async function DrawEgg(request: EggDrawRequest): Promise<EggRecord> {
    const id = request.id || 'default'
    return await post<EggRecord>(`/v1/consumer/eggs/${encodeURIComponent(id)}/draw`, {
      requestId: request.requestId,
      revision: request.revision,
    })
  }

  /**
   * 本人砸金蛋中奖记录：限定当前商城和当前用户
   * GET /v1/consumer/eggs/{id}/records
   */
  async function GetMyEggRecords(request: EggRecordsRequest): Promise<EggRecordsReply> {
    const id = request.id || 'default'
    const query = {
      page: request.page || 1,
      pageSize: request.pageSize || 20,
      page_size: request.pageSize || 20,
    }
    return await get<EggRecordsReply>(`/v1/consumer/eggs/${encodeURIComponent(id)}/records`, query)
  }

  return {
    GetEgg,
    GetEggMe,
    DrawEgg,
    GetMyEggRecords,
  }
}

