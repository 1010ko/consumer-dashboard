import assert from 'node:assert/strict'
import test from 'node:test'
import { computed, ref } from 'vue'

import type {
  EggActivity,
  EggPrize,
  EggRecord,
} from '../app/generated/api/consumer_egg.pb.ts'

test('egg activity: eggs sort by position and defaults correctly', () => {
  const activity = ref<EggActivity>({
    id: 'egg-1',
    name: '中秋砸金蛋狂欢',
    country: '',
    storeId: '',
    eggCount: 6,
    hammer: 'gold',
    particle: 'rich',
    status: 'active',
    dailyLimit: 3,
    totalLimit: '10',
    rules: '1. 规则一\n2. 规则二',
    joinCount: '15',
    winCount: '99',
    createdAt: '2026-08-01 10:00',
    eggs: [
      {
        id: 'e2',
        position: 1,
        skuId: 'sku2',
        productId: 'prod2',
        name: '特等奖 黄金吊坠',
        currency: 'CNY',
        displayPrice: '200000',
        quantity: 5,
        grantedCount: 1,
        remaining: 4,
        probability: 50,
      },
      {
        id: 'e1',
        position: 0,
        skuId: 'sku1',
        productId: 'prod1',
        name: '一等奖 品牌电饭煲',
        currency: 'CNY',
        displayPrice: '39900',
        quantity: 50,
        grantedCount: 5,
        remaining: 45,
        probability: 200,
      },
    ],
    revision: 'rev-1',
    activityUrl: '/egg/egg-1',
  })

  const eggs = computed(() => {
    return (activity.value?.eggs || []).slice().sort((a, b) => a.position - b.position)
  })

  assert.equal(eggs.value.length, 2)
  assert.equal(eggs.value[0].position, 0)
  assert.equal(eggs.value[0].id, 'e1')
  assert.equal(eggs.value[1].position, 1)
  assert.equal(eggs.value[1].id, 'e2')
})

test('egg draw state: tracks smash, records and quota', async () => {
  const token = ref('mock-token')
  const isGuest = computed(() => !token.value)
  const remainingToday = ref(2)
  const isSmashing = ref(false)
  const selectedEggIndex = ref(0)
  const brokenEggIndex = ref<number | null>(null)
  const drawnRecord = ref<EggRecord | null>(null)
  const myRecords = ref<EggRecord[]>([])

  const canDraw = computed(() => !isGuest.value && remainingToday.value > 0 && !isSmashing.value)
  assert.equal(canDraw.value, true)

  // 开始敲击
  isSmashing.value = true
  assert.equal(canDraw.value, false)

  const mockPrize: EggRecord = {
    id: 'rec-egg-1',
    activityId: 'egg-1',
    customerId: 'user-1',
    user: '139****9999',
    eggId: 'e1',
    eggIndex: 0,
    configRevision: 'rev-1',
    skuId: 'sku1',
    productId: 'prod1',
    prizeName: '特等奖 黄金吊坠',
    entitlementId: 'ent-888',
    createdAt: '2026-08-01 10:10',
    status: 'granted',
  }

  // 模拟击碎
  brokenEggIndex.value = mockPrize.eggIndex
  drawnRecord.value = mockPrize
  remainingToday.value -= 1
  myRecords.value = [mockPrize, ...myRecords.value]
  isSmashing.value = false

  assert.equal(remainingToday.value, 1)
  assert.equal(canDraw.value, true)
  assert.equal(brokenEggIndex.value, 0)
  assert.equal(myRecords.value.length, 1)
  assert.equal(myRecords.value[0].prizeName, '特等奖 黄金吊坠')
})

