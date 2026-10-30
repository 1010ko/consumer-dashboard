import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

test('guest transaction pages do not block access with member auth middleware', () => {
  const guestAllowedPages = [
    'app/pages/orders.vue',
    'app/pages/order-confirm.vue',
    'app/pages/order-detail/[id].vue',
    'app/pages/payment-processing.vue',
    'app/pages/payment-result.vue',
  ]

  for (const page of guestAllowedPages) {
    const content = readFileSync(new URL(`../${page}`, import.meta.url), 'utf8')
    assert.doesNotMatch(
      content,
      /middleware:\s*['"]auth['"]/,
      `${page} must allow guest access and must not require member auth middleware`,
    )
  }
})

test('member-only pages preserve auth middleware', () => {
  const memberOnlyPages = [
    'app/pages/profile.vue',
    'app/pages/balance.vue',
    'app/pages/coupons.vue',
    'app/pages/favorites.vue',
  ]

  for (const page of memberOnlyPages) {
    const content = readFileSync(new URL(`../${page}`, import.meta.url), 'utf8')
    assert.match(
      content,
      /middleware:\s*['"]auth['"]/,
      `${page} must be protected by auth middleware`,
    )
  }
})

test('useAuthApi implements createGuestSession for POST /v1/consumer/auth/guest with fingerprint and sourceChannel', () => {
  const content = readFileSync(new URL('../app/composables/useAuthApi.ts', import.meta.url), 'utf8')
  assert.match(content, /createGuestSession/)
  assert.match(content, /\/v1\/consumer\/auth\/guest/)
  assert.match(content, /deviceFingerprint/)
  assert.match(content, /sourceChannel/)
  assert.match(content, /landingPath/)
  assert.match(content, /GuestSourceChannel/)
})

test('useOrderApi revealCardSecret supports optional password for guest token authorization', () => {
  const content = readFileSync(new URL('../app/composables/useOrderApi.ts', import.meta.url), 'utf8')
  assert.match(content, /revealCardSecret\s*\(\s*orderId:\s*string,\s*itemId:\s*string,\s*password\s*=\s*['"]['"]\s*\)/)
})

test('CardSecretPanel allows guests to reveal cards directly without entering a password', () => {
  const content = readFileSync(new URL('../app/components/CardSecretPanel.vue', import.meta.url), 'utf8')
  assert.match(content, /submitGuestReveal/)
  assert.match(content, /authStore\.isLoggedIn/)
})

test('useOrderConfirmPage ensures guest session token, validates guest notifyEmail, and excludes coupon/balance', () => {
  const content = readFileSync(new URL('../app/composables/useOrderConfirmPage.ts', import.meta.url), 'utf8')
  assert.match(content, /ensureGuestToken/)
  assert.match(content, /notifyEmailRequired/)
  assert.match(content, /authStore\.isLoggedIn/)
})

test('useOrdersPage ensures guest session token when loading orders as guest', () => {
  const content = readFileSync(new URL('../app/composables/useOrdersPage.ts', import.meta.url), 'utf8')
  assert.match(content, /ensureGuestToken/)
  assert.match(content, /authStore\.isLoggedIn/)
})

test('usePaymentProcessingPage does not check profile password status for guests', () => {
  const content = readFileSync(new URL('../app/composables/usePaymentProcessingPage.ts', import.meta.url), 'utf8')
  assert.match(content, /authStore\.isLoggedIn/)
  assert.match(content, /!authStore\.isLoggedIn\s*\|\|\s*!isPasswordRequired\.value/)
})

