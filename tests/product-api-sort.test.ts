import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'
import { runInNewContext } from 'node:vm'

function productApi() {
  const calls: { path: string; query: Record<string, unknown> }[] = []
  const source = stripTypeScriptTypes(
    readFileSync(new URL('../app/composables/useProductApi.ts', import.meta.url), 'utf8')
      .replace(/^import[\s\S]*?from [^\n]+\n/gm, '')
      .replace('export function useProductApi', 'function useProductApi'),
  ) + '\nuseProductApi()'
  const api = runInNewContext(source, {
    useApi: () => ({
      get: async (path: string, query: Record<string, unknown>) => {
        calls.push({ path, query })
        return { items: [], total: '0', page: 1, pageSize: 20 }
      },
      post: async () => ({}),
      del: async () => ({}),
    }),
    useStoreContext: () => ({ apiPath: (path: string) => `/v1/consumer/stores/acme${path}`, requireStore: () => ({ storeId: '1' }) }),
    useI18n: () => ({ t: (key: string) => key, locale: { value: 'zh-CN' } }),
    useState: (_key: string, init: () => unknown) => ({ value: init() }),
    normalizeStoreProductCard: (item: unknown) => item,
  })
  return { api, calls }
}

test('listProducts passes non-default sort to the store products endpoint', async () => {
  const { api, calls } = productApi()
  for (const sort of ['price_asc', 'price_desc', 'sales_desc']) {
    await api.listProducts({ sort, pageSize: 8 })
    assert.equal(calls.at(-1)!.path, '/v1/consumer/stores/acme/products')
    assert.equal(calls.at(-1)!.query.sort, sort)
  }
  await api.listProducts({ sort: 'default' })
  assert.equal(calls.at(-1)!.query.sort, undefined)
  await api.listProducts()
  assert.equal(calls.at(-1)!.query.sort, undefined)
})
