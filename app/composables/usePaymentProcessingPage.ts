/** 商城订单链路未开放（STORE_ORDERS_NOT_AVAILABLE），页面只渲染占位提示，没有数据。 */
export function usePaymentProcessingPage() {
  return reactive({})
}

export type PaymentProcessingPageVM = ReturnType<typeof usePaymentProcessingPage>
