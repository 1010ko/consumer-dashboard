export type PaymentResultStatus = 'success' | 'fail' | 'pending'

const successfulOrderStatuses = new Set([
  'PAID',
  'DELIVERED',
  'COMPLETED',
  'COMPLETED_ABNORMAL',
  'SUCCESS',
  'SUCCEEDED',
])

const failedOrderStatuses = new Set([
  'FAILED',
  'EXPIRED',
  'CANCELED',
  'CANCELLED',
])

/**
 * 订单状态优先；订单仍待付款时再看这笔支付：外部渠道支付失败后订单按设计保持待付款（方便再付），
 * 只有支付单是 failed / expired / canceled，此时应显示「支付失败」而不是一直「确认中」。
 */
export function paymentResultStatus(orderStatus?: string, paymentStatus?: string): PaymentResultStatus {
  const normalizedStatus = orderStatus?.trim().toUpperCase() || ''
  if (successfulOrderStatuses.has(normalizedStatus)) return 'success'
  if (failedOrderStatuses.has(normalizedStatus)) return 'fail'
  if (failedOrderStatuses.has(paymentStatus?.trim().toUpperCase() || '')) return 'fail'
  return 'pending'
}

export function paymentResultPath(orderNo: string, paymentNo = ''): string {
  const query = new URLSearchParams({ orderNo })
  if (paymentNo) query.set('paymentNo', paymentNo)
  return `/payment-result?${query.toString()}`
}

export function paymentReturnUrl(origin: string, orderNo: string): string {
  return new URL(paymentResultPath(orderNo), origin).toString()
}
