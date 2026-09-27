import type {
  CancelOrderRequest,
  CancelPaymentForOrderRequest,
  CardSecretReply,
  InitiatePaymentReply,
  InitiatePaymentRequest,
  ListCheckoutCountriesReply,
  ListConsumerPayMethodsReply,
  ListOrderCouponsReply,
  ListOrdersReply,
  ListOrdersRequest,
  OrderActionReply,
  OrderDetailReply,
  QueryPaymentStatusReply,
  SwitchPayMethodRequest,
} from '~/generated/api/consumer_bff.pb'
import type {
  StoreCheckoutRequest,
  StoreCheckoutUnavailableReply,
} from '~/types/store'

function unsupportedFeature(message: string, reason: string): Error & { reason: string; status: number } {
  const error = new Error(message) as Error & { reason: string; status: number }
  error.reason = reason
  error.status = 501
  return error
}

export function useOrderApi() {
  const { get, post } = useApi()
  const storeContext = useStoreContext()
  const { t } = useI18n()

  function ordersUnavailable<T>(): Promise<T> {
    return Promise.reject(unsupportedFeature(
      t('storeContext.features.ordersUnavailable'),
      'STORE_ORDERS_NOT_AVAILABLE',
    ))
  }

  function listOrders(_params?: Partial<ListOrdersRequest>): Promise<ListOrdersReply> {
    return ordersUnavailable()
  }

  function createOrder(body: StoreCheckoutRequest): Promise<StoreCheckoutUnavailableReply> {
    return post<StoreCheckoutUnavailableReply>(storeContext.apiPath('/orders'), body)
  }

  function getOrderDetail(_orderId: string): Promise<OrderDetailReply> {
    return ordersUnavailable()
  }

  function cancelOrder(_orderId: string, _body?: CancelOrderRequest): Promise<OrderActionReply> {
    return ordersUnavailable()
  }

  function getCardSecret(_orderId: string, _itemId?: string): Promise<CardSecretReply> {
    return ordersUnavailable()
  }

  function previewCheckout(body: StoreCheckoutRequest): Promise<StoreCheckoutUnavailableReply> {
    return post<StoreCheckoutUnavailableReply>(
      storeContext.apiPath('/checkout/preview'),
      body,
    )
  }

  function listCheckoutCountries(): Promise<ListCheckoutCountriesReply> {
    return get<ListCheckoutCountriesReply>('/v1/consumer/checkout/countries')
  }

  function listPayMethods(countryCode?: string): Promise<ListConsumerPayMethodsReply> {
    return get<ListConsumerPayMethodsReply>(
      '/v1/consumer/checkout/pay-methods',
      countryCode ? { countryCode } : undefined,
    )
  }

  function listOrderCoupons(_body: StoreCheckoutRequest): Promise<ListOrderCouponsReply> {
    return Promise.reject(unsupportedFeature(
      t('storeContext.features.checkoutCouponsUnavailable'),
      'STORE_CHECKOUT_COUPONS_UNAVAILABLE',
    ))
  }

  function initiatePayment(_orderNo: string, _body: InitiatePaymentRequest): Promise<InitiatePaymentReply> {
    return ordersUnavailable()
  }

  function queryPaymentStatus(paymentNo: string): Promise<QueryPaymentStatusReply> {
    return get<QueryPaymentStatusReply>(`/v1/consumer/payments/${encodeURIComponent(paymentNo)}`)
  }

  function cancelPayment(_orderNo: string, _body?: CancelPaymentForOrderRequest): Promise<OrderActionReply> {
    return ordersUnavailable()
  }

  function switchPayMethod(_orderNo: string, _body: SwitchPayMethodRequest): Promise<InitiatePaymentReply> {
    return ordersUnavailable()
  }

  return {
    listOrders,
    createOrder,
    getOrderDetail,
    cancelOrder,
    getCardSecret,
    previewCheckout,
    listCheckoutCountries,
    listPayMethods,
    listOrderCoupons,
    initiatePayment,
    queryPaymentStatus,
    cancelPayment,
    switchPayMethod,
  }
}
