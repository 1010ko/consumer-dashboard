import type {
  ListCouponsRequest,
  ListCouponsReply,
  ListAvailableCouponsReply,
  CouponItem,
  ClaimCouponRequest,
} from '~/generated/api/consumer_bff.pb'

/**
 * 优惠券相关 API 封装
 *
 * 对接接口：
 *   GET  /v1/consumer/coupons                        (auth)   我的券（available/used/expired）
 *   GET  /v1/consumer/coupons/available              (auth)   领券中心：当前用户可领的券集
 *   POST /v1/consumer/coupons/{couponId}/claim       (auth)   领券
 */
export function useCouponApi() {
  const { get, post } = useApi()

  /**
   * 我的券列表
   * rpc ListCoupons (ListCouponsRequest) returns (ListCouponsReply)
   * @param tab  'available' | 'used' | 'expired'（不传 = available）
   */
  function listCoupons(tab?: string): Promise<ListCouponsReply> {
    return get<ListCouponsReply>('/v1/consumer/coupons', tab ? { tab } : undefined)
  }

  /**
   * 领券中心：当前用户在该地区可领的券集
   * rpc ListAvailableCoupons (ListAvailableCouponsRequest) returns (ListAvailableCouponsReply)
   */
  function listAvailableCoupons(): Promise<ListAvailableCouponsReply> {
    return get<ListAvailableCouponsReply>('/v1/consumer/coupons/available')
  }

  /**
   * 领券（COUPON_CLAIM_LIMIT_REACHED / COUPON_NOT_CLAIMABLE 等错误码原样冒泡）
   * rpc ClaimCoupon (ClaimCouponRequest) returns (CouponItem)
   */
  function claimCoupon(couponId: string): Promise<CouponItem> {
    return post<CouponItem>(`/v1/consumer/coupons/${couponId}/claim`, { couponId })
  }

  return { listCoupons, listAvailableCoupons, claimCoupon }
}
