import type { WheelActivity, WheelRecord, WheelSector } from '~/generated/api/consumer_wheel.pb'

export interface WheelPageVM {
  activity: Ref<WheelActivity | null>
  loading: Ref<boolean>
  error: Ref<string>
  remainingToday: Ref<number>
  isSpinning: Ref<boolean>
  currentRotation: Ref<number>
  targetSectorIndex: Ref<number>
  drawnRecord: Ref<WheelRecord | null>
  recentRecords: Ref<WheelRecord[]>
  myRecords: Ref<WheelRecord[]>
  myRecordsLoading: Ref<boolean>
  showPrizeModal: Ref<boolean>
  isGuest: ComputedRef<boolean>
  accountName: ComputedRef<string>
  sectors: ComputedRef<WheelSector[]>
  sectorCount: ComputedRef<number>
  isPaused: ComputedRef<boolean>
  isEnded: ComputedRef<boolean>
  canDraw: ComputedRef<boolean>
  rulesList: ComputedRef<string[]>
  resultTarget: ComputedRef<string>
  load: () => Promise<void>
  spin: () => Promise<void>
  spinAgain: () => Promise<void>
  closePrizeModal: () => void
  login: () => void
}

export function useWheelPage(): WheelPageVM {
  const route = useRoute()
  const { t } = useI18n()
  const toast = useToast()
  const authStore = useAuthStore()
  const storeContext = useStoreContext()
  const wheelApi = useWheelApi()
  const { openLogin } = useAuthModal()

  const activityId = computed(() => {
    const fromParam = route.params.id
    if (typeof fromParam === 'string' && fromParam) return fromParam
    const fromQuery = route.query.id
    if (typeof fromQuery === 'string' && fromQuery) return fromQuery
    return 'default'
  })

  const activity = ref<WheelActivity | null>(null)
  const loading = ref(true)
  const error = ref('')
  const remainingToday = ref(0)
  const isSpinning = ref(false)
  const currentRotation = ref(0)
  const targetSectorIndex = ref(0)
  const drawnRecord = ref<WheelRecord | null>(null)
  const recentRecords = ref<WheelRecord[]>([])
  const myRecords = ref<WheelRecord[]>([])
  const myRecordsLoading = ref(false)
  const showPrizeModal = ref(false)

  const isGuest = computed(() => !authStore.token)
  const accountName = computed(() => authStore.user?.nickname || authStore.user?.email || authStore.user?.phone || '')

  const sectors = computed(() => {
    const list = activity.value?.sectors || []
    return list.slice().sort((a, b) => a.position - b.position)
  })

  const sectorCount = computed(() => {
    return sectors.value.length || activity.value?.sectorCount || 8
  })

  const isPaused = computed(() => activity.value?.status?.toLowerCase() === 'paused')
  const isEnded = computed(() => activity.value?.status?.toLowerCase() === 'ended')

  const canDraw = computed(() => {
    if (isGuest.value) return true // 会引导登录
    if (isPaused.value || isEnded.value) return false
    return remainingToday.value > 0 && !isSpinning.value
  })

  const rulesList = computed(() => {
    if (!activity.value?.rules) {
      return [
        t('wheel.rulesDefault1', '1. 活动期间，用户每日可参与大转盘抽奖，转盘停止后即可获得指针指向的礼品；'),
        t('wheel.rulesDefault2', '2. 奖品数量有限，先到先得，发完即止；'),
        t('wheel.rulesDefault3', '3. 中奖权益将直接发放至用户账户，可在“我的订单”中查看；'),
        t('wheel.rulesDefault4', '4. 本活动最终解释权归主办方所有。'),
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
      const res = await wheelApi.GetWheelMe({ id: activityId.value })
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
      const res = await wheelApi.GetMyWheelRecords({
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
      const data = await wheelApi.GetWheel({ id: activityId.value })
      activity.value = data
      await Promise.all([loadUserStatus(), loadMyRecords()])
    } catch (err: any) {
      error.value = err?.message || '加载活动失败'
    } finally {
      loading.value = false
    }
  }

  async function spin() {
    if (isGuest.value) {
      openLogin()
      return
    }

    if (isPaused.value) {
      toast.add({
        title: t('wheel.statusPaused', '活动已暂停'),
        color: 'warning',
      })
      return
    }

    if (isEnded.value) {
      toast.add({
        title: t('wheel.statusEnded', '活动已结束'),
        color: 'neutral',
      })
      return
    }

    if (remainingToday.value <= 0) {
      toast.add({
        title: t('wheel.noRemainingToday', '今日抽奖次数已用完'),
        color: 'warning',
      })
      return
    }

    if (isSpinning.value) return

    isSpinning.value = true
    const requestId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
    const revision = activity.value?.revision || ''

    try {
      const record = await wheelApi.DrawWheel({
        id: activityId.value,
        requestId,
        revision,
      })

      // 确定中奖扇区位置 index
      const n = sectorCount.value || 8
      let targetIndex = record.sectorIndex
      if (typeof targetIndex !== 'number' || targetIndex < 0 || targetIndex >= n) {
        const found = sectors.value.findIndex(s => s.id === record.sectorId)
        targetIndex = found >= 0 ? sectors.value[found].position : 0
      }
      targetSectorIndex.value = targetIndex

      // 计算物理顺时针旋转目标角度：
      // 扇区 index 的中心在未旋转时处于角度: targetIndex * (360 / n)
      // 顶部指针在 12 点钟方向（0度）。要让扇区中心顺时针旋转对齐顶部指针：
      // 目标盘面在 0~360 范围内的对齐角度为 (360 - targetIndex * delta) % 360
      const deltaAnglePerSector = 360 / n
      const targetNormalized = (360 - (targetIndex * deltaAnglePerSector)) % 360
      const currentNormalized = ((currentRotation.value % 360) + 360) % 360
      const extraTurn = (targetNormalized - currentNormalized + 360) % 360
      // 基础多转 5 圈 (1800 度)，营造逼真的旋转期待感
      const rounds = 5
      currentRotation.value += (rounds * 360) + extraTurn

      // 旋转过渡持续 4.5 秒，等待动画平滑停稳
      await new Promise(resolve => setTimeout(resolve, 4500))

      drawnRecord.value = record
      if (remainingToday.value > 0) {
        remainingToday.value -= 1
      }

      // 将最新中奖记录推入列表头部
      recentRecords.value = [record, ...recentRecords.value]
      myRecords.value = [record, ...myRecords.value]

      // 弹出祝贺中奖弹窗
      showPrizeModal.value = true
    } catch (err: any) {
      toast.add({
        title: err?.message || t('common.networkError', '网络异常，请重试'),
        color: 'error',
      })
      // 若因配置版本变更而抽奖失败，自动刷新最新活动配置
      if (err?.message?.includes('revision')) {
        await load()
      }
    } finally {
      isSpinning.value = false
    }
  }

  async function spinAgain() {
    showPrizeModal.value = false
    await nextTick()
    await spin()
  }

  function closePrizeModal() {
    showPrizeModal.value = false
  }

  // 监听登录态变化：当用户登录后自动更新剩余额度与记录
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
    isSpinning,
    currentRotation,
    targetSectorIndex,
    drawnRecord,
    recentRecords,
    myRecords,
    myRecordsLoading,
    showPrizeModal,
    isGuest,
    accountName,
    sectors,
    sectorCount,
    isPaused,
    isEnded,
    canDraw,
    rulesList,
    resultTarget,
    load,
    spin,
    spinAgain,
    closePrizeModal,
    login,
  }
}

