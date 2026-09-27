import assert from 'node:assert/strict'
import test from 'node:test'

import {
  StorefrontContractError,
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
