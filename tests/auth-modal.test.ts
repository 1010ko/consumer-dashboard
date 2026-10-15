import assert from 'node:assert/strict'
import test from 'node:test'
import { useAuthModal } from '../app/composables/useAuthModal.ts'

test('enterprise registration context is copied, survives tab changes and clears on reopen/close', () => {
  const state = new Map<string, { value: unknown }>()
  const stub = <T>(key: string, initial: () => T) => {
    if (!state.has(key)) state.set(key, { value: initial() })
    return state.get(key)
  }
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'useState')
  Object.defineProperty(globalThis, 'useState', { configurable: true, value: stub })
  try {
    const modal = useAuthModal()
    const context = { activityPathKey: 'acme', activityCode: 'GT01' }
    modal.openLogin({ registration: context, verifyReturn: '/e/acme/GT01' })
    context.activityCode = 'changed'
    modal.tab.value = 'register'
    assert.deepEqual(modal.enterpriseRegistration.value, { activityPathKey: 'acme', activityCode: 'GT01' })
    modal.close()
    assert.equal(modal.enterpriseRegistration.value, null)
    modal.openRegister({ registration: { grantToken: 'claim-token' } })
    assert.deepEqual(modal.enterpriseRegistration.value, { grantToken: 'claim-token' })
    modal.openLogin()
    assert.equal(modal.enterpriseRegistration.value, null)
  } finally {
    if (previous) Object.defineProperty(globalThis, 'useState', previous)
    else Reflect.deleteProperty(globalThis, 'useState')
  }
})
