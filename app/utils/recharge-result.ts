export type RechargeResultStatus = 'success' | 'failed' | 'pending'

const failedPaymentStatuses = new Set(['FAILED', 'EXPIRED', 'CANCELED', 'CANCELLED'])

/**
 * 充值结果以充值单为准：充值单 success（已入账）才算成功；充值单 failed 或这笔支付已失败收场即失败；
 * 其余（含支付已成功、入账尚在途）继续等。
 */
export function rechargeResultStatus(paymentStatus?: string, rechargeStatus?: string): RechargeResultStatus {
  const recharge = rechargeStatus?.trim().toUpperCase() || ''
  if (recharge === 'SUCCESS') return 'success'
  if (recharge === 'FAILED') return 'failed'
  if (failedPaymentStatuses.has(paymentStatus?.trim().toUpperCase() || '')) return 'failed'
  return 'pending'
}

/** 跳转收银台前暂存充值单展示信息的 sessionStorage 键（回跳后按 paymentNo 取回）。 */
export function pendingRechargeKey(paymentNo: string): string {
  return `recharge:pending:${paymentNo}`
}

/** 收银台回跳时 payment 域在 returnUrl 上追加的 paymentNo；没有则为空串。 */
export function returnedPaymentNo(query: Record<string, unknown>): string {
  const v = Array.isArray(query.paymentNo) ? query.paymentNo[0] : query.paymentNo
  return typeof v === 'string' ? v.trim() : ''
}
