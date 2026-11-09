import assert from 'node:assert/strict'
import test from 'node:test'
import { computed, ref, watch } from 'vue'

import type {
  BlindboxActivity,
  BlindboxRecord,
} from '../app/generated/api/consumer_blindbox.pb.ts'

test('blindbox activity: parses boxes and style correctly', () => {
  const activity = ref<BlindboxActivity>({
    id: 'act-1',
    name: '8月客户回馈盲盒',
    country: '',
    storeId: '',
    style: 'gold',
    boxCount: 3,
    status: 'active',
    dailyLimit: 3,
    totalLimit: '10',
    rules: '1. 规则一\n2. 规则二',
    joinCount: '10',
    winCount: '1746',
    createdAt: '2026-08-01 09:30',
    prizes: [
      {
        id: 'p1',
        skuId: 'sku1',
        productId: 'prod1',
        name: 'Apple Card USD 50',
        currency: 'USD',
        displayPrice: '50.00',
        quantity: 100,
        grantedCount: 10,
        remaining: 90,
        probability: 250,
      },
    ],
    revision: '1',
    activityUrl: '/blindbox/act-1',
  })

  const boxCount = computed(() => activity.value.boxCount || 3)
  const boxes = computed(() => Array.from({ length: boxCount.value }, (_, i) => i))
  const style = computed(() => {
    const s = activity.value.style?.toLowerCase() || ''
    if (s.includes('gold') || s.includes('黄')) return 'gold'
    if (s.includes('diamond') || s.includes('钻')) return 'diamond'
    return 'normal'
  })

  assert.equal(boxCount.value, 3)
  assert.deepEqual(boxes.value, [0, 1, 2])
  assert.equal(style.value, 'gold')

  activity.value.style = 'diamond'
  assert.equal(style.value, 'diamond')

  activity.value.style = 'normal'
  assert.equal(style.value, 'normal')
})

test('blindbox draw state: tracks remaining count and prize record', async () => {
  const token = ref('mock-token')
  const isGuest = computed(() => !token.value)
  const remainingToday = ref(2)
  const boxOpening = ref(false)
  const drawnRecord = ref<BlindboxRecord | null>(null)
  const recentRecords = ref<BlindboxRecord[]>([])

  const canDraw = computed(() => !isGuest.value && remainingToday.value > 0 && !boxOpening.value)

  assert.equal(canDraw.value, true)

  // 模拟开盒动作
  boxOpening.value = true
  assert.equal(canDraw.value, false)

  const mockPrize: BlindboxRecord = {
    id: 'draw-1',
    activityId: 'act-1',
    customerId: 'user-1',
    user: '138****8888',
    prizeId: 'p1',
    skuId: 'sku1',
    productId: 'prod1',
    prizeName: 'Apple Card USD 50 (US) $50',
    entitlementId: 'ent-123',
    createdAt: '2026-08-01 10:00',
    status: 'granted',
  }

  drawnRecord.value = mockPrize
  remainingToday.value -= 1
  recentRecords.value = [mockPrize, ...recentRecords.value]
  boxOpening.value = false

  assert.equal(remainingToday.value, 1)
  assert.equal(canDraw.value, true)
  assert.equal(drawnRecord.value.prizeName, 'Apple Card USD 50 (US) $50')
  assert.equal(recentRecords.value.length, 1)

  // 消耗完最后一次抽奖机会
  remainingToday.value = 0
  assert.equal(canDraw.value, false)
})

test('blindbox status checks: paused and ended disable drawing', () => {
  const status = ref<'active' | 'paused' | 'ended'>('active')
  const remainingToday = ref(3)
  const canDraw = computed(() => status.value === 'active' && remainingToday.value > 0)

  assert.equal(canDraw.value, true)

  status.value = 'paused'
  assert.equal(canDraw.value, false)

  status.value = 'ended'
  assert.equal(canDraw.value, false)
})

