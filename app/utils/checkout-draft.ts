/**
 * 商品页 → 确认页之间带过去的下单填写项（接收账号 / 邮箱 / 区服 / 通知邮箱 / 全部要素）。
 * 只放在本标签页的 sessionStorage 里，不再拼进地址：地址会被投放像素、统计脚本、Referer 带给第三方，不能有个人信息。
 */
export interface CheckoutDraft {
  storeProductId: string
  storeSkuId: string
  account: string
  email: string
  server: string
  notifyEmail: string
  elements: Record<string, string>
}

const KEY = 'fl_checkout_draft'

type DraftStorage = Pick<Storage, 'getItem' | 'setItem'>

function defaultStorage(): DraftStorage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage
  } catch {
    return null
  }
}

export function saveCheckoutDraft(d: CheckoutDraft, storage: DraftStorage | null = defaultStorage()): boolean {
  try {
    storage?.setItem(KEY, JSON.stringify(d))
    return !!storage
  } catch {
    return false
  }
}

/** 取本商品的暂存（别的商品的、损坏的一律当没有）。 */
export function loadCheckoutDraft(storeProductId: string, storage: DraftStorage | null = defaultStorage()): CheckoutDraft | null {
  try {
    const d = JSON.parse(storage?.getItem(KEY) || 'null')
    if (!d || typeof d !== 'object' || d.storeProductId !== storeProductId) return null
    const str = (v: unknown) => (typeof v === 'string' ? v : '')
    const elements: Record<string, string> = {}
    if (d.elements && typeof d.elements === 'object' && !Array.isArray(d.elements)) {
      for (const [k, v] of Object.entries(d.elements)) {
        if (typeof v === 'string') elements[k] = v
      }
    }
    return {
      storeProductId,
      storeSkuId: str(d.storeSkuId),
      account: str(d.account),
      email: str(d.email),
      server: str(d.server),
      notifyEmail: str(d.notifyEmail),
      elements,
    }
  } catch {
    return null
  }
}
