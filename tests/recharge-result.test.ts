import assert from 'node:assert/strict'
import test from 'node:test'

import { rechargeResultStatus, returnedPaymentNo } from '../app/utils/recharge-result.ts'

test('recharge succeeds only once the recharge order is credited', () => {
  assert.equal(rechargeResultStatus('succeeded', 'success'), 'success')
  assert.equal(rechargeResultStatus('succeeded', 'pending'), 'pending')
  assert.equal(rechargeResultStatus('pending', 'pending'), 'pending')
})

test('a failed, expired or canceled payment fails the recharge', () => {
  assert.equal(rechargeResultStatus('failed', 'pending'), 'failed')
  assert.equal(rechargeResultStatus('expired', ''), 'failed')
  assert.equal(rechargeResultStatus('canceled', 'pending'), 'failed')
  assert.equal(rechargeResultStatus('pending', 'failed'), 'failed')
})

test('the cashier return URL hands back the payment number', () => {
  assert.equal(returnedPaymentNo({ paymentNo: 'PAY123' }), 'PAY123')
  assert.equal(returnedPaymentNo({ paymentNo: ['PAY1', 'PAY2'] }), 'PAY1')
  assert.equal(returnedPaymentNo({}), '')
})
