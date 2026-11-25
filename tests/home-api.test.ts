import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'
import { runInNewContext } from 'node:vm'

import * as adapters from '../app/utils/storefront-adapters.ts'

const source = stripTypeScriptTypes(
  readFileSync(new URL('../app/composables/useHomeApi.ts', import.meta.url), 'utf8')
    .replace(/^import[\s\S]*?from .*\r?\n/gm, '')
    .replace('export function useHomeApi()', 'function useHomeApi()'),
)

function apiError(status: number, reason: string) {
  return Object.assign(new Error(reason), { status, reason })
}

function product(id: string) {
  return {
    storeProductId: id,
    platformProductId: `p${id}`,
    categoryId: '1',
    name: `Product ${id}`,
    coverImageUrl: '',
    skus: [{ available: true, priceAmount: '100', priceCurrency: 'USD' }],
    category: '',
    available: true,
    unavailableReasons: [],
  }
}

function homeApi(blocks: unknown[], details: Record<string, Error | ReturnType<typeof product>>) {
  return runInNewContext(`${source}\nuseHomeApi()`, {
    ...adapters,
    useApi: () => ({
      get: async () => ({ context: { storeId: '7' }, schemaVersion: 1, blocksJson: JSON.stringify(blocks) }),
    }),
    useStoreContext: () => ({ apiPath: (path: string) => path, requireStore: () => ({ storeId: '7' }) }),
    useProductApi: () => ({
      getProductDetail: async (id: string) => {
        const detail = details[id]
        if (detail instanceof Error) throw detail
        return detail
      },
    }),
    useI18n: () => ({ locale: { value: 'zh-CN' } }),
  })
}

const blocks = [
  { type: 'BANNER', items: [{ id: 'b1', imageUrl: 'https://img/b1.png' }] },
  { type: 'PRODUCT_LIST', id: 's1', storeProductIds: ['1', '2'] },
  { type: 'PRODUCT_LIST', id: 's2', storeProductIds: ['3'] },
  { type: 'PRODUCT_LIST', id: 's3', storeProductIds: ['4'] },
]

test('homepage skips products that are no longer sellable instead of failing the whole page', async () => {
  const reply = await homeApi(blocks, {
    1: product('1'),
    2: apiError(409, 'STORE_PRODUCT_UNAVAILABLE'),
    3: apiError(404, 'PRODUCT_NOT_FOUND'),
    4: product('4'),
  }).getHomepage()

  assert.deepEqual(reply.banners.map((banner: { id: string }) => banner.id), ['b1'])
  assert.deepEqual(
    reply.sections.map((section: { sectionId: string, products: { storeProductId: string }[] }) =>
      [section.sectionId, section.products.map(p => p.storeProductId)]),
    [['s1', ['1']], ['s3', ['4']]],
  )
})

test('homepage still fails on errors other than an unsellable product', async () => {
  await assert.rejects(
    homeApi(blocks, {
      1: product('1'),
      2: apiError(500, 'INTERNAL'),
      3: product('3'),
      4: product('4'),
    }).getHomepage(),
    (error: { reason?: string }) => error.reason === 'INTERNAL',
  )
})
