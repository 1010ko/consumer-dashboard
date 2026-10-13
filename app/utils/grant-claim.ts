/**
 * 领取页展示态。后端只返稳定状态码（claim_status 四值 + not_claimable_reason 子码），这里折成页面态。
 *
 * 账号失效、邮箱未验证、不属于本商城的账号，后端一律按「未登录」返回（logged_in=false、不给子码），
 * 所以「本地有登录态但视图说未登录」= 当前账号不能领。
 */
export type GrantClaimState =
  | 'claimable'
  | 'claimed'
  | 'expired'
  | 'cancelled' // TASK_NOT_CLAIMABLE：任务已取消或已结束
  | 'emailMismatch'
  | 'pendingResend'
  | 'guest' // 未登录：引导登录/注册
  | 'accountIneligible' // 有登录态但后端按未登录处理：账号不可用/未验证/不属于本商城
  | 'notEligible' // 其余不可领取

export function grantClaimState(
  view: { claimStatus: string, notClaimableReason: string, loggedIn: boolean },
  hasLocalToken: boolean,
): GrantClaimState {
  if (view.claimStatus === 'claimable') return 'claimable'
  if (view.claimStatus === 'claimed') return 'claimed'
  if (view.claimStatus === 'expired') return 'expired'
  switch (view.notClaimableReason) {
    case 'TASK_NOT_CLAIMABLE': return 'cancelled'
    case 'EMAIL_MISMATCH': return 'emailMismatch'
    case 'PENDING_RESEND': return 'pendingResend'
    case 'ACCOUNT_INACTIVE': return 'accountIneligible'
  }
  if (!view.loggedIn) return hasLocalToken ? 'accountIneligible' : 'guest'
  return 'notEligible'
}
