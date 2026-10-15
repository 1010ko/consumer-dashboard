import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'
import { runInNewContext } from 'node:vm'

import { computed, reactive, ref } from 'vue'

import * as claimHelpers from '../app/utils/grant-claim.ts'

function page(kind: 'activity' | 'legacy') {
  const name = kind === 'activity' ? 'useActivityPage' : 'useGrantClaimPage'
  const source = stripTypeScriptTypes(
    readFileSync(new URL(`../app/composables/${name}.ts`, import.meta.url), 'utf8')
      .replace(/^import[\s\S]*?from [^\n]+\n/gm, '')
      .replace(`export function ${name}`, `function ${name}`),
  )
  let suspended = false
  let claims = 0
  const failIfUnavailable = () => {
    if (suspended) throw { reason: 'ACTIVITY_UNAVAILABLE', message: 'Activity temporarily unavailable.' }
  }
  const cover = async () => {
    failIfUnavailable()
    return { activityStatus: 'active', taskStatus: 'active', publicLinkEnabled: true, grantType: 'balance' }
  }
  const mine = async () => {
    failIfUnavailable()
    return { myStatus: 'claimable', claimStatus: 'claimable', grantType: 'balance' }
  }
  const claim = async () => {
    claims++
    failIfUnavailable()
    return { grantType: 'balance', items: [], entitlementIds: [] }
  }
  const vm = runInNewContext(`${source}\n${name}()`, {
    ...claimHelpers,
    computed, reactive, ref,
    watch() {},
    onMounted() {},
    onBeforeUnmount() {},
    useHead() {},
    nextTick: (fn: () => void) => Promise.resolve().then(fn),
    document: { body: { getBoundingClientRect: () => ({ height: 0 }) } },
    useRoute: () => ({ params: { key: 'key', activity: 'event' }, query: { token: 'token' }, fullPath: '/e/key/event' }),
    useI18n: () => ({ t: (key: string) => key }),
    useToast: () => ({ add() {} }),
    useAuthStore: () => ({ token: 'token', user: {}, logout() {} }),
    useStoreContext: () => ({ path: (path: string) => path }),
    useAuthModal: () => ({ openLogin() {}, openRegister() {} }),
    formatDateTime: () => '',
    formatMoney: () => '',
    navigateTo: async () => {},
    useEntitlementApi: () => ({
      getActivity: cover, getMyActivity: mine, claimActivity: claim,
      getGrantClaimView: cover, getMyGrantClaimView: mine, claimGrant: claim,
    }),
  })
  return { vm, suspend: () => { suspended = true }, resume: () => { suspended = false }, claims: () => claims }
}

for (const kind of ['activity', 'legacy'] as const) {
  test(`${kind}: suspended read never offers claiming, resume reload restores eligibility`, async () => {
    const p = page(kind)
    p.suspend()
    await p.vm.load()
    assert.equal(p.vm.state, 'unavailable')
    assert.equal(p.vm.view, null)
    await p.vm.claim()
    assert.equal(p.claims(), 0)
    p.resume()
    await p.vm.load()
    assert.equal(p.vm.state, 'claimable')
  })

  test(`${kind}: suspension after opening removes the stale claim button`, async () => {
    const p = page(kind)
    await p.vm.load()
    assert.equal(p.vm.state, 'claimable')
    p.suspend()
    await p.vm.claim()
    assert.equal(p.vm.state, 'unavailable')
    assert.equal(p.vm.mine, null)
    await p.vm.claim()
    assert.equal(p.claims(), 1)
  })
}

test('activity: a silent refresh must not leave a claimable suspension screen', async () => {
  const p = page('activity')
  await p.vm.load()
  p.suspend()
  await p.vm.load({ silent: true })
  assert.equal(p.vm.state, 'unavailable')
})

test('unavailable is localized generically in all consumer locales and does not display metadata', () => {
  for (const locale of ['en-US', 'zh-CN', 'zh-TW']) {
    const messages = JSON.parse(readFileSync(new URL(`../i18n/locales/${locale}.json`, import.meta.url), 'utf8'))
    assert.ok(messages.apiErrors.ACTIVITY_UNAVAILABLE)
    assert.doesNotMatch(messages.apiErrors.ACTIVITY_UNAVAILABLE, /enterprise|企业|企業/i)
  }
  for (const file of ['ActivityView', 'GrantClaimView']) {
    const source = readFileSync(new URL(`../app/templates/default/views/${file}.vue`, import.meta.url), 'utf8')
    const notice = source.split(`v-else-if="state === 'unavailable'"`)[1]?.split('<div v-else-if=')[0] || ''
    assert.ok(notice.includes('apiErrors.ACTIVITY_UNAVAILABLE'))
    assert.doesNotMatch(notice, /loadErrorMessage|status_reason|statusReason|v-html/)
  }
})
