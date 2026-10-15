import type {
  CouponItem,
  ListAvailableCouponsReply,
  ListCouponsReply,
} from '~/generated/api/consumer_bff.pb'

export type ConsumerCoupon = CouponItem & { source?: string; userCouponId?: string }
type ConsumerCouponsReply = Omit<ListCouponsReply, 'items'> & { items: ConsumerCoupon[] }

/**
 * 优惠券相关 API 封装（券归商户：只看、只领当前商城适用的券，商城由 X-Store-Slug / Host 决定）
 *
 * 对接接口：
 *   GET  /v1/consumer/coupons                        (auth)   我的券（available/used/expired）
 *   GET  /v1/consumer/coupons/available              (auth)   领券中心可领券
 *   POST /v1/consumer/coupons/{coupon_id}/claim      (auth)   领券
 */
export function useCouponApi() {
  const { get, post } = useApi()

  /**
   * 我的券列表
   * rpc ListCoupons (ListCouponsRequest) returns (ListCouponsReply)
   * @param tab  'available' | 'used' | 'expired'（不传 = available）
   */
  function listCoupons(tab?: string): Promise<ConsumerCouponsReply> {
    return get<ConsumerCouponsReply>('/v1/consumer/coupons', tab ? { tab } : undefined)
  }

  /** 领券中心：当前商城可领、且未达领取上限的券 */
  function listAvailableCoupons(): Promise<ListAvailableCouponsReply> {
    return get<ListAvailableCouponsReply>('/v1/consumer/coupons/available')
  }

  /** 领券：已达上限 / 已抢光等由后端错误码说明 */
  function claimCoupon(couponId: string): Promise<CouponItem> {
    return post<CouponItem>(`/v1/consumer/coupons/${encodeURIComponent(couponId)}/claim`, {})
  }

  return { listCoupons, listAvailableCoupons, claimCoupon }
}
