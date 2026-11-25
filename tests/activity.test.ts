import assert from 'node:assert/strict'
import test from 'node:test'

import {
  activityMode,
  activityResultTarget,
  activityState,
  clearedRatio,
  embedTargetOrigins,
} from '../app/utils/grant-claim.ts'
import { matchLanguage } from '../app/utils/regionDetect.ts'
import { clearVerifyReturn, isSafeReturnPath, saveVerifyReturn, takeVerifyReturn } from '../app/utils/verify-return.ts'
import { isDocumentRequest, matchActivityPath, sanitizeEmbedOrigins, withFrameAncestors } from '../server/utils/frame-ancestors.ts'

const cover = (activityStatus = 'active', publicLinkEnabled = true) => ({ activityStatus, publicLinkEnabled })
const me = (myStatus: string, notClaimableReason = '') => ({ myStatus, notClaimableReason })

test('activity state: claimed wins, then activity status, then my status', () => {
  assert.equal(activityState(cover('expired'), me('claimed'), true), 'claimed')
  assert.equal(activityState(cover('expired'), me('not_eligible'), true), 'expired')
  assert.equal(activityState(cover('expired'), null, false), 'expired')
  assert.equal(activityState(cover('ended'), me('not_eligible', 'TASK_NOT_CLAIMABLE'), true), 'cancelled')
  assert.equal(activityState(cover(), me('claimable'), true), 'claimable')
  assert.equal(activityState(cover(), me('not_in_list'), false), 'notInList')
})

test('activity state: balance activities report task stages', () => {
  const balance = (activityStatus: string, expiresAt: string) => ({ activityStatus, publicLinkEnabled: true, expiresAt })
  const now = Date.parse('2026-11-12T03:21:00Z')
  assert.equal(activityState(balance('fulfilled', '2026-11-12T03:20:17Z'), me('not_eligible'), true, now), 'expired')
  assert.equal(activityState(balance('fulfilled', '2026-11-13T00:00:00Z'), me('not_eligible'), true, now), 'cancelled')
  assert.equal(activityState(balance('fulfilled', '2026-11-12T03:20:17Z'), me('claimed'), true, now), 'claimed')
  assert.equal(activityState(balance('sent', '2026-11-13T00:00:00Z'), me('claimable'), true, now), 'claimable')
  // 过了领取期限、到期扫描还没把任务推到 fulfilled：按已过期，不落到账号提示或登录引导
  for (const stage of ['created', 'sent', 'claimed']) {
    assert.equal(activityState(balance(stage, '2026-11-12T03:20:17Z'), me('not_eligible'), true, now), 'expired')
    assert.equal(activityState(balance(stage, '2026-11-12T03:20:17Z'), null, true, now), 'expired')
    assert.equal(activityState(balance(stage, '2026-11-12T03:20:17Z'), me('claimed'), true, now), 'claimed')
  }
})

test('activity state: signed out (no /me) asks to sign in unless only the personal link can work', () => {
  assert.equal(activityState(cover('active', true), null, false), 'guest')
  assert.equal(activityState(cover('active', false), null, true), 'guest')
  assert.equal(activityState(cover('active', false), null, false), 'linkRequired')
})

test('activity state: not_eligible reasons', () => {
  assert.equal(activityState(cover('active', false), me('not_eligible', 'PUBLIC_LINK_DISABLED'), false), 'linkRequired')
  assert.equal(activityState(cover(), me('not_eligible', 'EMAIL_MISMATCH'), true), 'emailMismatch')
  assert.equal(activityState(cover(), me('not_eligible', 'PENDING_RESEND'), true), 'pendingResend')
  assert.equal(activityState(cover(), me('not_eligible', 'TASK_NOT_CLAIMABLE'), true), 'cancelled')
  // 无子码：账号不可用（后端不透露原因）或凭证不属于本活动
  assert.equal(activityState(cover(), me('not_eligible'), true), 'accountIneligible')
})

test('activity mode follows grant type then reveal style', () => {
  assert.equal(activityMode({ grantType: 'gift_pack', revealStyle: 'scratch' }), 'giftPack')
  assert.equal(activityMode({ grantType: 'balance', revealStyle: 'scratch' }), 'scratch')
  assert.equal(activityMode({ grantType: 'product', revealStyle: 'blindbox' }), 'blindbox')
  assert.equal(activityMode({ grantType: 'product', revealStyle: 'none' }), 'plain')
  assert.equal(activityMode({ grantType: 'balance', revealStyle: '' }), 'plain')
})

test('result target: balance page, single entitlement detail, otherwise entitlement list', () => {
  assert.equal(activityResultTarget('balance', []), '/balance')
  assert.equal(activityResultTarget('product', ['42']), '/entitlements/42')
  assert.equal(activityResultTarget('gift_pack', ['7']), '/entitlements/7')
  assert.equal(activityResultTarget('product', ['1', '2']), '/profile')
  assert.equal(activityResultTarget('product', []), '/profile')
})

test('cleared ratio counts transparent pixels among samples', () => {
  const px = (alphas: number[]) => alphas.flatMap(a => [0, 0, 0, a])
  assert.equal(clearedRatio([]), 0)
  assert.equal(clearedRatio(px([255, 255, 255, 255])), 0)
  assert.equal(clearedRatio(px([0, 0, 255, 255])), 0.5)
  assert.equal(clearedRatio(px([0, 127, 128, 255])), 0.5)
  // step 2 samples pixels 0 and 2
  assert.equal(clearedRatio(px([0, 255, 0, 255]), 2), 1)
})

