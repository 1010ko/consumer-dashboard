/** 商城订单链路未开放（STORE_ORDERS_NOT_AVAILABLE），页面只渲染占位提示，没有数据。 */
export function useAfterSalePage() {
  return reactive({})
}

export type AfterSalePageVM = ReturnType<typeof useAfterSalePage>
