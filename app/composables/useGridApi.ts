import type {
  ConsumerGridBFF,
  GridActivity,
  GridDrawRequest,
  GridGetRequest,
  GridMeReply,
  GridRecord,
  GridRecordsReply,
  GridRecordsRequest,
} from '~/generated/api/consumer_grid.pb'

/**
 * 九宫格抽奖消费端 API 封装
 * 实现 ConsumerGridBFF 接口定义，严格对应 v1/consumer_grid.proto
 */
export function useGridApi(): ConsumerGridBFF {
  const { get, post } = useApi()

  /**
   * 九宫格活动详情：仅当前商城可访问，格子按 position 升序返回
   * GET /v1/consumer/grids/{id}
   */
  async function GetGrid(request: GridGetRequest): Promise<GridActivity> {
    const id = request.id || 'default'
    return await get<GridActivity>(`/v1/consumer/grids/${encodeURIComponent(id)}`)
  }

  /**
   * 本人当日剩余九宫格抽奖次数
   * GET /v1/consumer/grids/{id}/me
   */
  async function GetGridMe(request: GridGetRequest): Promise<GridMeReply> {
    const id = request.id || 'default'
    return await get<GridMeReply>(`/v1/consumer/grids/${encodeURIComponent(id)}/me`)
  }

  /**
   * 九宫格抽奖：服务端决定中奖格子，前端按返回位置播放动画；同一 request_id 重试返回原结果
   * POST /v1/consumer/grids/{id}/draw
   * 严格遵循 Protobuf 字段映射，传递 requestId 与 revision
   */
  async function DrawGrid(request: GridDrawRequest): Promise<GridRecord> {
    const id = request.id || 'default'
    return await post<GridRecord>(`/v1/consumer/grids/${encodeURIComponent(id)}/draw`, {
      requestId: request.requestId,
      revision: request.revision,
    })
  }

  /**
   * 本人九宫格中奖记录：限定当前商城和当前用户
   * GET /v1/consumer/grids/{id}/records
   */
  async function GetMyGridRecords(request: GridRecordsRequest): Promise<GridRecordsReply> {
    const id = request.id || 'default'
    const query = {
      page: request.page || 1,
      pageSize: request.pageSize || 20,
      page_size: request.pageSize || 20,
    }
    return await get<GridRecordsReply>(`/v1/consumer/grids/${encodeURIComponent(id)}/records`, query)
  }

  return {
    GetGrid,
    GetGridMe,
    DrawGrid,
    GetMyGridRecords,
  }
}

