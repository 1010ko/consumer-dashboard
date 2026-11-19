import type {
  BannerItem,
  ConsumerCategoryItem,
  ConsumerProductDetailReply,
  HomeProduct,
  HomepageSection,
  ProductCard,
  SkuInfo,
} from '../generated/v1/consumer_bff.pb'
import type {
  ConsumerStoreCategory,
  ConsumerStoreProduct,
  ConsumerStoreSku,
  ConsumerStoreSupplier,
} from '../types/store'

type JsonObject = Record<string, unknown>

export interface ParsedHomepageBlock {
  type: 'BANNER' | 'CATEGORY_SHORTCUTS' | 'PRODUCT_LIST' | 'ACTIVITY_ENTRY' | 'CUSTOM' | 'COUPON'
  value: JsonObject
  index: number
}

/** 首页板块 VM：在 HomepageSection 上补活动入口的副标题和配图。 */
export type StorefrontHomepageSection = HomepageSection & {
  subtitle: string
  imageUrl: string
}

export type StorefrontSku = SkuInfo & {
  storeSkuId: string
  platformSkuId: string
  available: boolean
  /** 货源可接单：false = 全部货源被熔断 / 停用 / 下架，显示「暂时缺货」（旧后端不下发时按 true） */
  supplyAvailable: boolean
  requiredExternalChecks: string[]
}

export type StorefrontProductCard = ProductCard & {
  storeProductId: string
  platformProductId: string
  categoryId: string
  unavailableReasons: string[]
}

export type StorefrontProductDetail = Omit<ConsumerProductDetailReply, 'skus'> & {
  storeProductId: string
  platformProductId: string
  categoryId: string
  available: boolean
  unavailableReasons: string[]
  requiredExternalChecks: string[]
  skus: StorefrontSku[]
  brand?: string
  suppliers?: ConsumerStoreSupplier[]
}

export class StorefrontContractError extends Error {
  reason: string

  constructor(reason: string, message: string) {
    super(message)
    this.name = 'StorefrontContractError'
    this.reason = reason
  }
}

function isObject(value: unknown): value is JsonObject {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function stringValue(...values: unknown[]): string {
  return values.find(value => typeof value === 'string' && value.trim()) as string || ''
}

function numberValue(...values: unknown[]): number {
  const value = values.find(candidate => Number.isFinite(Number(candidate)))
  return value === undefined ? 0 : Number(value)
}

function stringMap(value: unknown): Record<string, string> | undefined {
  if (!isObject(value)) return undefined
  const entries = Object.entries(value)
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string' && !!entry[1].trim())
  return entries.length ? Object.fromEntries(entries) : undefined
}

export function localizedStorefrontText(
  fallback: unknown,
  translations: unknown,
  locale: string,
): string {
  const map = stringMap(translations)
  const language = locale.split('-')[0] || locale
  return stringValue(map?.[locale], map?.[language], fallback, map && Object.values(map)[0])
}

function normalizedBlockType(value: unknown): ParsedHomepageBlock['type'] | '' {
  const type = String(value || '').trim().toUpperCase().replace(/[\s-]+/g, '_')
  if (['BANNER', 'HERO_BANNER', 'CAROUSEL'].includes(type)) return 'BANNER'
  if (['CATEGORY_SHORTCUTS', 'CATEGORY_GRID', 'CATEGORIES'].includes(type)) return 'CATEGORY_SHORTCUTS'
  if (['PRODUCT_GRID', 'PRODUCT_LIST', 'PRODUCTS'].includes(type)) return 'PRODUCT_LIST'
  if (['ACTIVITY', 'ACTIVITY_ENTRY'].includes(type)) return 'ACTIVITY_ENTRY'
  if (['COUPON', 'COUPONS'].includes(type)) return 'COUPON'
  if (['CUSTOM', 'RICH_TEXT', 'TEXT'].includes(type)) return 'CUSTOM'
  return ''
}

export function parseStoreHomepageBlocks(blocksJson: string): ParsedHomepageBlock[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(blocksJson)
  } catch {
    throw new StorefrontContractError(
      'STORE_HOMEPAGE_INVALID_CONFIG',
      'Store homepage blocksJson is not valid JSON',
    )
  }
  if (!Array.isArray(parsed)) {
    throw new StorefrontContractError(
      'STORE_HOMEPAGE_INVALID_CONFIG',
      'Store homepage blocksJson must be a JSON array',
    )
  }

  return parsed.map((raw, index) => {
    if (!isObject(raw)) {
      throw new StorefrontContractError(
        'STORE_HOMEPAGE_INVALID_CONFIG',
        `Store homepage block ${index} must be an object`,
      )
    }
    const data = isObject(raw.data) ? raw.data : {}
    const value = { ...raw, ...data }
    const type = normalizedBlockType(value.type ?? value.kind ?? value.blockType ?? value.sectionType)
    if (!type) {
      throw new StorefrontContractError(
        'STORE_HOMEPAGE_INVALID_CONFIG',
        `Store homepage block ${index} has an unsupported type`,
      )
    }
    return { type, value, index }
  })
    // 商户在编辑器里隐藏的板块不展示（保留在配置里，index 仍按原位置算，排序不受影响）
    .filter(block => block.value.hidden !== true)
}

