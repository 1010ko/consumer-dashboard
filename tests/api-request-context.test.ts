import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'
import { runInNewContext } from 'node:vm'

import { createApiError, parseBackendError } from '../app/utils/apiError.ts'
import { storeSlugFromPath } from '../app/utils/store-context.ts'

const source = stripTypeScriptTypes(
  readFileSync(new URL('../app/composables/useApi.ts', import.meta.url), 'utf8')
    .replace(/^import .*\r?\n/gm, '')
    .replace('export function useApi()', 'function useApi()')
    .replaceAll('import.meta.server', 'true')
    .replaceAll('import.meta.dev', 'false'),
)

test('SSR API calls retain their own store Host after Nuxt context is gone', async () => {
  const requests: { path: string; headers: Record<string, string> }[] = []
  const apis = [['shop-a.mall.test', 'shop-a'], ['shop-b.mall.test', 'shop-b']].map(([host, slug]) => {
    let inSetup = true
    function requireSetup() {
      if (!inSetup) throw new Error('[nuxt] instance unavailable')
    }
    const api = runInNewContext(`${source}\nuseApi()`, {
      createApiError,
      parseBackendError,
      storeSlugFromPath,
      useRoute: () => { requireSetup(); return { path: '/products' } },
      useState: () => { requireSetup(); return { value: { context: { storeSlug: slug } } } },
      useRuntimeConfig: () => ({ apiBaseUrlServer: 'http://consumer-bff:8005', public: {} }),
      useAuthStore: () => ({ token: null, init() {} }),
      useRegionLangStore: () => ({ region: 'MY', lang: 'ms-MY' }),
      useNuxtApp: () => { requireSetup(); return {} },
      useRequestEvent: () => { requireSetup(); return { node: { req: { headers: { host } } } } },
      useRequestURL: () => { requireSetup(); return new URL(`https://${host}/`) },
      $fetch: async (path: string, options: { headers: Record<string, string> }) => {
        requests.push({ path, headers: options.headers })
        return { ok: true }
      },
    })
    inSetup = false
    return api
  })

  await Promise.resolve()
  await Promise.all(apis.map(api => api.request('/homepage', {
    headers: { 'x-forwarded-host': 'foreign.example', Forwarded: 'host="foreign.example"' },
  })))
  assert.deepEqual(requests.map(request => request.headers['X-Forwarded-Host']),
    ['shop-a.mall.test', 'shop-b.mall.test'])
  assert.deepEqual(requests.map(request => request.headers.Forwarded),
    ['host="shop-a.mall.test"', 'host="shop-b.mall.test"'])
  assert.ok(requests.every(request => !('x-forwarded-host' in request.headers)))
  assert.ok(requests.every(request => request.headers['Accept-Language'] === 'ms-MY'))
  // 消费者账号按商户隔离：每个请求都带上自己商城的 slug，供后端定位商户
  assert.deepEqual(requests.map(request => request.headers['X-Store-Slug']), ['shop-a', 'shop-b'])
})

test('sales rejection does not incorrectly claim that the product is off shelf', async () => {
  for (const locale of ['zh-CN', 'zh-TW', 'en-US']) {
    const catalog = JSON.parse(readFileSync(new URL(`../i18n/locales/${locale}.json`, import.meta.url), 'utf8'))
    const reason = 'PRODUCT_UNAVAILABLE'
    assert.ok(catalog.apiErrors[reason])
    assert.ok(!/已下架|no longer listed/.test(catalog.apiErrors[reason]))
    const api = runInNewContext(`${source}\nuseApi()`, {
      createApiError, parseBackendError, storeSlugFromPath,
      useRoute: () => ({ path: '/checkout' }),
      useState: () => ({ value: { context: { storeSlug: 'shop-a' } } }),
      useRuntimeConfig: () => ({ apiBaseUrlServer: 'http://consumer-bff:8005', public: {} }),
      useAuthStore: () => ({ token: null, init() {} }),
      useRegionLangStore: () => ({ region: 'MY', lang: locale }),
      useRequestEvent: () => ({ node: { req: { headers: { host: 'shop-a.mall.test' } } } }),
      useRequestURL: () => new URL('https://shop-a.mall.test/'),
      useNuxtApp: () => ({ $i18n: {
        te: (key: string) => Boolean(catalog.apiErrors[key.replace('apiErrors.', '')]),
        t: (key: string) => catalog.apiErrors[key.replace('apiErrors.', '')],
      } }),
      $fetch: async () => {
        throw { status: 409, data: { code: 409, reason, message: 'no dispatchable supply' } }
      },
    })
    await assert.rejects(api.post('/v1/consumer/stores/shop-a/orders', {}), (error: unknown) =>
      error instanceof Error && 'reason' in error && error.reason === reason &&
      'status' in error && error.status === 409 && error.message === catalog.apiErrors[reason])
  }
})
