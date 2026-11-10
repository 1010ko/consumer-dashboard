import type { GridActivity, GridCell, GridRecord } from '~/generated/api/consumer_grid.pb'

export interface GridPageVM {
  activity: Ref<GridActivity | null>
  loading: Ref<boolean>
  error: Ref<string>
  remainingToday: Ref<number>
  isRolling: Ref<boolean>
  activePosition: Ref<number>
  winningPosition: Ref<number | null>
  drawnRecord: Ref<GridRecord | null>
  recentRecords: Ref<GridRecord[]>
  myRecords: Ref<GridRecord[]>
  myRecordsLoading: Ref<boolean>
  showPrizeModal: Ref<boolean>
  isGuest: ComputedRef<boolean>
  accountName: ComputedRef<string>
  cellsMap: ComputedRef<Record<number, GridCell | undefined>>
  cellsList: ComputedRef<GridCell[]>
  isPaused: ComputedRef<boolean>
  isEnded: ComputedRef<boolean>
  canDraw: ComputedRef<boolean>
  rulesList: ComputedRef<string[]>
  resultTarget: ComputedRef<string>
  load: () => Promise<void>
  roll: () => Promise<void>
  rollAgain: () => Promise<void>
  closePrizeModal: () => void
  login: () => void
}

export function useGridPage(): GridPageVM {
  const route = useRoute()
  const { t } = useI18n()
  const toast = useToast()
  const authStore = useAuthStore()
  const storeContext = useStoreContext()
  const gridApi = useGridApi()
  const { openLogin } = useAuthModal()

  const activityId = computed(() => {
    const fromParam = route.params.id
    if (typeof fromParam === 'string' && fromParam) return fromParam
    const fromQuery = route.query.id
    if (typeof fromQuery === 'string' && fromQuery) return fromQuery
    return 'default'
  })

  const activity = ref<GridActivity | null>(null)
  const loading = ref(true)
  const error = ref('')
  const remainingToday = ref(0)
  const isRolling = ref(false)
  const activePosition = ref(0)
  const winningPosition = ref<number | null>(null)
  const drawnRecord = ref<GridRecord | null>(null)
  const recentRecords = ref<GridRecord[]>([])
  const myRecords = ref<GridRecord[]>([])
  const myRecordsLoading = ref(false)
  const showPrizeModal = ref(false)

  const isGuest = computed(() => !authStore.token)
  const accountName = computed(() => authStore.user?.nickname || authStore.user?.email || authStore.user?.phone || '')

  const cellsList = computed(() => {
    const list = activity.value?.cells || []
    return list.slice().sort((a, b) => a.position - b.position)
  })

  const cellsMap = computed<Record<number, GridCell | undefined>>(() => {
    const map: Record<number, GridCell | undefined> = {}
    for (const cell of cellsList.value) {
      map[cell.position] = cell
    }
    return map
  })

  const isPaused = computed(() => activity.value?.status?.toLowerCase() === 'paused')
  const isEnded = computed(() => activity.value?.status?.toLowerCase() === 'ended')

  const canDraw = computed(() => {
    if (isGuest.value) return true // 会引导登录
    if (isPaused.value || isEnded.value) return false
    return remainingToday.value > 0 && !isRolling.value
  })

  const rulesList = computed(() => {
    if (!activity.value?.rules) {
      return [
        t('grid.rulesDefault1', '1. 活动期间，用户每日可参与九宫格抽奖，光标停留在对应格子即可获得该奖品；'),
        t('grid.rulesDefault2', '2. 奖品数量有限，先到先得，发完即止；'),
        t('grid.rulesDefault3', '3. 中奖权益将直接发放至用户账户，可在“我的订单”中查看；'),
        t('grid.rulesDefault4', '4. 本活动最终解释权归主办方所有。'),
      ]
    }
    return activity.value.rules
      .split('\n')
      .map(r => r.trim())
      .filter(Boolean)
  })

  const resultTarget = computed(() => {
    if (drawnRecord.value?.entitlementId) {
      return storeContext.path(`/entitlements/${drawnRecord.value.entitlementId}`)
    }
    return storeContext.path('/entitlements')
  })

  function login() {
    openLogin()
  }

  async function loadUserStatus() {
    if (isGuest.value) {
      remainingToday.value = 0
      return
    }
    try {
      const res = await gridApi.GetGridMe({ id: activityId.value })
      remainingToday.value = res.remainingToday ?? 0
    } catch {
      remainingToday.value = 0
    }
  }

  async function loadMyRecords() {
    if (isGuest.value) {
      myRecords.value = []
      recentRecords.value = []
      return
    }
    myRecordsLoading.value = true
    try {
      const res = await gridApi.GetMyGridRecords({
        id: activityId.value,
        page: 1,
        pageSize: 50,
      })
      myRecords.value = res.items || []
      recentRecords.value = res.items || []
    } catch {
      myRecords.value = []
      recentRecords.value = []
    } finally {
      myRecordsLoading.value = false
    }
  }

  async function load() {
    loading.value = true
    error.value = ''
    try {
      const data = await gridApi.GetGrid({ id: activityId.value })
      activity.value = data
      await Promise.all([loadUserStatus(), loadMyRecords()])
    } catch (err: any) {
      error.value = err?.message || '加载活动失败'
    } finally {
      loading.value = false
    }
  }

  /**
   * 九宫格跑马灯路径：外圈顺时针环绕（0, 1, 2, 5, 8, 7, 6, 3）
   * 若目标是中心格 4，最后一跳切入中心 4
   */
  const OUTER_LOOP = [0, 1, 2, 5, 8, 7, 6, 3]

  async function roll() {
    if (isGuest.value) {
      openLogin()
      return
    }

    if (isPaused.value) {
      toast.add({
        title: t('grid.statusPaused', '活动已暂停'),
        color: 'warning',
      })
      return
    }

    if (isEnded.value) {
      toast.add({
        title: t('grid.statusEnded', '活动已结束'),
        color: 'neutral',
      })
      return
    }

    if (remainingToday.value <= 0) {
      toast.add({
        title: t('grid.noRemainingToday', '今日抽奖次数已用完'),
        color: 'warning',
      })
      return
    }

    if (isRolling.value) return

    isRolling.value = true
    winningPosition.value = null
    const requestId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
    const revision = activity.value?.revision || ''

    try {
      // 启动并行动画与服务端抽奖请求
      const recordPromise = gridApi.DrawGrid({
        id: activityId.value,
        requestId,
        revision,
      })

      // 预先跑 2 圈（快速动画）
      let curLoopIdx = OUTER_LOOP.indexOf(activePosition.value)
      if (curLoopIdx < 0) curLoopIdx = 0

      for (let i = 0; i < OUTER_LOOP.length * 2; i++) {
        curLoopIdx = (curLoopIdx + 1) % OUTER_LOOP.length
        activePosition.value = OUTER_LOOP[curLoopIdx]
        await new Promise(resolve => setTimeout(resolve, 60))
      }

      // 等待请求结果
      const record = await recordPromise

      // 确定目标位置 0~8
      let targetPos = record.cellIndex
      if (typeof targetPos !== 'number' || targetPos < 0 || targetPos > 8) {
        const found = cellsList.value.find(c => c.id === record.cellId)
        targetPos = found ? found.position : 0
      }

      // 计算减速停靠序列
      // 目标在外圈还是中心 4
      const isCenter = targetPos === 4
      const targetOuterPos = isCenter ? 3 : targetPos // 若是中心，在外圈 3 号处切入 4

      // 计算还需走几步到达 targetOuterPos（至少多转 1 圈）
      let stepsRemaining = 0
      let tempIdx = curLoopIdx
      while (true) {
        stepsRemaining++
        tempIdx = (tempIdx + 1) % OUTER_LOOP.length
        if (OUTER_LOOP[tempIdx] === targetOuterPos && stepsRemaining >= OUTER_LOOP.length) {
          break
        }
      }

      // 减速阶段走完 stepsRemaining
      for (let s = 0; s < stepsRemaining; s++) {
        curLoopIdx = (curLoopIdx + 1) % OUTER_LOOP.length
        activePosition.value = OUTER_LOOP[curLoopIdx]

        // 倒数几步逐渐减速
        const left = stepsRemaining - s
        let delay = 70
        if (left <= 3) delay = 350
        else if (left <= 6) delay = 220
        else if (left <= 10) delay = 140
        else if (left <= 14) delay = 90

        await new Promise(resolve => setTimeout(resolve, delay))
      }

      // 若目标是中心 4，最后一步跳进 4
      if (isCenter) {
        await new Promise(resolve => setTimeout(resolve, 250))
        activePosition.value = 4
      }

      winningPosition.value = targetPos
      await new Promise(resolve => setTimeout(resolve, 400))

      drawnRecord.value = record
      if (remainingToday.value > 0) {
        remainingToday.value -= 1
      }

      // 实时追加中奖记录
      recentRecords.value = [record, ...recentRecords.value]
      myRecords.value = [record, ...myRecords.value]

      // 展开中奖祝贺弹窗
      showPrizeModal.value = true
    } catch (err: any) {
      toast.add({
        title: err?.message || t('common.networkError', '网络异常，请重试'),
        color: 'error',
      })
      if (err?.message?.includes('revision')) {
        await load()
      }
    } finally {
      isRolling.value = false
    }
  }

  async function rollAgain() {
    showPrizeModal.value = false
    winningPosition.value = null
    await nextTick()
    await roll()
  }

  function closePrizeModal() {
    showPrizeModal.value = false
  }

  // 监听登录态变化
  watch(() => authStore.token, (token) => {
    if (token) {
      loadUserStatus()
      loadMyRecords()
    } else {
      remainingToday.value = 0
      myRecords.value = []
      recentRecords.value = []
    }
  })

  onMounted(() => {
    load()
  })

  return {
    activity,
    loading,
    error,
    remainingToday,
    isRolling,
    activePosition,
    winningPosition,
    drawnRecord,
    recentRecords,
    myRecords,
    myRecordsLoading,
    showPrizeModal,
    isGuest,
    accountName,
    cellsMap,
    cellsList,
    isPaused,
    isEnded,
    canDraw,
    rulesList,
    resultTarget,
    load,
    roll,
    rollAgain,
    closePrizeModal,
    login,
  }
}