export function normalizeStoreCategory(
  category: ConsumerStoreCategory,
  locale: string,
): ConsumerCategoryItem & { nameI18n?: Record<string, string> } {
  if (!category?.id) {
    throw new StorefrontContractError('STORE_CATEGORY_INVALID_RESPONSE', 'Store category is missing id')
  }
  return {
    id: String(category.id),
    parentId: String(category.parentId || ''),
    name: localizedStorefrontText(category.name, category.nameI18n, locale),
    nameI18n: stringMap(category.nameI18n),
    sort: Number(category.sort || 0),
    icon: '',
    productCount: '0',
  }
}

function normalizeSku(sku: ConsumerStoreSku): StorefrontSku {
  if (!sku?.storeSkuId) {
    throw new StorefrontContractError('STORE_PRODUCT_INVALID_RESPONSE', 'Store SKU is missing storeSkuId')
  }
  const amount = String(sku.priceAmount ?? '0')
  const currency = String(sku.priceCurrency || 'USD').toUpperCase()
  return {
    skuId: String(sku.storeSkuId),
    storeSkuId: String(sku.storeSkuId),
    platformSkuId: String(sku.skuId || ''),
    skuCode: String(sku.skuId || ''),
    priceAmount: amount,
    priceCurrency: currency,
    // 规格名由后端按请求语言下发；平台未配置时才退回「币种 + 价格」
    specName: String((sku as ConsumerStoreSku & { specName?: string }).specName || '') || `${currency} ${(Number(amount || 0) / 100).toFixed(2)}`,
    available: Boolean(sku.available),
    supplyAvailable: (sku as ConsumerStoreSku & { supplyAvailable?: boolean }).supplyAvailable !== false,
    requiredExternalChecks: Array.isArray(sku.requiredExternalChecks)
      ? sku.requiredExternalChecks.filter((item): item is string => typeof item === 'string')
      : [],
  }
}

function normalizedProductBase(
  product: ConsumerStoreProduct,
  locale: string,
  categoryNames: Record<string, string>,
) {
  if (!product?.storeProductId) {
    throw new StorefrontContractError(
      'STORE_PRODUCT_INVALID_RESPONSE',
      'Store product is missing storeProductId',
    )
  }
  const skus = (Array.isArray(product.skus) ? product.skus : [])
    .map(normalizeSku)
    .sort((left, right) => Number(right.available) - Number(left.available)
      || Number(left.priceAmount) - Number(right.priceAmount))
  const availableSkus = skus.filter(sku => sku.available)
  const priceSku = availableSkus[0] || skus[0]
  const categoryId = String(product.categoryId || '')

  return {
    storeProductId: String(product.storeProductId),
    platformProductId: String(product.productId || ''),
    categoryId,
    name: localizedStorefrontText(product.name, product.nameI18n, locale),
    category: categoryNames[categoryId] || categoryId,
    coverImageUrl: String(product.coverUrl || ''),
    priceAmount: priceSku?.priceAmount || '0',
    priceCurrency: priceSku?.priceCurrency || 'USD',
    available: Boolean(product.available) && availableSkus.length > 0,
    unavailableReasons: Array.isArray(product.unavailableReasons)
      ? product.unavailableReasons.filter((item): item is string => typeof item === 'string')
      : [],
    requiredExternalChecks: Array.isArray(product.requiredExternalChecks)
      ? product.requiredExternalChecks.filter((item): item is string => typeof item === 'string')
      : [],
    comboCode: String(product.comboCode || ''),
    deliveryForm: String(product.deliveryForm || ''),
    skus,
  }
}

export function normalizeStoreProductCard(
  product: ConsumerStoreProduct,
  locale: string,
  categoryNames: Record<string, string> = {},
): StorefrontProductCard {
  const base = normalizedProductBase(product, locale, categoryNames)
  return {
    productId: base.storeProductId,
    storeProductId: base.storeProductId,
    platformProductId: base.platformProductId,
    categoryId: base.categoryId,
    name: base.name,
    coverImageUrl: base.coverImageUrl,
    priceAmount: base.priceAmount,
    priceCurrency: base.priceCurrency,
    category: base.category,
    tags: [],
    soldOut: !base.available,
    salesCount: '0',
    unavailableReasons: base.unavailableReasons,
  }
}

