import assert from 'node:assert/strict'
import test from 'node:test'

import { elementDisplayValue, pickOrderElements } from '../app/utils/order-elements.ts'

test('COMBO_NONE does not turn contact data or a default server into order elements', () => {
  const input = { ACCOUNT: '', EMAIL: 'buyer@example.com', SERVER: '亚服' }
  assert.deepEqual(pickOrderElements([], code => input[code as keyof typeof input] ?? ''), {})
})

test('only configured and nonempty atoms are sent, preserving an explicit server choice', () => {
  const input = { ACCOUNT: '', EMAIL: ' buyer@example.com ', SERVER: '美服' }
  const valueFor = (code: string) => input[code as keyof typeof input] ?? ''
  assert.deepEqual(pickOrderElements([{ atomCode: 'EMAIL' }], valueFor), {
    EMAIL: 'buyer@example.com',
  })

  assert.deepEqual(pickOrderElements([{ atomCode: 'ACCOUNT' }, { atomCode: 'SERVER' }], valueFor), {
    SERVER: '美服',
  })
})

test('structured delivery values show their saved code and name', () => {
  assert.equal(elementDisplayValue({ code: 'us', name: '美服' }), '{"code":"us","name":"美服"}')
})
