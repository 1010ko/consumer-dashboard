import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'
import { runInNewContext } from 'node:vm'

import { computed, reactive, ref } from 'vue'

function loadComposable(name: string) {
  return stripTypeScriptTypes(
    readFileSync(new URL(`../app/composables/${name}.ts`, import.meta.url), 'utf8')
      .replace(/^import[\s\S]*?from [^\n]+\n/gm, '')
      .replace(`export function ${name}`, `function ${name}`),
  ) + `\n${name}()`
}

function favoritesPage(clear: () => Promise<void> = async () => {}) {
  const store = ref({ storeId: '10' })
  const notifications: { title: string; color: string }[] = []
  let calls = 0
  const vm = runInNewContext(loadComposable('useFavoritesPage'), {
    computed, reactive, ref,
    onMounted() {},
    useI18n: () => ({ t: (key: string) => key }),
    useToast: () => ({ add: (item: { title: string; color: string }) => notifications.push(item) }),
    useProductImageCache: () => ({ remember() {} }),
    useStoreContext: () => ({ store, requireStore: () => store.value }),
    useProductApi: () => ({
      listFavorites: async () => ({ items: [{ productId: '101' }, { productId: '102' }] }),
      clearFavorites: async () => { calls++; await clear() },
    }),
  })
  return { vm, store, notifications, calls: () => calls }
}

test('clearing requires confirmation and resets list, selection and filters only after success', async () => {
  let finish!: () => void
  const p = favoritesPage(() => new Promise<void>(resolve => { finish = resolve }))
  await p.vm.fetchFavorites()
  await p.vm.confirmClearAll()
  assert.equal(p.calls(), 0)
  p.vm.searchQuery = 'filtered'
  p.vm.selectedCategory = 'hidden'
  p.vm.isBatchMode = true
  p.vm.selectedIds.add('101')
  p.vm.requestClearAll()
  const pending = p.vm.confirmClearAll()
  assert.equal(p.vm.items.length, 2)
  assert.equal(p.vm.isClearing, true)
  assert.equal(p.vm.clearDisabled, true)
  await p.vm.confirmClearAll()
  assert.equal(p.calls(), 1)
  finish()
  await pending
  assert.equal(p.vm.items.length, 0)
  assert.equal(p.vm.selectedIds.size, 0)
  assert.equal(p.vm.searchQuery, '')
  assert.equal(p.vm.selectedCategory, 'all')
  assert.equal(p.vm.isBatchMode, false)
  assert.equal(p.vm.showClearModal, false)
  assert.equal(p.notifications.at(-1)?.color, 'success')
})

test('a failed clear preserves favorites and allows retry without success notification', async () => {
  let fail = true
  const p = favoritesPage(async () => { if (fail) throw new Error('offline') })
  await p.vm.fetchFavorites()
  p.vm.requestClearAll()
  await p.vm.confirmClearAll()
  assert.equal(p.vm.items.length, 2)
  assert.equal(p.vm.showClearModal, true)
  assert.equal(p.vm.isClearing, false)
  assert.equal(p.notifications.at(-1)?.color, 'error')
  fail = false
  await p.vm.confirmClearAll()
  assert.equal(p.vm.items.length, 0)
})

test('changing stores after opening confirmation never clears the new store', async () => {
  const p = favoritesPage()
  await p.vm.fetchFavorites()
  p.vm.requestClearAll()
  p.store.value = { storeId: '11' }
  await p.vm.confirmClearAll()
  assert.equal(p.calls(), 0)
  assert.equal(p.vm.items.length, 2)
  assert.equal(p.notifications.at(-1)?.color, 'error')
})

test('a late successful response does not clear the new store display', async () => {
  let finish!: () => void
  const p = favoritesPage(() => new Promise<void>(resolve => { finish = resolve }))
  await p.vm.fetchFavorites()
  p.vm.requestClearAll()
  const pending = p.vm.confirmClearAll()
  p.store.value = { storeId: '11' }
  p.vm.items = [{ productId: 'other-store' }]
  finish()
  await pending
  assert.equal(p.vm.items[0].productId, 'other-store')
})

test('empty visible lists can still clear hidden or off-page favorites', async () => {
  const p = favoritesPage()
  await p.vm.fetchFavorites()
  p.vm.items = []
  p.vm.requestClearAll()
  await p.vm.confirmClearAll()
  assert.equal(p.calls(), 1)
})

test('product API clears the whole current store, without filtering, and rejects failed replies', async () => {
  const calls: string[] = []
  let success = true
  const api = runInNewContext(loadComposable('useProductApi'), {
    useApi: () => ({
      del: async (path: string) => { calls.push(path); return { success } },
    }),
    useI18n: () => ({ t: (key: string) => key, locale: ref('en-US') }),
    useState: () => ref({}),
    useStoreContext: () => ({ apiPath: (path: string) => `/v1/consumer/stores/shop-a${path}` }),
  })
  await api.clearFavorites()
  assert.deepEqual(calls, ['/v1/consumer/stores/shop-a/favorites/all'])
  success = false
  await assert.rejects(api.clearFavorites(), /common.actionFailed/)
})

test('clear action and confirmation copy exist in every supported locale', () => {
  for (const locale of ['en-US', 'zh-CN', 'zh-TW']) {
    const messages = JSON.parse(readFileSync(new URL(`../i18n/locales/${locale}.json`, import.meta.url), 'utf8'))
    for (const key of ['clearAll', 'clearConfirm', 'clearSuccess']) assert.ok(messages.favorites[key])
  }
})
