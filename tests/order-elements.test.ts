import assert from 'node:assert/strict'
import test from 'node:test'

import { elementDisplayValue, pickOrderElements, visibleOrderElements } from '../app/utils/order-elements.ts'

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

test('legacy top-up details hide an invented server without changing configured choices', () => {
  const polluted = visibleOrderElements({ account: '', email: 'buyer@example.com', EMAIL: 'buyer@example.com', server: '亚服' })
  assert.equal(polluted.legacyDefaultServer, true)
  assert.deepEqual(polluted.elements, { EMAIL: 'buyer@example.com' })

  const actual = visibleOrderElements({ account: '', email: '', server: '亚服', SERVER: { code: 'us', name: '美服' } })
  assert.equal(actual.legacyDefaultServer, false)
  assert.deepEqual(actual.elements, { SERVER: { code: 'us', name: '美服' } })
  assert.equal(elementDisplayValue(actual.elements.SERVER), '美服')
})
