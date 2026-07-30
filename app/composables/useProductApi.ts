import type {
  ListConsumerProductsRequest,
  ListConsumerProductsReply,
  ConsumerProductDetailReply,
  GetConsumerProductDetailRequest,
  ListRelatedProductsReply,
  GetElementOptionsReply,
  GetElementOptionsRequest,
  AddFavoriteRequest,
  RemoveFavoriteRequest,
  FavoriteReply,
  ListFavoritesRequest,
  ListFavoritesReply,
  ListConsumerCategoriesReply,
  OrderElementDescriptorReply,
  GetOrderElementDescriptorRequest,
} from '~/generated/api/consumer_bff.pb'

/**
 * 商品相关 API 封装
 *
 * 对接接口：
 *   GET    /v1/consumer/products                                (public)  商品列表
 *   GET    /v1/consumer/products/{productId}                    (public)  商品详情
 *   GET    /v1/consumer/products/{productId}/related            (public)  相关推荐
 *   GET    /v1/consumer/products/{productId}/order-elements     (public)  下单要素描述符
 *   GET    /v1/consumer/products/{productId}/element-options    (public)  要素选项（LOOKUP型）
 *   POST   /v1/consumer/products/{productId}/favorites          (auth)    收藏
 *   DELETE /v1/consumer/products/{productId}/favorites          (auth)    取消收藏
 *   GET    /v1/consumer/favorites                               (auth)    我的收藏列表
 *   GET    /v1/consumer/categories                              (public)  分类列表
 */
export function useProductApi() {
  const { get, post, del } = useApi()

  /**
   * 商品列表（只返上架商品，支持关键词 / 分类筛选，图片 URL 已回填）
   */
  function listProducts(params?: Partial<ListConsumerProductsRequest>): Promise<ListConsumerProductsReply> {
    return get<ListConsumerProductsReply>('/v1/consumer/products', params as Record<string, any>)
  }

  /**
   * 商品详情（含 SKU 规格、图集、下单要素）
   */
  function getProductDetail(productId: string): Promise<ConsumerProductDetailReply> {
    return get<ConsumerProductDetailReply>(`/v1/consumer/products/${productId}`)
  }

  /**
   * 相关推荐：同分类同地区的其它上架商品，最多 8 个
   */
  function listRelatedProducts(productId: string): Promise<ListRelatedProductsReply> {
    return get<ListRelatedProductsReply>(`/v1/consumer/products/${productId}/related`)
  }

  /**
   * 某商品的下单要素描述符（字段集 + 控件类型 + 校验规则 + 字段间依赖）
   */
  function getOrderElementDescriptor(productId: string): Promise<OrderElementDescriptorReply> {
    return get<OrderElementDescriptorReply>(`/v1/consumer/products/${productId}/order-elements`)
  }

  /**
   * 要素选项：LOOKUP 型字段的可选项（如区服 / 大区）
   */
  function getElementOptions(productId: string, atomCode: string): Promise<GetElementOptionsReply> {
    return get<GetElementOptionsReply>(`/v1/consumer/products/${productId}/element-options`, { atomCode })
  }

  /**
   * 收藏商品
   */
  function addFavorite(productId: string): Promise<FavoriteReply> {
    return post<FavoriteReply>(`/v1/consumer/products/${productId}/favorites`, { productId })
  }

  /**
   * 取消收藏（幂等，未收藏时不报错）
   */
  function removeFavorite(productId: string): Promise<FavoriteReply> {
    return del<FavoriteReply>(`/v1/consumer/products/${productId}/favorites`)
  }

  /**
   * 我的收藏列表（回填商品名 / 图 / 价）
   */
  function listFavorites(params?: Partial<ListFavoritesRequest>): Promise<ListFavoritesReply> {
    return get<ListFavoritesReply>('/v1/consumer/favorites', params as Record<string, any>)
  }

  /**
   * 分类列表（public，未登录也可访问）
   */
  function listCategories(): Promise<ListConsumerCategoriesReply> {
    return get<ListConsumerCategoriesReply>('/v1/consumer/categories')
  }

  return {
    listProducts,
    getProductDetail,
    listRelatedProducts,
    getOrderElementDescriptor,
    getElementOptions,
    addFavorite,
    removeFavorite,
    listFavorites,
    listCategories,
  }
}
