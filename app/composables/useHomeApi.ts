import type {
  BannersReply,
  GetBannersRequest,
  HomeSectionsReply,
  GetHomeSectionsRequest,
  HomeProductsReply,
  GetHomeProductsRequest,
  SearchSuggestionsReply,
  GetSearchSuggestionsRequest,
} from '~/generated/api/consumer_bff.pb'

/**
 * 首页相关 API 封装
 *
 * 对接接口（均为 public，无需 Token）：
 *   GET /v1/consumer/homepage/banners              - 轮播 Banner
 *   GET /v1/consumer/homepage/sections             - 首页分区列表
 *   GET /v1/consumer/homepage/products             - 分区商品
 *   GET /v1/consumer/homepage/search-suggestions  - 热词推荐
 */
export function useHomeApi() {
  const { get } = useApi()

  /**
   * 获取 Banner 列表
   * rpc GetBanners (GetBannersRequest) returns (BannersReply)
   */
  function getBanners(_payload?: GetBannersRequest): Promise<BannersReply> {
    return get<BannersReply>('/v1/consumer/homepage/banners')
  }

  /**
   * 获取首页分区列表（section 导航）
   * rpc GetHomeSections (GetHomeSectionsRequest) returns (HomeSectionsReply)
   */
  function getHomeSections(_payload?: GetHomeSectionsRequest): Promise<HomeSectionsReply> {
    return get<HomeSectionsReply>('/v1/consumer/homepage/sections')
  }

  /**
   * 获取分区商品列表
   * rpc GetHomeProducts (GetHomeProductsRequest) returns (HomeProductsReply)
   * @param sectionId  分区 ID
   * @param limit      每次加载数量，默认 8
   * @param region     地区代码，如 'HK'
   */
  function getHomeProducts(payload: GetHomeProductsRequest): Promise<HomeProductsReply> {
    return get<HomeProductsReply>('/v1/consumer/homepage/products', payload as Record<string, any>)
  }

  /**
   * 获取搜索热词推荐
   * rpc GetSearchSuggestions (GetSearchSuggestionsRequest) returns (SearchSuggestionsReply)
   */
  function getSearchSuggestions(_payload?: GetSearchSuggestionsRequest): Promise<SearchSuggestionsReply> {
    return get<SearchSuggestionsReply>('/v1/consumer/homepage/search-suggestions')
  }

  return { getBanners, getHomeSections, getHomeProducts, getSearchSuggestions }
}
