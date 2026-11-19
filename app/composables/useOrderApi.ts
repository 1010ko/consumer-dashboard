import type {
  CancelOrderRequest,
  CancelPaymentForOrderRequest,
  CardSecretReply,
  CreateOrderReply,
  InitiatePaymentReply,
  InitiatePaymentRequest,
  ListCheckoutCountriesReply,
  ListConsumerPayMethodsReply,
  ListOrderCouponsReply,
  ListOrderPayCampaignsReply,
  ListOrdersReply,
  ListOrdersRequest,
  OrderActionReply,
  OrderDetailReply,
  PreviewCheckoutReply,
  QueryPaymentStatusReply,
  SwitchPayMethodRequest,
} from '~/generated/v1/consumer_bff.pb'
import type {
  StoreCheckoutRequest,
  StoreCreateOrderRequest,
} from '~/types/store'

/**
 * 订单 & 支付相关 API 封装
 *
 * 商城结算三件（按商城 slug 走 store 路径）：
 *   POST  /v1/consumer/stores/{slug}/checkout/preview     结算预览（只读）
 *   POST  /v1/consumer/stores/{slug}/checkout/coupons     本单可用券
 *   POST  /v1/consumer/stores/{slug}/orders               提交商城订单
 *
 * 其余订单/支付接口不带 slug：consumer-bff 按 Host / X-Store-Slug 认当前商城，
 * 只返回本商城的订单：
 *   GET   /v1/consumer/orders                            我的订单列表
 *   GET   /v1/consumer/orders/{orderId}                  订单详情
 *   POST  /v1/consumer/orders/{orderId}/cancel           取消订单
 *   GET   /v1/consumer/orders/{orderId}/card-secret      查看卡密
 *   GET   /v1/consumer/checkout/countries                (public) 支付国家选择器
 *   GET   /v1/consumer/checkout/pay-methods              (public) 支付方式列表
 *   POST  /v1/consumer/orders/{orderNo}/payments         发起支付
 *   GET   /v1/consumer/payments/{paymentNo}              支付状态轮询
 *   POST  /v1/consumer/orders/{orderNo}/payments/cancel  取消支付
 *   POST  /v1/consumer/orders/{orderNo}/payments/switch  换支付方式
 *
 * 余额支付**没有**单独的端点：它在后端是一个普通支付方式，和三方支付共用「发起支付」。
 */