export function normalizeStoreProductDetail(
  product: ConsumerStoreProduct,
  locale: string,
  categoryNames: Record<string, string> = {},
): StorefrontProductDetail {
  const base = normalizedProductBase(product, locale, categoryNames)
  return {
    productId: base.storeProductId,
    storeProductId: base.storeProductId,
    platformProductId: base.platformProductId,
    categoryId: base.categoryId,
    name: base.name,
    description: '',
    images: base.coverImageUrl ? [base.coverImageUrl] : [],
    category: base.category,
    skus: base.skus,
    tags: [],
    serviceGuarantees: [],
    isFavorited: Boolean(product.isFavorited),
    coverImageUrl: base.coverImageUrl,
    comboCode: base.comboCode,
    deliveryForm: base.deliveryForm,
    orderElements: [],
    available: base.available,
    unavailableReasons: base.unavailableReasons,
    requiredExternalChecks: base.requiredExternalChecks,
    brand: product.brand || '',
    suppliers: product.suppliers ?? [],
  }
}

export function productCardToHomeProduct(product: StorefrontProductCard): HomeProduct & {
  storeProductId: string
} {
  return {
    productId: product.storeProductId,
    storeProductId: product.storeProductId,
    name: product.name,
    coverImageUrl: product.coverImageUrl,
    priceAmount: (Number(product.priceAmount || 0) / 100).toFixed(2),
    priceCurrency: product.priceCurrency,
    category: product.category,
    tags: [],
    soldOut: product.soldOut,
  }
}

function blockObjects(value: JsonObject, keys: string[]): JsonObject[] {
  for (const key of keys) {
    const candidate = value[key]
    if (Array.isArray(candidate)) {
      if (!candidate.every(isObject)) {
        throw new StorefrontContractError(
          'STORE_HOMEPAGE_INVALID_CONFIG',
          `Store homepage ${key} must contain objects`,
        )
      }
      return candidate
    }
  }
  return [value]
}

function localizedBlockText(value: JsonObject, key: string, locale: string): string {
  return localizedStorefrontText(
    value[key] ?? value[key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`)],
    value[`${key}I18n`] ?? value[`${key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`)}_i18n`],
    locale,
  )
}

export function homepageBanners(
  block: ParsedHomepageBlock,
  locale: string,
): BannerItem[] {
  return blockObjects(block.value, ['items', 'banners', 'slides']).map((item, itemIndex) => ({
    id: stringValue(item.id, item.bannerId, item.banner_id) || `banner-${block.index}-${itemIndex}`,
    imageUrl: stringValue(item.imageUrl, item.image_url, item.coverUrl, item.cover_url),
    sortOrder: numberValue(item.sortOrder, item.sort_order, item.sort, block.value.sortOrder, block.index),
    title: localizedBlockText(item, 'title', locale),
    subtitle: localizedBlockText(item, 'subtitle', locale),
    ctaText: localizedBlockText(item, 'ctaText', locale),
    altText: localizedBlockText(item, 'altText', locale),
    linkUrl: stringValue(item.linkUrl, item.link_url, item.url),
    displayDuration: Math.max(2, numberValue(item.displayDuration, item.display_duration, 5)),
  }))
}

function collectStoreProductIds(value: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(value)) {
    for (const item of value) collectStoreProductIds(item, out)
    return out
  }
  if (!isObject(value)) return out
  for (const [key, item] of Object.entries(value)) {
    if (['store_product_id', 'storeProductId'].includes(key)) {
      const id = String(item || '').trim()
      if (id) out.add(id)
      continue
    }
    if (['store_product_ids', 'storeProductIds'].includes(key) && Array.isArray(item)) {
      for (const id of item) {
        const normalized = String(id || '').trim()
        if (normalized) out.add(normalized)
      }
      continue
    }
    collectStoreProductIds(item, out)
  }
  return out
}

export function homepageProductIds(block: ParsedHomepageBlock): string[] {
  return [...collectStoreProductIds(block.value)]
}

export function homepageSectionBase(block: ParsedHomepageBlock, locale: string) {
  const value = block.value
  return {
    sectionId: stringValue(value.id, value.sectionId, value.section_id) || `section-${block.index}`,
    name: localizedBlockText(value, 'title', locale)
      || localizedBlockText(value, 'name', locale),
    sortOrder: numberValue(value.sortOrder, value.sort_order, value.sort, block.index),
    activityUrl: stringValue(value.activityUrl, value.activity_url, value.linkUrl, value.link_url, value.url),
    subtitle: localizedBlockText(value, 'subtitle', locale),
    imageUrl: stringValue(value.imageUrl, value.image_url, value.coverUrl, value.cover_url),
    customContent: localizedBlockText(value, 'content', locale)
      || localizedBlockText(value, 'customContent', locale),
  }
}
