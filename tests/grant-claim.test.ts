import assert from 'node:assert/strict'
import test from 'node:test'

import { grantClaimActivityPath, grantClaimState } from '../app/utils/grant-claim.ts'

const cover = (taskStatus = 'active') => ({ taskStatus })
const me = (claimStatus: string, notClaimableReason = '') => ({ claimStatus, notClaimableReason })

test('claimed wins, then task status, then sign-in, then my status', () => {
  assert.equal(grantClaimState(cover('expired'), me('claimed')), 'claimed')
  assert.equal(grantClaimState(cover('expired'), null), 'expired')
  assert.equal(grantClaimState(cover(), me('expired')), 'expired')
  assert.equal(grantClaimState(cover('ended'), null), 'cancelled')
  assert.equal(grantClaimState(cover(), null), 'guest')
  assert.equal(grantClaimState(cover(), me('claimable')), 'claimable')
})

test('not_eligible sub reasons get their own states', () => {
  assert.equal(grantClaimState(cover(), me('not_eligible', 'TASK_NOT_CLAIMABLE')), 'cancelled')
  assert.equal(grantClaimState(cover(), me('not_eligible', 'EMAIL_MISMATCH')), 'emailMismatch')
  assert.equal(grantClaimState(cover(), me('not_eligible', 'PENDING_RESEND')), 'pendingResend')
  assert.equal(grantClaimState(cover(), me('not_eligible', 'SOMETHING_NEW')), 'notEligible')
})

test('not_eligible without a reason means this account cannot claim (backend hides why)', () => {
  assert.equal(grantClaimState(cover(), me('not_eligible')), 'accountIneligible')
})

test('legacy claim link sends gift packs to the activity page with the personal token', () => {
  assert.equal(grantClaimActivityPath({ grantType: 'gift_pack', pathKey: 'lsl7pcxj', activityCode: 'c2-gift' }, 'a/b+c'), '/e/lsl7pcxj/c2-gift?t=a%2Fb%2Bc')
  assert.equal(grantClaimActivityPath({ grantType: 'gift_pack', pathKey: '', activityCode: '' }, 'x'), '')
  assert.equal(grantClaimActivityPath({ grantType: 'product', pathKey: 'lsl7pcxj', activityCode: 'gt0001' }, 'x'), '')
  assert.equal(grantClaimActivityPath({ grantType: 'balance', pathKey: 'lsl7pcxj', activityCode: 'gt0002' }, 'x'), '')
})
