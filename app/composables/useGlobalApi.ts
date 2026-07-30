import type {
  ListRegionsReply,
  ListLanguagesReply,
  FxRatesReply,
  PolicyDocReply,
} from '~/generated/api/consumer_bff.pb'

/**
 * 全局公共 API 封装（均为 public，无需 Token）
 *
 * 对接接口：
 *   GET /v1/consumer/site/regions       站点地区下拉（已启用国家集 + 币种）
 *   GET /v1/consumer/site/languages     站点语言下拉（已启用语言集）
 *   GET /v1/consumer/fx-rates           汇率表（仅展示用，实付以服务端计算为准）
 *   GET /v1/consumer/site/policies/{docKey}  协议 / 政策文档
 */
export function useGlobalApi() {
  const { get } = useApi()

  /**
   * 站点地区下拉（供访客切地区）
   * rpc ListRegions (ListRegionsRequest) returns (ListRegionsReply)
   */
  function listRegions(): Promise<ListRegionsReply> {
    return get<ListRegionsReply>('/v1/consumer/site/regions')
  }

  /**
   * 站点语言下拉（供访客切语言）
   * rpc ListLanguages (ListLanguagesRequest) returns (ListLanguagesReply)
   */
  function listLanguages(): Promise<ListLanguagesReply> {
    return get<ListLanguagesReply>('/v1/consumer/site/languages')
  }

  /**
   * 汇率表（结算页 & 充值页展示折算源，放大 1e8 的整数汇率）
   * 注意：仅用于展示「约合 ₱xxx」，实付金额以 PreviewCheckout / CreateRecharge 返回的 pay_amount 为准
   * rpc GetFxRates (GetFxRatesRequest) returns (FxRatesReply)
   */
  function getFxRates(): Promise<FxRatesReply> {
    return get<FxRatesReply>('/v1/consumer/fx-rates')
  }

  /**
   * 协议 / 政策文档（public）
   * rpc GetPolicyDocument (GetPolicyDocRequest) returns (PolicyDocReply)
   * @param docKey  文档标识（如 'terms' / 'privacy'）
   */
  function getPolicyDocument(docKey: string): Promise<PolicyDocReply> {
    return get<PolicyDocReply>(`/v1/consumer/site/policies/${docKey}`)
  }

  return { listRegions, listLanguages, getFxRates, getPolicyDocument }
}
