import assert from 'node:assert/strict'
import test from 'node:test'
import { computed, ref } from 'vue'

import type {
  GridActivity,
  GridCell,
  GridRecord,
} from '../app/generated/api/consumer_grid.pb.ts'

test('grid activity: cells mapping and sorting by position', () => {
  const activity = ref<GridActivity>({
    id: 'grid-1',
    name: '幸运九宫格抽奖',
    country: '',
    storeId: '',
    status: 'active',
    dailyLimit: 3,
    totalLimit: '0',
    rules: '1. 规则一\n2. 规则二',
    joinCount: '10',
    winCount: '66',
    createdAt: '2026-08-01 10:00',
    cells: [
      {
        id: 'c4',
        position: 4,
        skuId: 'sku-center',
        productId: 'prod-center',
        name: '特等奖 MacBook Pro',
        currency: 'CNY',
        displayPrice: '1499900',
        quantity: 1,
        grantedCount: 0,
        remaining: 1,
        probability: 10,
      },
      {
        id: 'c0',
        position: 0,
        skuId: 'sku0',
        productId: 'prod0',
        name: '一等奖 iPhone 16',
        currency: 'CNY',
        displayPrice: '599900',
        quantity: 5,
        grantedCount: 1,
        remaining: 4,
        probability: 50,
      },
      {
        id: 'c2',
        position: 2,
        skuId: 'sku2',
        productId: 'prod2',
        name: '二等奖 AirPods 4',
        currency: 'CNY',
        displayPrice: '99900',
        quantity: 20,
        grantedCount: 5,
        remaining: 15,
        probability: 150,
      },
    ],
    revision: 'rev-1',
    activityUrl: '/grid/grid-1',
  })

  const cellsList = computed(() => {
    return (activity.value?.cells || []).slice().sort((a, b) => a.position - b.position)
  })

  const cellsMap = computed<Record<number, GridCell | undefined>>(() => {
    const map: Record<number, GridCell | undefined> = {}
    for (const cell of cellsList.value) {
      map[cell.position] = cell
    }
    return map
  })

  assert.equal(cellsList.value.length, 3)
  assert.equal(cellsList.value[0].position, 0)
  assert.equal(cellsList.value[1].position, 2)
  assert.equal(cellsList.value[2].position, 4)

  assert.equal(cellsMap.value[0]?.name, '一等奖 iPhone 16')
  assert.equal(cellsMap.value[2]?.name, '二等奖 AirPods 4')
  assert.equal(cellsMap.value[4]?.name, '特等奖 MacBook Pro')
  assert.equal(cellsMap.value[1], undefined) // 未配置的格子为空
})

test('grid draw state: tracks rolling, winning position and quota', async () => {
  const token = ref('mock-token')
  const isGuest = computed(() => !token.value)
  const remainingToday = ref(2)
  const isRolling = ref(false)
  const activePosition = ref(0)
  const winningPosition = ref<number | null>(null)
  const drawnRecord = ref<GridRecord | null>(null)
  const myRecords = ref<GridRecord[]>([])

  const canDraw = computed(() => !isGuest.value && remainingToday.value > 0 && !isRolling.value)
  assert.equal(canDraw.value, true)

  // 开始滚动
  isRolling.value = true
  assert.equal(canDraw.value, false)

  const mockPrize: GridRecord = {
    id: 'rec-grid-1',
    activityId: 'grid-1',
    customerId: 'user-1',
    user: '138****0000',
    cellId: 'c4',
    cellIndex: 4,
    configRevision: 'rev-1',
    skuId: 'sku-center',
    productId: 'prod-center',
    prizeName: '特等奖 MacBook Pro',
    entitlementId: 'ent-mac-1',
    createdAt: '2026-08-01 10:15',
    status: 'granted',
  }

  // 模拟停在中心格 4
  activePosition.value = 4
  winningPosition.value = 4
  drawnRecord.value = mockPrize
  remainingToday.value -= 1
  myRecords.value = [mockPrize, ...myRecords.value]
  isRolling.value = false

  assert.equal(remainingToday.value, 1)
  assert.equal(canDraw.value, true)
  assert.equal(winningPosition.value, 4)
  assert.equal(myRecords.value.length, 1)
  assert.equal(myRecords.value[0].prizeName, '特等奖 MacBook Pro')
})

