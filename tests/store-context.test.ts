import assert from 'node:assert/strict'
import test from 'node:test'

import {
  classifyStoreContextError,
  normalizeHost,
  hasStorePrefix,
  storeContextKey,
  storeContextQuery,
  storeSlugFromPath,
  stripStorePrefix,
  withStorePrefix,
} from '../app/utils/store-context.ts'

test('normalizeHost canonicalizes domains, default ports, and IPv6 hosts', () => {
  assert.equal(normalizeHost(' EXAMPLE.COM. '), 'example.com')
  assert.equal(normalizeHost('example.com:443'), 'example.com')
  assert.equal(normalizeHost('localhost:3001', 'http:'), 'localhost:3001')
  assert.equal(normalizeHost('[::1]:3000', 'http:'), '[::1]:3000')
})

test('normalizeHost rejects values that are not a single host', () => {
  assert.equal(normalizeHost('example.com/path'), '')
  assert.equal(normalizeHost('example.com, attacker.example'), '')
  assert.equal(normalizeHost('*.example.com'), '')
  assert.equal(normalizeHost('example.com\r\nx-forwarded-host: attacker.example'), '')
})

test('store path helpers preserve query strings and avoid duplicate prefixes', () => {
  assert.equal(storeSlugFromPath('/s/acme-shop/products?q=gift'), 'acme-shop')
  assert.equal(hasStorePrefix('/s/bad_slug/products'), true)
  assert.equal(storeSlugFromPath('/s/bad_slug/products'), '')
  assert.equal(stripStorePrefix('/s/acme-shop/products?q=gift'), '/products?q=gift')
  assert.equal(stripStorePrefix('/s/acme-shop?auth=login'), '/?auth=login')
  assert.equal(withStorePrefix('/products?q=gift', 'acme-shop'), '/s/acme-shop/products?q=gift')
  assert.equal(withStorePrefix('/s/acme-shop/orders', 'acme-shop'), '/s/acme-shop/orders')
  assert.equal(withStorePrefix('https://payments.example/return', 'acme-shop'), 'https://payments.example/return')
})

test('store context key isolates host bindings and path stores', () => {
  assert.equal(storeContextKey('LOCALHOST:3001', '', 'http:'), 'localhost:3001|-')
  assert.equal(storeContextKey('shop.example.com:443', 'acme-shop'), 'shop.example.com|acme-shop')
  assert.notEqual(
    storeContextKey('localhost:3001', '', 'http:'),
    storeContextKey('localhost:3002', '', 'http:'),
  )
})

test('store context backend reasons fail closed without guessing legacy reasons', () => {
  assert.deepEqual(storeContextQuery('acme-shop'), { slug: 'acme-shop' })
  assert.equal(storeContextQuery(''), undefined)
  assert.equal(classifyStoreContextError('STORE_NOT_BOUND', false), 'unbound')
  assert.equal(classifyStoreContextError('STORE_NOT_BOUND', true), 'unavailable')
  assert.equal(classifyStoreContextError('STORE_CONTEXT_CONFLICT', true), 'conflict')
  assert.equal(classifyStoreContextError('STORE_SUSPENDED', true), 'error')
  assert.equal(classifyStoreContextError('STORE_SLUG_DEBUG_DISABLED', true), 'unavailable')
})
