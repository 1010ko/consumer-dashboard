import type {
  ListAfterSalesRequest,
  ListAfterSalesReply,
  AfterSaleReply,
  CreateAfterSaleRequest,
  InitiateEvidenceUploadRequest,
  InitiateEvidenceUploadReply,
} from '~/generated/api/consumer_bff.pb'

/**
 * 售后相关 API 封装
 *
 * 对接接口（均需 Auth）：
 *   GET  /v1/consumer/after-sales                         我的售后列表
 *   POST /v1/consumer/after-sales                         申请售后
 *   GET  /v1/consumer/after-sales/{id}                    售后单详情
 *   POST /v1/consumer/after-sales/evidence:initiate       凭证上传（获取预签名 PUT URL）
 */
export function useAfterSaleApi() {
  const { get, post } = useApi()

  /**
   * 我的售后列表
   * rpc ListAfterSales (ListAfterSalesRequest) returns (ListAfterSalesReply)
   */
  function listAfterSales(params?: Partial<ListAfterSalesRequest>): Promise<ListAfterSalesReply> {
    return get<ListAfterSalesReply>('/v1/consumer/after-sales', params as Record<string, any>)
  }

  /**
   * 申请售后（先调 initiateEvidenceUpload 上传凭证，拿到 file_id 再传进来）
   * rpc CreateAfterSale (CreateAfterSaleRequest) returns (AfterSaleReply)
   */
  function createAfterSale(body: CreateAfterSaleRequest): Promise<AfterSaleReply> {
    return post<AfterSaleReply>('/v1/consumer/after-sales', body)
  }

  /**
   * 售后单详情（归属校验在 order 域完成；凭证 URL 已回填）
   * rpc GetAfterSale (GetAfterSaleRequest) returns (AfterSaleReply)
   */
  function getAfterSale(id: string): Promise<AfterSaleReply> {
    return get<AfterSaleReply>(`/v1/consumer/after-sales/${id}`)
  }

  /**
   * 售后凭证上传：返回 file_id + 预签名 PUT URL
   * 字节由前端直传对象存储（不经 BFF）
   * rpc InitiateEvidenceUpload (InitiateEvidenceUploadRequest) returns (InitiateEvidenceUploadReply)
   */
  function initiateEvidenceUpload(body: InitiateEvidenceUploadRequest): Promise<InitiateEvidenceUploadReply> {
    return post<InitiateEvidenceUploadReply>('/v1/consumer/after-sales/evidence:initiate', body)
  }

  return { listAfterSales, createAfterSale, getAfterSale, initiateEvidenceUpload }
}
