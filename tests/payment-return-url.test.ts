import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import {
  paymentResultPath,
  paymentResultStatus,
  paymentReturnUrl,
} from '../app/utils/payment-result.ts'

const paymentEntryFiles = [
  'app/composables/useOrderConfirmPage.ts',
  'app/composables/usePaymentProcessingPage.ts',
  'app/composables/useOrderDetailPage.ts',
]

test('payment provider return URLs contain only the order number', () => {
  for (const file of paymentEntryFiles) {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
    const returnUrls = source.match(/returnUrl:\s*[^\n]+/g) ?? []

    assert.ok(returnUrls.length > 0, `${file} must define a payment return URL`)
    for (const returnUrl of returnUrls) {
      assert.doesNotMatch(returnUrl, /[?&]status=/, `${file} must not send a status to the payment provider`)
    }
  }
})

test('payment result does not infer success from a missing status query', () => {
  const source = readFileSync(new URL('../app/composables/usePaymentResultPage.ts', import.meta.url), 'utf8')

  assert.doesNotMatch(
    source,
    /route\.query\.status\s*!==\s*['"]fail['"]/,
    'payment-result must derive status from the order instead of treating a missing query as success',
  )
})

test('payment result URLs carry an encoded order number without a status', () => {
  assert.equal(
    paymentReturnUrl('http://consumer.example.test', 'ORD 1&2'),
    'http://consumer.example.test/payment-result?orderNo=ORD+1%262',
  )
  assert.equal(paymentResultPath('ORDPRTT4NWVIXQS5BC4P2DR2BDW4I'), '/payment-result?orderNo=ORDPRTT4NWVIXQS5BC4P2DR2BDW4I')
})

test('payment result carries the payment number when known', () => {
  assert.equal(paymentResultPath('ORD1', 'PAY 1'), '/payment-result?orderNo=ORD1&paymentNo=PAY+1')
})

test('a failed payment on an unpaid order shows payment failed', () => {
  assert.equal(paymentResultStatus('wait_pay', 'failed'), 'fail')
  assert.equal(paymentResultStatus('wait_pay', 'expired'), 'fail')
  assert.equal(paymentResultStatus('wait_pay', 'pending'), 'pending')
  assert.equal(paymentResultStatus('paid', 'failed'), 'success')
})

test('payment result status is derived from the order status', () => {
  assert.equal(paymentResultStatus('paid'), 'success')
  assert.equal(paymentResultStatus('completed'), 'success')
  assert.equal(paymentResultStatus('cancelled'), 'fail')
  assert.equal(paymentResultStatus('wait_pay'), 'pending')
  assert.equal(paymentResultStatus(), 'pending')
})
