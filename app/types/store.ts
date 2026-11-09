export type StoreContextState =
  | 'loading'
  | 'ready'
  | 'unbound'
  | 'unavailable'
  | 'conflict'
  | 'error'

export type StoreEntryMode = 'host' | 'path'

export interface StoreBranding {
  logoUrl?: string
  primaryColor?: string
}

export interface StoreContext {
  storeId: string
  storeSlug: string
  canonicalBaseUrl: string
  merchantDisplayName: string
  storeName: string
  displayHost?: string
  storeNo?: string
  branding: StoreBranding
  languages: string[]
  defaultLanguage?: string
  /** 商城默认国家（ISO 3166 二字码）；空 = 商城无偏好 */
  defaultCountry?: string
  customerServiceEmail?: string
  customerServiceHours?: string
  customerServiceUrl?: string
  socialLinks?: Record<string, string>
  /** 商城模板 code（平台模板目录）；店面不认识的 code 回落 default */
  templateId: string
  status: string
}

export interface StoreContextResolution {
  state: StoreContextState
  context: StoreContext | null
  entryMode: StoreEntryMode | null
  reason: string
  key: string
}

export interface StoreProductIdentity {
  productId?: string
  storeProductId?: string
}

export interface StoreSkuIdentity {
  skuId?: string
  storeSkuId?: string
}

export interface ConsumerStoreCategory {
  id: string
  parentId: string
  name: string
  nameI18n?: Record<string, string>
  sort: number
}

export interface ConsumerStoreSku {
  storeSkuId: string
  skuId: string
  priceAmount: string
  priceCurrency: string
  available: boolean
  requiredExternalChecks?: string[]
}

export interface ConsumerStoreSupplier {
  supplierId: string
  name: string
}

export interface ConsumerStoreProduct {
  storeProductId: string
  productId: string
  categoryId: string
  name: string
  nameI18n?: Record<string, string>
  coverFileId?: string
  coverUrl: string
  skus: ConsumerStoreSku[]
  available: boolean
  unavailableReasons?: string[]
  requiredExternalChecks?: string[]
  comboCode: string
  deliveryForm: string
  /** 当前登录用户是否已收藏（仅详情返回；游客恒 false） */
  isFavorited?: boolean
  brand?: string
  suppliers?: ConsumerStoreSupplier[]
}

export interface ConsumerStoreProductListReply {
  items: ConsumerStoreProduct[]
  total: string
  page: number
  pageSize: number
}

export interface StoreHomepageReply {
  context: StoreContext
  schemaVersion: number
  blocksJson: string
  requiredExternalChecks?: string[]
}

export interface StoreCheckoutItem {
  storeProductId: string
  storeSkuId: string
  qty: number
  /** 下单要素 JSON 字符串（如 {"ACCOUNT":"a@b.com"}）；预览与可用券不需要 */
  elementValues?: string
}

export interface StoreCheckoutRequest {
  items: StoreCheckoutItem[]
  /** 所选持券 ID；空 = 不用券 */
  userCouponId?: string
  /** 支付国家（ISO 3166 二字码），只决定支付币 */
  countryCode?: string
  /** 仅预览用（2026-11-09）：要算账单的支付方式代码（取自支付方式列表 method_code，可传一个或全部）；空 = 不返回 methodPricings */
  methodCodes?: string[]
}

export interface StoreCreateOrderRequest {
  items: StoreCheckoutItem[]
  userCouponId?: string
  countryCode?: string
  /** 防重复提交令牌：同一令牌重复提交返回同一订单 */
  clientToken: string
  /** 选填的另一个通知邮箱；空 = 用账号邮箱 */
  notifyEmail?: string
  /** 投放首触点 id（M1 归因，可选；缺省时服务端按该用户的注册归因） */
  adTouchId?: string
}

export interface StoreMutationReply {
  success: boolean
}

export interface StoreBrowseHistoryItem {
  storeProductId: string
  /** 商品已下架、不可售或不在当前地区时为空 */
  product?: ConsumerStoreProduct | null
  /** UTC 毫秒 */
  browsedAt: string
  region: string
}

export interface StoreBrowseHistoryReply {
  items: StoreBrowseHistoryItem[]
  total: string
}
