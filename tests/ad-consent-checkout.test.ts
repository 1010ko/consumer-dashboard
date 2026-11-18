import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { loadCheckoutDraft, saveCheckoutDraft } from '../app/utils/checkout-draft.ts'

function memoryStorage() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')

test('checkout draft round-trips only for the same product', () => {
  const st = memoryStorage()
  assert.equal(saveCheckoutDraft({ storeProductId: 'p1', storeSkuId: 's1', account: 'acc', email: 'a@b.c', server: '', notifyEmail: 'n@b.c', elements: { EMAIL: 'a@b.c' } }, st), true)
  assert.deepEqual(loadCheckoutDraft('p1', st)?.elements, { EMAIL: 'a@b.c' })
  assert.equal(loadCheckoutDraft('p1', st)?.notifyEmail, 'n@b.c')
  assert.equal(loadCheckoutDraft('p2', st), null)
})

test('checkout draft tolerates broken or missing storage', () => {
  const st = memoryStorage()
  st.setItem('fl_checkout_draft', '{oops')
  assert.equal(loadCheckoutDraft('p1', st), null)
  assert.equal(saveCheckoutDraft({ storeProductId: 'p', storeSkuId: '', account: '', email: '', server: '', notifyEmail: '', elements: {} }, null), false)
  const throwing = { getItem: () => { throw new Error('denied') }, setItem: () => { throw new Error('denied') } }
  assert.equal(loadCheckoutDraft('p1', throwing), null)
  assert.equal(saveCheckoutDraft({ storeProductId: 'p', storeSkuId: '', account: '', email: '', server: '', notifyEmail: '', elements: {} }, throwing), false)
})

test('buy now keeps personal data out of the order-confirm URL when storage works', () => {
  const src = read('app/composables/useProductDetailPage.ts')
  const base = src.match(/const base = \{([^}]*)\}/)?.[1] ?? ''
  assert.ok(base, 'base query must exist')
  assert.doesNotMatch(base, /email|account|elements|notifyEmail|server/i)
  assert.match(src, /saveCheckoutDraft\(draft\)\s*\?\s*base/)
})

test('pixels load only after consent when the store requires it', () => {
  const src = read('app/composables/useAdTracking.ts')
  const install = src.slice(src.indexOf('function installPixels'), src.indexOf('async function ensurePixels'))
  assert.match(install, /!consentGranted\(\)/)
  assert.match(src, /consentRequired = r\?\.consentRequired !== false/)
  // 未同意时不把匹配信息交给服务端
  assert.match(src, /!consentGranted\(\)\) return \{ consent: false, fbp: '', fbc: '', sourceUrl: '' \}/)
})

test('browser purchase value uses the net order amount like the server postback', () => {
  const src = read('app/composables/usePaymentResultPage.ts')
  const fn = src.slice(src.indexOf('function trackPurchase'), src.indexOf('async function fetchOrderDetail'))
  assert.match(fn, /brief\?\.totalAmount/)
  assert.doesNotMatch(fn, /chargedAmount|payAmount/)
})

test('checkout pixel event shares the server event id', () => {
  const src = read('app/composables/useOrderConfirmPage.ts')
  assert.match(src, /track\('checkout', \{ eventId: `checkout_\$\{orderRes\.orderNo\}`/)
})
