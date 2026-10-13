import assert from 'node:assert/strict'
import test from 'node:test'

import { grantClaimState } from '../app/utils/grant-claim.ts'

const view = (claimStatus: string, notClaimableReason = '', loggedIn = true) => ({ claimStatus, notClaimableReason, loggedIn })

test('claim status values map directly', () => {
  assert.equal(grantClaimState(view('claimable'), true), 'claimable')
  assert.equal(grantClaimState(view('claimed'), true), 'claimed')
  assert.equal(grantClaimState(view('expired', '', false), false), 'expired')
})

test('not_eligible sub reasons get their own states', () => {
  assert.equal(grantClaimState(view('not_eligible', 'TASK_NOT_CLAIMABLE', false), false), 'cancelled')
  assert.equal(grantClaimState(view('not_eligible', 'EMAIL_MISMATCH'), true), 'emailMismatch')
  assert.equal(grantClaimState(view('not_eligible', 'PENDING_RESEND'), true), 'pendingResend')
  assert.equal(grantClaimState(view('not_eligible', 'ACCOUNT_INACTIVE'), true), 'accountIneligible')
})

test('backend treating a signed-in account as anonymous means the account cannot claim', () => {
  // 未验证邮箱 / 不属于本商城 / 已停用：后端 logged_in=false 且不给子码
  assert.equal(grantClaimState(view('not_eligible', '', false), true), 'accountIneligible')
  assert.equal(grantClaimState(view('not_eligible', '', false), false), 'guest')
  assert.equal(grantClaimState(view('not_eligible', '', true), true), 'notEligible')
})
