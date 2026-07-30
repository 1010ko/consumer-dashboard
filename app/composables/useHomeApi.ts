import type {
  HomepageReply,
  GetHomepageRequest,
  SearchSuggestionsReply,
  GetSearchSuggestionsRequest,
} from '~/generated/api/consumer_bff.pb'

/**
 * 首页相关 API 封装
 *
 * 对接接口（均为 public，无需 Token）：
 *   GET /v1/consumer/homepage                         - 首页聚合（banner + 板块 + 板块内商品）
 *   GET /v1/consumer/homepage/search-suggestions      - 热词推荐
 */
export function useHomeApi() {
  const { get } = useApi()

  /**
   * 首页聚合：一次返回 banner + 板块 + 板块内商品
   * rpc GetHomepage (GetHomepageRequest) returns (HomepageReply)
   */
  function getHomepage(_payload?: GetHomepageRequest): Promise<HomepageReply> {
    return get<HomepageReply>('/v1/consumer/homepage')
  }

  /**
   * 获取搜索热词推荐
   * rpc GetSearchSuggestions (GetSearchSuggestionsRequest) returns (SearchSuggestionsReply)
   */
  function getSearchSuggestions(payload?: GetSearchSuggestionsRequest): Promise<SearchSuggestionsReply> {
    return get<SearchSuggestionsReply>('/v1/consumer/homepage/search-suggestions', payload as Record<string, any>)
  }

  return { getHomepage, getSearchSuggestions }
}
