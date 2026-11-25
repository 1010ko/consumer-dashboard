import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'
import { runInNewContext } from 'node:vm'

import { computed, nextTick, reactive, ref, watch } from 'vue'

function productsPage(total: number) {
  const calls: { page?: number; pageSize?: number; category?: string }[] = []
  const query = ref<Record<string, string>>({})
  const source = stripTypeScriptTypes(
    readFileSync(new URL('../app/composables/useProductsPage.ts', import.meta.url), 'utf8')
      .replace(/^import[\s\S]*?from [^\n]+\n/gm, '')
      .replace('export function useProductsPage', 'function useProductsPage'),
  ) + '\nuseProductsPage()'
  let mounted!: () => void
  const vm = runInNewContext(source, {
    computed, reactive, ref, watch,
    onMounted: (fn: () => void) => { mounted = fn },
    useI18n: () => ({ t: (key: string) => key }),
    useRoute: () => ({ get query() { return query.value } }),
    useRouter: () => ({ replace: ({ query: q }: { query: Record<string, string> }) => { query.value = q } }),
    useAppShell: () => ({ categories: ref([{ id: 'c1', name: 'C1' }]) }),
    useStoreContext: () => ({ store: ref({ storeId: '1' }) }),
    useProductApi: () => ({
      listProducts: async (params: { page?: number; pageSize?: number; category?: string }) => {
        calls.push(params)
        const size = params.pageSize ?? 20
        const start = ((params.page ?? 1) - 1) * size
        const count = Math.max(0, Math.min(size, total - start))
        return { items: Array.from({ length: count }, (_, i) => ({ storeProductId: String(start + i + 1) })), total: String(total) }
      },
    }),
  })
  return { vm, calls, mount: async () => { mounted(); await flush() } }
}

async function flush() {
  for (let i = 0; i < 5; i++) { await nextTick(); await new Promise(r => setTimeout(r, 0)) }
}

test('store products page can load every matching product beyond the first page', async () => {
  const p = productsPage(120)
  await p.mount()
  assert.equal(p.vm.totalCount, 120)
  assert.equal(p.vm.products.length, 50)
  assert.equal(p.vm.hasMore, true)
  while (p.vm.hasMore) {
    p.vm.loadMore()
    await flush()
  }
  assert.equal(p.vm.products.length, 120)
  assert.deepEqual(p.calls.map(c => c.page), [1, 2, 3])
  assert.equal(new Set(p.vm.products.map((x: { storeProductId: string }) => x.storeProductId)).size, 120)
})

test('changing the category goes back to the first page', async () => {
  const p = productsPage(120)
  await p.mount()
  p.vm.loadMore()
  await flush()
  assert.equal(p.vm.products.length, 100)
  p.vm.setCategory('c1')
  await flush()
  assert.equal(p.calls.at(-1)!.page, 1)
  assert.equal(p.calls.at(-1)!.category, 'c1')
  assert.equal(p.vm.products.length, 50)
  assert.equal(p.vm.hasMore, true)
})
