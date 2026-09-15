import type {
  ListCouponsReply,
} from '~/generated/api/consumer_bff.pb'

/**
 * 优惠券相关 API 封装
 *
 * 对接接口：
 *   GET  /v1/consumer/coupons                        (auth)   我的券（available/used/expired）
 */
export function useCouponApi() {
  const { get } = useApi()

  /**
   * 我的券列表
   * rpc ListCoupons (ListCouponsRequest) returns (ListCouponsReply)
   * @param tab  'available' | 'used' | 'expired'（不传 = available）
   */
  function listCoupons(tab?: string): Promise<ListCouponsReply> {
    return get<ListCouponsReply>('/v1/consumer/coupons', tab ? { tab } : undefined)
  }

  return { listCoupons }
}
