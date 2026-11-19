import assert from 'node:assert/strict'
import test from 'node:test'

import {
  StorefrontContractError,
  homepageBanners,
  homepageSectionBase,
  normalizeStoreCategory,
  normalizeStoreProductCard,
  normalizeStoreProductDetail,
  parseStoreHomepageBlocks,
} from '../app/utils/storefront-adapters.ts'

test('homepage parser requires an array of supported block objects', () => {
  assert.deepEqual(parseStoreHomepageBlocks('[]'), [])
  assert.equal(
    parseStoreHomepageBlocks('[{"type":"product_grid","items":[]}]')[0]?.type,
    'PRODUCT_LIST',
  )
  assert.equal(
    parseStoreHomepageBlocks('[{"type":"COUPON","couponIds":["123"]}]')[0]?.type,
    'COUPON',
  )

  for (const invalid of ['{}', '[null]', '[{"type":"unknown"}]', '[{"type":']) {
    assert.throws(
      () => parseStoreHomepageBlocks(invalid),
      (error: unknown) =>
        error instanceof StorefrontContractError
        && error.reason === 'STORE_HOMEPAGE_INVALID_CONFIG',
    )
  }
})

test('category adapter keeps the real hierarchy and supplies legacy display fields', () => {
  assert.deepEqual(
    normalizeStoreCategory({
      id: '12',
      parentId: '3',
      name: 'Games',
      nameI18n: { 'zh-CN': '游戏' },
      sort: 8,
    }, 'zh-CN'),
    {
      id: '12',
      parentId: '3',
      name: '游戏',
      nameI18n: { 'zh-CN': '游戏' },
      sort: 8,
      icon: '',
      productCount: '0',
    },
  )
})

test('product adapter uses the cheapest available store SKU and never exposes platform SKU as checkout ID', () => {
  const raw = {
    storeProductId: 'store-product-9',
    productId: 'platform-product-2',
    categoryId: 'cat-1',
    name: 'Gift Card',
    nameI18n: { 'zh-CN': '礼品卡' },
    coverUrl: 'https://cdn.example/cover.png',
    skus: [
      {
        storeSkuId: 'store-sku-expensive',
        skuId: 'platform-sku-a',
        priceAmount: '1500',
        priceCurrency: 'USD',
        available: true,
      },
      {
        storeSkuId: 'store-sku-cheap',
        skuId: 'platform-sku-b',
        priceAmount: '900',
        priceCurrency: 'USD',
        available: true,
      },
      {
        storeSkuId: 'store-sku-disabled',
        skuId: 'platform-sku-c',
        priceAmount: '100',
        priceCurrency: 'USD',
        available: false,
      },
    ],
    available: true,
    unavailableReasons: [],
    comboCode: 'COMBO_NONE',
    deliveryForm: 'CARD',
  }

  const card = normalizeStoreProductCard(raw, 'zh-CN', { 'cat-1': '卡券' })
  assert.equal(card.productId, 'store-product-9')
  assert.equal(card.platformProductId, 'platform-product-2')
  assert.equal(card.priceAmount, '900')
  assert.equal(card.coverImageUrl, 'https://cdn.example/cover.png')
  assert.equal(card.category, '卡券')
  assert.equal(card.soldOut, false)

  const detail = normalizeStoreProductDetail(raw, 'zh-CN', { 'cat-1': '卡券' })
  assert.equal(detail.skus[0]?.skuId, 'store-sku-cheap')
  assert.equal(detail.skus[0]?.storeSkuId, 'store-sku-cheap')
  assert.equal(detail.skus[0]?.platformSkuId, 'platform-sku-b')
  assert.notEqual(detail.skus[0]?.skuId, detail.skus[0]?.platformSkuId)
})

test('homepage blocks map canonical merchant-editor fields', () => {
  const [banner, activity, custom] = parseStoreHomepageBlocks(JSON.stringify([
    { type: 'BANNER', id: 'b1', imageUrl: 'https://e.com/b.png', linkUrl: '/products', displayDuration: 4, titleI18n: { en: 'Sale', zh: '促销' }, subtitleI18n: { en: 'Now' }, sortOrder: 0 },
    { type: 'ACTIVITY_ENTRY', id: 'a1', titleI18n: { en: 'Event' }, subtitleI18n: { en: 'Join' }, imageUrl: 'https://e.com/a.png', linkUrl: '/products', sortOrder: 2 },
    { type: 'CUSTOM', id: 'c1', titleI18n: { en: 'About' }, contentI18n: { en: '<p>Hi</p>', zh: '<p>你好</p>' } },
  ]))
  assert.deepEqual(
    homepageBanners(banner!, 'en-US').map(({ id, title, subtitle, linkUrl, displayDuration, sortOrder }) => ({ id, title, subtitle, linkUrl, displayDuration, sortOrder })),
    [{ id: 'b1', title: 'Sale', subtitle: 'Now', linkUrl: '/products', displayDuration: 4, sortOrder: 0 }],
  )
  const activityBase = homepageSectionBase(activity!, 'en-US')
  assert.equal(activityBase.name, 'Event')
  assert.equal(activityBase.subtitle, 'Join')
  assert.equal(activityBase.imageUrl, 'https://e.com/a.png')
  assert.equal(activityBase.activityUrl, '/products')
  assert.equal(activityBase.sortOrder, 2)
  const customBase = homepageSectionBase(custom!, 'zh-CN')
  assert.equal(customBase.name, 'About')
  assert.equal(customBase.customContent, '<p>你好</p>')
  assert.equal(customBase.sortOrder, 2)
})

test('homepage blocks hidden by the merchant are skipped', () => {
  const blocks = parseStoreHomepageBlocks(JSON.stringify([
    { type: 'BANNER', id: 'b1', hidden: true },
    { type: 'CUSTOM', id: 'c1' },
    { type: 'ACTIVITY_ENTRY', id: 'a1', hidden: false },
  ]))
  assert.deepEqual(blocks.map(block => [block.type, block.index]), [['CUSTOM', 1], ['ACTIVITY_ENTRY', 2]])
})

test('sku adapter maps supplyAvailable and defaults to true for backends that do not send it', () => {
  const raw = {
    storeProductId: 'store-product-1',
    productId: 'platform-product-1',
    categoryId: 'cat-1',
    name: 'Gift Card',
    skus: [
      { storeSkuId: 'store-sku-out', skuId: 'p-a', priceAmount: '500', priceCurrency: 'USD', available: false, supplyAvailable: false },
      { storeSkuId: 'store-sku-legacy', skuId: 'p-b', priceAmount: '900', priceCurrency: 'USD', available: true },
    ],
    available: true,
    unavailableReasons: [],
    comboCode: 'COMBO_NONE',
    deliveryForm: 'CARD',
  }
  const detail = normalizeStoreProductDetail(raw, 'en-US', {})
  const bySku = Object.fromEntries(detail.skus.map(sku => [sku.storeSkuId, sku]))
  assert.equal(bySku['store-sku-out']?.supplyAvailable, false)
  assert.equal(bySku['store-sku-legacy']?.supplyAvailable, true)
})
