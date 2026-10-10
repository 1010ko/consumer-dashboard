import type { StoreBrowseHistoryReply, StoreMutationReply } from '~/types/store'
import type { StorefrontProductCard } from '~/utils/storefront-adapters'

/** 足迹条目：productId 即商城商品 ID；product 为商品卡片，商品已不可见时为空（仍可删除）。 */
export interface StorefrontHistoryItem {
  productId: string
  product?: StorefrontProductCard
  browsedAt: string
  region: string
}

/**
 * 浏览足迹 API 封装（按当前商城隔离，对象是商城商品）
 *
 * 对接接口：
 *   GET    /v1/consumer/stores/{slug}/browse-history      (auth)  本商城在 X-Region 地区的足迹，按最近浏览时间倒序
 *   DELETE /v1/consumer/stores/{slug}/browse-history      (auth)  物理删除指定足迹；store_product_ids 必填
 *   DELETE /v1/consumer/stores/{slug}/browse-history/all  (auth)  物理清空本商城在 X-Region 地区的全部足迹
 */
export function useBrowseHistoryApi() {
  const { get, del } = useApi()
  const storeContext = useStoreContext()
  const productApi = useProductApi()

  /**
   * 足迹列表（按最近浏览时间倒序）
   */
  async function listBrowseHistory(params?: { page?: number, pageSize?: number }): Promise<{ items: StorefrontHistoryItem[], total: string }> {
    const reply = await get<StoreBrowseHistoryReply>(storeContext.apiPath('/browse-history'), {
      page: params?.page || 1,
      pageSize: params?.pageSize || 20,
    })
    const items = reply.items ?? []
    const cards = await productApi.normalizeCards(items.flatMap(item => (item.product ? [item.product] : [])))
    const byId = new Map(cards.map(card => [card.storeProductId, card]))
    return {
      total: String(reply.total ?? '0'),
      items: items.map(item => ({
        productId: String(item.storeProductId),
        product: byId.get(String(item.storeProductId)),
        browsedAt: String(item.browsedAt ?? ''),
        region: String(item.region || ''),
      })),
    }
  }

  /**
   * 物理删除指定足迹；可传一个或多个商城商品 ID
   */
  function deleteBrowseHistory(storeProductIds: string[]): Promise<StoreMutationReply> {
    return del<StoreMutationReply>(storeContext.apiPath('/browse-history'), {
      query: { storeProductIds },
    })
  }

  /**
   * 物理清空本商城在 X-Region 地区的全部足迹
   */
  function clearBrowseHistory(): Promise<StoreMutationReply> {
    return del<StoreMutationReply>(storeContext.apiPath('/browse-history/all'))
  }

  return {
    listBrowseHistory,
    deleteBrowseHistory,
    clearBrowseHistory,
  }
}
