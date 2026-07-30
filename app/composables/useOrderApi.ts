import type {
  ListOrdersRequest,
  ListOrdersReply,
  CreateOrderRequest,
  CreateOrderReply,
  OrderDetailReply,
  CancelOrderRequest,
  OrderActionReply,
  ConfirmReceiptRequest,
  CardSecretReply,
  PreviewCheckoutRequest,
  PreviewCheckoutReply,
  ListCheckoutCountriesReply,
  ListConsumerPayMethodsReply,
  ListOrderCouponsRequest,
  ListOrderCouponsReply,
  InitiatePaymentRequest,
  InitiatePaymentReply,
  QueryPaymentStatusReply,
  CancelPaymentForOrderRequest,
  SwitchPayMethodRequest,
  PayByBalanceRequest,
  PayByBalanceReply,
  ListAfterSalesRequest,
  ListAfterSalesReply,
  CreateAfterSaleRequest,
  AfterSaleReply,
  InitiateEvidenceUploadRequest,
  InitiateEvidenceUploadReply,
} from '~/generated/api/consumer_bff.pb'

/**
 * 订单 & 支付 & 售后相关 API 封装
 *
 * 对接接口（均需 Auth 除特别标注）：
 *   GET   /v1/consumer/orders                            我的订单列表
 *   POST  /v1/consumer/orders                            提交订单
 *   GET   /v1/consumer/orders/{orderId}                  订单详情
 *   POST  /v1/consumer/orders/{orderId}/cancel           取消订单
 *   POST  /v1/consumer/orders/{orderId}/confirm          确认收货
 *   GET   /v1/consumer/orders/{orderId}/card-secret      查看卡密
 *   POST  /v1/consumer/checkout/preview                  结算预览（只读）
 *   GET   /v1/consumer/checkout/countries                (public) 支付国家选择器
 *   GET   /v1/consumer/checkout/pay-methods              (public) 支付方式列表
 *   POST  /v1/consumer/checkout/coupons                  本单可用券
 *   POST  /v1/consumer/orders/{orderNo}/payments         发起支付
 *   GET   /v1/consumer/payments/{paymentNo}              支付状态轮询
 *   POST  /v1/consumer/orders/{orderNo}/payments/cancel  取消支付
 *   POST  /v1/consumer/orders/{orderNo}/payments/switch  换支付方式
 *   POST  /v1/consumer/orders/{orderNo}/pay-balance      余额支付
 *   GET   /v1/consumer/after-sales                       我的售后列表
 *   POST  /v1/consumer/after-sales                       申请售后
 *   POST  /v1/consumer/after-sales/evidence:initiate     售后凭证上传
 *   GET   /v1/consumer/after-sales/{id}                  售后单详情
 */