export function useOrderApi() {
  const { get, post } = useApi()
  const storeContext = useStoreContext()
  const ads = useAdTracking()

  /** 我的订单列表（按页签过滤，支持关键词搜索） */
  function listOrders(params?: Partial<ListOrdersRequest>): Promise<ListOrdersReply> {
    return get<ListOrdersReply>('/v1/consumer/orders', params as Record<string, any>)
  }

  /** 提交商城订单（金额由服务端重算，不采信前端传值；clientToken 防重复提交） */
  function createOrder(body: StoreCreateOrderRequest): Promise<CreateOrderReply> {
    // 投放归因（M1）：带上本商城的首触点；没有时服务端回退到该用户的注册归因
    // 回传匹配信息（同意状态 / fbp / fbc / 当前页地址）由 trade 决定是否使用：未同意时一律丢弃
    return post<CreateOrderReply>(storeContext.apiPath('/orders'), { ...body, ...ads.orderMatch(), adTouchId: body.adTouchId || ads.currentTouchId() || undefined })
  }

  /** 订单详情（非本人 / 非本商城订单返 ORDER_NOT_FOUND） */
  function getOrderDetail(orderId: string): Promise<OrderDetailReply> {
    return get<OrderDetailReply>(`/v1/consumer/orders/${encodeURIComponent(orderId)}`)
  }

  /** 取消订单（仅待支付态可取消，已锁券自动放回） */
  function cancelOrder(orderId: string, body?: CancelOrderRequest): Promise<OrderActionReply> {
    return post<OrderActionReply>(`/v1/consumer/orders/${encodeURIComponent(orderId)}/cancel`, body ?? { orderId })
  }

  /** 查看卡密（一次性放行，取过即转 masked） */
  function getCardSecret(orderId: string, itemId?: string): Promise<CardSecretReply> {
    return get<CardSecretReply>(
      `/v1/consumer/orders/${encodeURIComponent(orderId)}/card-secret`,
      itemId ? { itemId } : undefined,
    )
  }
  /**
   * 显示卡密明文（X6）：
   * 游客无登录密码，以已验签且匹配订单归属的游客 Token 授权查看（password 传空串）；会员仍需登录密码二次验证。
   */
  function revealCardSecret(orderId: string, itemId: string, password = ''): Promise<CardSecretReply> {
    return post<CardSecretReply>(
      `/v1/consumer/orders/${encodeURIComponent(orderId)}/card-secret/reveal`,
      { itemId, password },
    )
  }


  /** 商城结算预览（只读，不落库） */
  function previewCheckout(body: StoreCheckoutRequest): Promise<PreviewCheckoutReply> {
    return post<PreviewCheckoutReply>(storeContext.apiPath('/checkout/preview'), body)
  }

  /** 支付国家 / 地区选择器（public）：只含当前商城能付的国家 */
  function listCheckoutCountries(): Promise<ListCheckoutCountriesReply> {
    return get<ListCheckoutCountriesReply>('/v1/consumer/checkout/countries')
  }

  /** 支付方式列表（public） */
  function listPayMethods(countryCode?: string): Promise<ListConsumerPayMethodsReply> {
    return get<ListConsumerPayMethodsReply>(
      '/v1/consumer/checkout/pay-methods',
      countryCode ? { countryCode } : undefined,
    )
  }

  /** 本单可用券：本商户、适用本商城、本单能抵扣的「我的券」 */
  function listOrderCoupons(body: StoreCheckoutRequest): Promise<ListOrderCouponsReply> {
    return post<ListOrderCouponsReply>(storeContext.apiPath('/checkout/coupons'), body)
  }

  /** 本单各支付方式的支付活动试算（只读，不占预算；登录会员才算得出减免） */
  function listOrderPayCampaigns(orderNo: string, methodCodes: string[]): Promise<ListOrderPayCampaignsReply> {
    return get<ListOrderPayCampaignsReply>(
      `/v1/consumer/orders/${encodeURIComponent(orderNo)}/pay-campaigns`,
      { methodCodes },
    )
  }

  /** 发起支付（返回 client_action 供前端跳转/调SDK） */
  function initiatePayment(orderNo: string, body: InitiatePaymentRequest): Promise<InitiatePaymentReply> {
    return post<InitiatePaymentReply>(`/v1/consumer/orders/${encodeURIComponent(orderNo)}/payments`, body)
  }

  /** 支付状态轮询 */
  function queryPaymentStatus(paymentNo: string): Promise<QueryPaymentStatusReply> {
    return get<QueryPaymentStatusReply>(`/v1/consumer/payments/${encodeURIComponent(paymentNo)}`)
  }

  /** 取消支付（同时作废订单并放回券） */
  function cancelPayment(orderNo: string, body?: CancelPaymentForOrderRequest): Promise<OrderActionReply> {
    return post<OrderActionReply>(
      `/v1/consumer/orders/${encodeURIComponent(orderNo)}/payments/cancel`,
      body ?? { orderNo },
    )
  }

  /** 换支付方式重试（订单状态不变，仍待支付） */
  function switchPayMethod(orderNo: string, body: SwitchPayMethodRequest): Promise<InitiatePaymentReply> {
    return post<InitiatePaymentReply>(`/v1/consumer/orders/${encodeURIComponent(orderNo)}/payments/switch`, body)
  }

  return {
    listOrders,
    createOrder,
    getOrderDetail,
    cancelOrder,
    getCardSecret,
    revealCardSecret,
    previewCheckout,
    listCheckoutCountries,
    listPayMethods,
    listOrderCoupons,
    listOrderPayCampaigns,
    initiatePayment,
    queryPaymentStatus,
    cancelPayment,
    switchPayMethod,
  }
}
