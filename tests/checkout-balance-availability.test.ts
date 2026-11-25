import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { hasBalanceMethod, reconcilePayMethod } from '../app/utils/pay-methods.ts'

test('balance is available only when the server lists BALANCE for the store country', () => {
  assert.equal(hasBalanceMethod([{ methodCode: 'BALANCE' }, { methodCode: 'CARD' }]), true)
  assert.equal(hasBalanceMethod([{ methodCode: 'balance' }]), true)
  assert.equal(hasBalanceMethod([{ methodCode: 'CARD' }]), false)
  assert.equal(hasBalanceMethod(undefined), false)
})

test('unavailable balance is never kept or picked as the default payment method', () => {
  assert.equal(reconcilePayMethod('BALANCE', ['CARD', 'PAYPAL'], false), 'CARD')
  assert.equal(reconcilePayMethod('BALANCE', [], false), '')
  assert.equal(reconcilePayMethod('', ['CARD'], false), 'CARD')
})

test('available balance keeps the existing default and correction behaviour', () => {
  assert.equal(reconcilePayMethod('BALANCE', ['CARD'], true), 'BALANCE')
  assert.equal(reconcilePayMethod('PAYPAL', ['CARD', 'PAYPAL'], true), 'PAYPAL')
  assert.equal(reconcilePayMethod('GONE', ['CARD'], true), 'CARD')
  assert.equal(reconcilePayMethod('GONE', [], true), 'BALANCE')
})

test('checkout pages decide balance from the server list instead of always showing it', () => {
  for (const file of ['app/composables/useOrderConfirmPage.ts', 'app/composables/useOrderDetailPage.ts']) {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
    assert.match(source, /hasBalanceMethod\(/, `${file} must ask the server whether balance is routable`)
    assert.match(source, /reconcilePayMethod\(/, `${file} must not keep an unavailable balance selected`)
    assert.match(source, /showBalance\.value\s*\?\s*\[\s*walletMethod\.value/, `${file} must only list balance when it is available`)
  }
  for (const file of [
    'app/templates/default/views/OrderConfirmView.vue',
    'app/templates/arcade/views/OrderConfirmView.vue',
    'app/templates/default/views/OrderDetailView.vue',
    'app/templates/arcade/views/OrderDetailView.vue',
  ]) {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
    assert.match(source, /v-if="showBalance"[\s\S]{0,200}'BALANCE'/, `${file} must only render the balance option when it is available`)
  }
})