export function useOrderApi() {
  const { get, post } = useApi()

  /** 我的订单列表（按页签过滤，支持关键词搜索） */
  function listOrders(params?: Partial<ListOrdersRequest>): Promise<ListOrdersReply> {
    return get<ListOrdersReply>('/v1/consumer/orders', params as Record<string, any>)
  }

  /** 提交订单（金额由服务端重算，不采信前端传值） */
  function createOrder(body: CreateOrderRequest): Promise<CreateOrderReply> {
    return post<CreateOrderReply>('/v1/consumer/orders', body)
  }

  /** 订单详情（非本人订单返 ORDER_NOT_FOUND） */
  function getOrderDetail(orderId: string): Promise<OrderDetailReply> {
    return get<OrderDetailReply>(`/v1/consumer/orders/${orderId}`)
  }

  /** 取消订单（仅待支付态可取消，已锁券自动放回） */
  function cancelOrder(orderId: string, body?: CancelOrderRequest): Promise<OrderActionReply> {
    return post<OrderActionReply>(`/v1/consumer/orders/${orderId}/cancel`, body ?? { orderId })
  }

  /** 确认收货 */
  function confirmReceipt(orderId: string, body?: ConfirmReceiptRequest): Promise<OrderActionReply> {
    return post<OrderActionReply>(`/v1/consumer/orders/${orderId}/confirm`, body ?? { orderId })
  }

  /** 查看卡密（一次性放行，取过即转 masked） */
  function getCardSecret(orderId: string, itemId?: string): Promise<CardSecretReply> {
    return get<CardSecretReply>(`/v1/consumer/orders/${orderId}/card-secret`, itemId ? { itemId } : undefined)
  }

  /** 结算预览（只读，不落库） */
  function previewCheckout(body: PreviewCheckoutRequest): Promise<PreviewCheckoutReply> {
    return post<PreviewCheckoutReply>('/v1/consumer/checkout/preview', body)
  }

  /** 支付国家 / 地区选择器（public） */
  function listCheckoutCountries(): Promise<ListCheckoutCountriesReply> {
    return get<ListCheckoutCountriesReply>('/v1/consumer/checkout/countries')
  }

  /** 支付方式列表（public） */
  function listPayMethods(countryCode?: string): Promise<ListConsumerPayMethodsReply> {
    return get<ListConsumerPayMethodsReply>('/v1/consumer/checkout/pay-methods', countryCode ? { countryCode } : undefined)
  }

  /** 本单可用券：我的持券 ∩ 本单适用 */
  function listOrderCoupons(body: ListOrderCouponsRequest): Promise<ListOrderCouponsReply> {
    return post<ListOrderCouponsReply>('/v1/consumer/checkout/coupons', body)
  }

  /** 发起支付（返回 client_action 供前端跳转/调SDK） */
  function initiatePayment(orderNo: string, body: InitiatePaymentRequest): Promise<InitiatePaymentReply> {
    return post<InitiatePaymentReply>(`/v1/consumer/orders/${orderNo}/payments`, body)
  }

  /** 支付状态轮询 */
  function queryPaymentStatus(paymentNo: string): Promise<QueryPaymentStatusReply> {
    return get<QueryPaymentStatusReply>(`/v1/consumer/payments/${paymentNo}`)
  }

  /** 取消支付（同时作废订单并放回券） */
  function cancelPayment(orderNo: string, body?: CancelPaymentForOrderRequest): Promise<OrderActionReply> {
    return post<OrderActionReply>(`/v1/consumer/orders/${orderNo}/payments/cancel`, body ?? { orderNo })
  }

  /** 换支付方式重试（订单状态不变，仍待支付） */
  function switchPayMethod(orderNo: string, body: SwitchPayMethodRequest): Promise<InitiatePaymentReply> {
    return post<InitiatePaymentReply>(`/v1/consumer/orders/${orderNo}/payments/switch`, body)
  }

  /** 余额支付（校验支付密码 → 折算 USD → 幂等扣钱包） */
  function payByBalance(orderNo: string, body: PayByBalanceRequest): Promise<PayByBalanceReply> {
    return post<PayByBalanceReply>(`/v1/consumer/orders/${orderNo}/pay-balance`, body)
  }

  /** 我的售后列表 */
  function listAfterSales(params?: Partial<ListAfterSalesRequest>): Promise<ListAfterSalesReply> {
    return get<ListAfterSalesReply>('/v1/consumer/after-sales', params as Record<string, any>)
  }

  /** 申请售后 */
  function createAfterSale(body: CreateAfterSaleRequest): Promise<AfterSaleReply> {
    return post<AfterSaleReply>('/v1/consumer/after-sales', body)
  }

  /** 售后凭证上传（初始化预签名 URL） */
  function initiateEvidenceUpload(body: InitiateEvidenceUploadRequest): Promise<InitiateEvidenceUploadReply> {
    return post<InitiateEvidenceUploadReply>('/v1/consumer/after-sales/evidence:initiate', body)
  }

  /** 售后单详情 */
  function getAfterSale(id: string): Promise<AfterSaleReply> {
    return get<AfterSaleReply>(`/v1/consumer/after-sales/${id}`)
  }

  return {
    listOrders,
    createOrder,
    getOrderDetail,
    cancelOrder,
    confirmReceipt,
    getCardSecret,
    previewCheckout,
    listCheckoutCountries,
    listPayMethods,
    listOrderCoupons,
    initiatePayment,
    queryPaymentStatus,
    cancelPayment,
    switchPayMethod,
    payByBalance,
    listAfterSales,
    createAfterSale,
    initiateEvidenceUpload,
    getAfterSale,
  }
}
