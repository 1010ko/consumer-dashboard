import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { computed, reactive, ref } from 'vue'

interface Item { id: string; source: 'platform' | 'store'; question: string; answer: string; category: string }

function helpPage(fetch: () => Promise<{ items?: Item[] }>, mounted = true) {
  const store = ref({ storeId: '10' })
  const locale = ref('en-US')
  let changed = () => {}
  let watchRegistered = false
  const source = stripTypeScriptTypes(
    readFileSync(new URL('../app/composables/useHelpPage.ts', import.meta.url), 'utf8')
      .replace(/^import[^\n]+\n/gm, '')
      .replace('export function useHelpPage', 'function useHelpPage'),
  ) + '\nuseHelpPage()'
  const vm = runInNewContext(source, {
    computed, reactive, ref,
    useI18n: () => ({ t: (key: string) => key, locale }),
    useFaqApi: () => ({ getStoreFaq: fetch }),
    useStoreContext: () => ({ store }),
    onMounted(callback: () => void) { if (mounted) callback() },
    watch(_sources: unknown, callback: () => void) { changed = callback; watchRegistered = true },
  })
  return { vm, locale, store, change: () => changed(), isWatching: () => watchRegistered }
}

test('server render remains in a stable loading state until client mounting', () => {
  let calls = 0
  const p = helpPage(async () => { calls++; return { items: [] } }, false)
  assert.equal(p.isWatching(), false)
  assert.equal(calls, 0)
  assert.equal(p.vm.loading, true)
})

test('help separates platform and store content and searches answers within categories', async () => {
  const p = helpPage(async () => ({ items: [
    { id: '1', source: 'platform', category: 'payment', question: 'Payments', answer: 'Cards accepted' },
    { id: '2', source: 'store', category: 'product', question: 'Activate', answer: 'Enter your code' },
  ] }))
  await p.vm.reload()
  assert.equal(p.vm.platformItems.length, 1)
  assert.equal(p.vm.storeItems.length, 1)
  p.vm.search = ' CODE '
  assert.equal(p.vm.platformItems.length, 0)
  assert.equal(p.vm.storeItems.length, 1)
  p.vm.category = 'payment'
  assert.equal(p.vm.storeItems.length, 0)
})

test('failed help reads show an error, never built-in fake FAQ, and allow retry', async () => {
  let fail = true
  const p = helpPage(async () => {
    if (fail) throw new Error('offline')
    return { items: [] }
  })
  await p.vm.reload()
  assert.equal(p.vm.failed, true)
  assert.equal(p.vm.loading, false)
  assert.equal(p.vm.platformItems.length, 0)
  fail = false
  await p.vm.reload()
  assert.equal(p.vm.failed, false)
})

test('store and language changes reload content and ignore late replies in either order', async () => {
  const resolvers: Array<(reply: { items: Item[] }) => void> = []
  const p = helpPage(() => new Promise(resolve => resolvers.push(resolve)))
  const old = p.vm.reload()
  p.locale.value = 'zh-CN'
  p.vm.category = 'payment'
  p.change()
  assert.equal(p.vm.category, '')
  resolvers[1]!({ items: [{ id: '2', source: 'store', category: 'product', question: 'Current', answer: 'Current' }] })
  await Promise.resolve()
  resolvers[0]!({ items: [{ id: '1', source: 'platform', category: 'payment', question: 'Old', answer: 'Old' }] })
  await old
  assert.equal(p.vm.storeItems[0].id, '2')
  assert.equal(p.vm.platformItems.length, 0)
  p.store.value = { storeId: '11' }
  p.change()
  assert.equal(p.vm.storeItems.length, 0)
  resolvers[2]!({ items: [] })
  await new Promise<void>(resolve => setImmediate(resolve))
  assert.equal(p.vm.loading, false)
})

test('help route is template-backed and all supported locales contain the required copy', () => {
  const page = readFileSync(new URL('../app/pages/help.vue', import.meta.url), 'utf8')
  assert.match(page, /TemplateView name="Help"/)
  for (const locale of ['en-US', 'zh-CN', 'zh-TW']) {
    const messages = JSON.parse(readFileSync(new URL(`../i18n/locales/${locale}.json`, import.meta.url), 'utf8'))
    for (const key of ['title', 'platform', 'store', 'search', 'loadFailed', 'retry', 'empty']) assert.ok(messages.help[key])
  }
})
