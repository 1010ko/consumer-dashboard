import assert from 'node:assert/strict'
import test from 'node:test'

import { hubArFromQuery, regionSwitchUrl, returnPathWithoutAuth, safeReturnPath } from '../app/utils/sso.ts'

test('hub mode only for an auth-request-like id', () => {
  const id = 'zbWrPHSrnNAJ3e4r5tyxj9iZLnnkNRtJAKRCFsIh-tQ'
  assert.equal(hubArFromQuery(id), id)
  for (const bad of ['', 'short', '<script>', ['x'], undefined, 'a b c d e f g h i j k l m n o p q r s']) {
    assert.equal(hubArFromQuery(bad), '')
  }
})

test('return path stays on this site', () => {
  assert.equal(safeReturnPath('/orders?tab=1'), '/orders?tab=1')
  for (const bad of ['', '//evil.com', '/\\evil.com', 'https://evil.com', 'orders', 42]) {
    assert.equal(safeReturnPath(bad), '/')
  }
})

test('return path drops the auth dialog parameters', () => {
  assert.equal(
    returnPathWithoutAuth('/grant/x', { auth: 'login', redirect: '/a', token: 't', verify_token: 'v', inviteToken: 'i', tags: ['a', 'b'] }),
    '/grant/x?inviteToken=i&tags=a&tags=b',
  )
  assert.equal(returnPathWithoutAuth('/', { auth: 'register' }), '/')
})

test('region switch goes through the target store sso entry only when logged in', () => {
  assert.equal(regionSwitchUrl('https://fr.example.com/', false), 'https://fr.example.com')
  assert.equal(regionSwitchUrl('https://fr.example.com', true), 'https://fr.example.com/auth/login?prompt=none&return_to=%2F')
})
