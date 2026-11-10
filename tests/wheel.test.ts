import assert from 'node:assert/strict'
import test from 'node:test'
import { computed, ref } from 'vue'

import type {
  WheelActivity,
  WheelRecord,
  WheelSector,
} from '../app/generated/api/consumer_wheel.pb.ts'

test('wheel activity: sectors sort by position and defaults correctly', () => {
  const activity = ref<WheelActivity>({
    id: 'wheel-1',
    name: '周年庆幸运大转盘',
    country: '',
    storeId: '',
    sectorCount: 8,
    status: 'active',
    dailyLimit: 3,
    totalLimit: '10',
    rules: '1. 规则一\n2. 规则二',
    joinCount: '20',
    winCount: '888',
    createdAt: '2026-08-01 10:00',
    sectors: [
      {
        id: 's2',
        position: 1,
        color: '#dc2626',
        skuId: 'sku2',
        productId: 'prod2',
        name: '礼品 B',
        currency: 'CNY',
        displayPrice: '3000',
        quantity: 50,
        grantedCount: 5,
        remaining: 45,
        probability: 300,
      },
      {
        id: 's1',
        position: 0,
        color: '#f59e0b',
        skuId: 'sku1',
        productId: 'prod1',
        name: '礼品 A',
        currency: 'CNY',
        displayPrice: '5000',
        quantity: 100,
        grantedCount: 10,
        remaining: 90,
        probability: 200,
      },
    ],
    revision: 'rev-1',
    activityUrl: '/wheel/wheel-1',
  })

  const sectors = computed(() => {
    return (activity.value?.sectors || []).slice().sort((a, b) => a.position - b.position)
  })

  assert.equal(sectors.value.length, 2)
  assert.equal(sectors.value[0].position, 0)
  assert.equal(sectors.value[0].id, 's1')
  assert.equal(sectors.value[1].position, 1)
  assert.equal(sectors.value[1].id, 's2')
})

test('wheel spin calculation: target sector aligns correctly with top pointer', () => {
  const n = 8
  const deltaAngle = 360 / n // 45 度

  // 测试第 0 号扇区（正顶部）：
  let targetIndex = 0
  let targetNormalized = (360 - (targetIndex * deltaAngle)) % 360
  assert.equal(targetNormalized, 0)

  // 测试第 2 号扇区（90度顺时针）：
  // 未旋转时 2 号扇区在 90 度位置。盘面需要顺时针转 270 度才能将其转到正顶部 0 度！
  targetIndex = 2
  targetNormalized = (360 - (targetIndex * deltaAngle)) % 360
  assert.equal(targetNormalized, 270)

  // 测试单调递增的多圈累加：
  let currentRotation = 0
  const currentNormalized = ((currentRotation % 360) + 360) % 360
  const extraTurn = (targetNormalized - currentNormalized + 360) % 360
  const nextRotation = currentRotation + (5 * 360) + extraTurn

  assert.equal(nextRotation, 1800 + 270)
  assert.equal(nextRotation % 360, 270)
})

test('wheel draw state: tracks spin, records and quota', async () => {
  const token = ref('mock-token')
  const isGuest = computed(() => !token.value)
  const remainingToday = ref(3)
  const isSpinning = ref(false)
  const drawnRecord = ref<WheelRecord | null>(null)
  const myRecords = ref<WheelRecord[]>([])

  const canDraw = computed(() => !isGuest.value && remainingToday.value > 0 && !isSpinning.value)
  assert.equal(canDraw.value, true)

  // 触发抽奖中
  isSpinning.value = true
  assert.equal(canDraw.value, false)

  const mockPrize: WheelRecord = {
    id: 'rec-1',
    activityId: 'wheel-1',
    customerId: 'user-1',
    user: '138****8888',
    sectorId: 's1',
    sectorIndex: 0,
    color: '#f59e0b',
    configRevision: 'rev-1',
    skuId: 'sku1',
    productId: 'prod1',
    prizeName: 'iPhone 16 Pro Max',
    entitlementId: 'ent-999',
    createdAt: '2026-08-01 10:05',
    status: 'granted',
  }

  drawnRecord.value = mockPrize
  remainingToday.value -= 1
  myRecords.value = [mockPrize, ...myRecords.value]
  isSpinning.value = false

  assert.equal(remainingToday.value, 2)
  assert.equal(canDraw.value, true)
  assert.equal(myRecords.value.length, 1)
  assert.equal(myRecords.value[0].prizeName, 'iPhone 16 Pro Max')
})