test('embed target origins: referrer, then ancestor origin, both must be allowed; otherwise every allowed origin', () => {
  const allowed = ['https://www.acme.com', 'https://gift.acme.com']
  assert.deepEqual(embedTargetOrigins('https://www.acme.com/gift/abc?gt=1', '', allowed), ['https://www.acme.com'])
  // 宿主不发 referrer：用 ancestorOrigins
  assert.deepEqual(embedTargetOrigins('', 'https://gift.acme.com', allowed), ['https://gift.acme.com'])
  // referrer 不在列表里（或不合法）时继续看 ancestorOrigins
  assert.deepEqual(embedTargetOrigins('https://evil.com/', 'https://gift.acme.com', allowed), ['https://gift.acme.com'])
  assert.deepEqual(embedTargetOrigins('not a url', 'https://www.acme.com', allowed), ['https://www.acme.com'])
  // 都拿不到 / 都不在列表：对允许列表逐个发
  assert.deepEqual(embedTargetOrigins('', '', allowed), allowed)
  assert.deepEqual(embedTargetOrigins('https://evil.com/', 'https://evil.com', allowed), allowed)
  assert.deepEqual(embedTargetOrigins('https://www.acme.com/', '', []), [])
})

test('activity path matching for host and /s/<slug> entries', () => {
  assert.deepEqual(matchActivityPath('/e/abcd2345/gt0007'), { storeSlug: '', pathKey: 'abcd2345' })
  assert.deepEqual(matchActivityPath('/s/store-x/e/abcd2345/gt0007?t=1&embed=1'), { storeSlug: 'store-x', pathKey: 'abcd2345' })
  assert.equal(matchActivityPath('/'), null)
  assert.equal(matchActivityPath('/e/abcd2345'), null)
  assert.equal(matchActivityPath('/products'), null)
  assert.equal(matchActivityPath('/s/store-x/products'), null)
})

test('embed origins keep only https origins', () => {
  assert.deepEqual(
    sanitizeEmbedOrigins(['https://www.acme.com', 'https://a.b:8443', 'http://x.com', '*', 'https://x.com/path', "https://x.com 'unsafe'", 1]),
    ['https://www.acme.com', 'https://a.b:8443'],
  )
  assert.deepEqual(sanitizeEmbedOrigins(null), [])
})

test('frame-ancestors merges into an existing CSP', () => {
  assert.equal(withFrameAncestors(undefined, "'self'"), "frame-ancestors 'self'")
  assert.equal(withFrameAncestors("default-src 'self'; frame-ancestors *;", "'self' https://a.com"), "default-src 'self'; frame-ancestors 'self' https://a.com")
})

test('document requests: navigations only, never api proxy / build assets / static files', () => {
  assert.equal(isDocumentRequest('/products', { 'sec-fetch-dest': 'document' }), true)
  assert.equal(isDocumentRequest('/s/x/', { 'sec-fetch-dest': 'iframe' }), true)
  assert.equal(isDocumentRequest('/products', { 'sec-fetch-dest': 'empty', accept: 'text/html' }), false)
  assert.equal(isDocumentRequest('/nope', { accept: 'text/html,application/xhtml+xml' }), true)
  assert.equal(isDocumentRequest('/nope', { accept: '*/*' }), false)
  assert.equal(isDocumentRequest('/v1/consumer/x', { 'sec-fetch-dest': 'document' }), false)
  assert.equal(isDocumentRequest('/_nuxt/a.js', { accept: 'text/html' }), false)
  assert.equal(isDocumentRequest('/embed.js?x=1', { 'sec-fetch-dest': 'document' }), false)
})

test('embed language matches supported locales exactly, then by primary language', () => {
  const supported = ['en-US', 'zh-CN', 'zh-TW']
  assert.equal(matchLanguage('zh-TW', supported), 'zh-TW')
  assert.equal(matchLanguage('ZH_cn', supported), 'zh-CN')
  assert.equal(matchLanguage('en', supported), 'en-US')
  assert.equal(matchLanguage('en-GB', supported), 'en-US')
  assert.equal(matchLanguage('ja-JP', supported), '')
  assert.equal(matchLanguage('', supported), '')
})

function memoryStorage() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) }, removeItem: (k: string) => { m.delete(k) }, m }
}

test('verify return path: same-site relative paths only, read once, 24h expiry', () => {
  assert.equal(isSafeReturnPath('/s/x/e/k/c?t=1'), true)
  assert.equal(isSafeReturnPath('//evil.com'), false)
  assert.equal(isSafeReturnPath('/\\evil.com'), false)
  assert.equal(isSafeReturnPath('https://evil.com'), false)
  assert.equal(isSafeReturnPath('/a\nb'), false)

  const s = memoryStorage()
  saveVerifyReturn('/s/x/e/k/c?t=1', 1000, s)
  assert.equal(takeVerifyReturn(2000, s), '/s/x/e/k/c?t=1')
  assert.equal(takeVerifyReturn(2000, s), '')

  saveVerifyReturn('/s/x/e/k/c?t=1', 1000, s)
  clearVerifyReturn(s)
  assert.equal(takeVerifyReturn(2000, s), '')

  saveVerifyReturn('/redeem?code=A', 0, s)
  assert.equal(takeVerifyReturn(24 * 3600 * 1000 + 1, s), '')
  assert.equal(s.m.size, 0)

  saveVerifyReturn('//evil.com', 0, s)
  assert.equal(s.m.size, 0)
  s.setItem('verify_return_to', JSON.stringify({ path: '//evil.com', at: 0 }))
  assert.equal(takeVerifyReturn(1, s), '')
  s.setItem('verify_return_to', 'not json')
  assert.equal(takeVerifyReturn(1, s), '')
})
