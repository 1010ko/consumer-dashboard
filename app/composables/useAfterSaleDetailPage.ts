/** 商城订单链路未开放（STORE_ORDERS_NOT_AVAILABLE），页面只渲染占位提示，没有数据。 */
export function useAfterSaleDetailPage() {
  return reactive({})
}

export type AfterSaleDetailPageVM = ReturnType<typeof useAfterSaleDetailPage>
