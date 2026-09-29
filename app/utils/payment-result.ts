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

export function paymentResultStatus(orderStatus?: string): PaymentResultStatus {
  const normalizedStatus = orderStatus?.trim().toUpperCase() || ''
  if (successfulOrderStatuses.has(normalizedStatus)) return 'success'
  if (failedOrderStatuses.has(normalizedStatus)) return 'fail'
  return 'pending'
}

export function paymentResultPath(orderNo: string): string {
  return `/payment-result?${new URLSearchParams({ orderNo }).toString()}`
}

export function paymentReturnUrl(origin: string, orderNo: string): string {
  return new URL(paymentResultPath(orderNo), origin).toString()
}
