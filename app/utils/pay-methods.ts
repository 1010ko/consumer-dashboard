/** 服务端按国家返回的可用方式里有没有余额：停用或选不到路的方式服务端已剔除 */
export function hasBalanceMethod(items: { methodCode: string }[] | undefined): boolean {
  return (items ?? []).some(m => m.methodCode.toUpperCase() === 'BALANCE')
}

/**
 * 会员收银台校正选中项：当前选中仍可用就保留；否则选第一个第三方方式，
 * 没有第三方方式时余额可用才退回余额，都没有就不选。
 */
export function reconcilePayMethod(current: string, thirdPartyKeys: string[], balanceAvailable: boolean): string {
  if (current === 'BALANCE' ? balanceAvailable : thirdPartyKeys.includes(current)) return current
  return thirdPartyKeys[0] || (balanceAvailable ? 'BALANCE' : '')
}
