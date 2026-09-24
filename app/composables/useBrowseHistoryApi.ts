import type {
  ListBrowseHistoryRequest,
  ListBrowseHistoryReply,
  BrowseHistoryMutationReply,
} from '~/generated/api/consumer_bff.pb'

/**
 * 浏览足迹 API 封装
 *
 * 对接接口：
 *   GET    /v1/consumer/browse-history      (auth)  当前登录用户在 X-Region 地区的足迹列表，按最近浏览时间倒序
 *   DELETE /v1/consumer/browse-history      (auth)  物理删除 X-Region 地区的指定足迹；product_ids 必填
 *   DELETE /v1/consumer/browse-history/all  (auth)  物理清空当前登录用户在 X-Region 地区的全部足迹
 */
export function useBrowseHistoryApi() {
  const { get, del } = useApi()

  /**
   * 足迹列表（按最近浏览时间倒序）
   */
  function listBrowseHistory(params?: Partial<ListBrowseHistoryRequest>): Promise<ListBrowseHistoryReply> {
    return get<ListBrowseHistoryReply>('/v1/consumer/browse-history', params as Record<string, any>)
  }

  /**
   * 物理删除 X-Region 地区的指定足迹；product_ids 必填，可传一个或多个商品 ID
   */
  function deleteBrowseHistory(productIds: string[]): Promise<BrowseHistoryMutationReply> {
    return del<BrowseHistoryMutationReply>('/v1/consumer/browse-history', {
      query: { product_ids: productIds, productIds },
      body: { productIds, product_ids: productIds },
    })
  }

  /**
   * 物理清空当前登录用户在 X-Region 地区的全部足迹
   */
  function clearBrowseHistory(): Promise<BrowseHistoryMutationReply> {
    return del<BrowseHistoryMutationReply>('/v1/consumer/browse-history/all')
  }

  return {
    listBrowseHistory,
    deleteBrowseHistory,
    clearBrowseHistory,
  }
}
