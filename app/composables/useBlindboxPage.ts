import type { BlindboxActivity, BlindboxRecord } from '~/generated/api/consumer_blindbox.pb'

export interface BlindboxPageVM {
  activity: Ref<BlindboxActivity | null>
  loading: Ref<boolean>
  error: Ref<string>
  remainingToday: Ref<number>
  selectedBoxIndex: Ref<number>
  boxOpening: Ref<boolean>
  drawnRecord: Ref<BlindboxRecord | null>
  recentRecords: Ref<BlindboxRecord[]>
  myRecords: Ref<BlindboxRecord[]>
  myRecordsLoading: Ref<boolean>
  showPrizeModal: Ref<boolean>
  showMyRecordsModal: Ref<boolean>
  showPrizePoolModal: Ref<boolean>
  isGuest: ComputedRef<boolean>
  accountName: ComputedRef<string>
  boxCount: ComputedRef<number>
  boxes: ComputedRef<number[]>
  style: ComputedRef<string>
  isPaused: ComputedRef<boolean>
  isEnded: ComputedRef<boolean>
  canDraw: ComputedRef<boolean>
  rulesList: ComputedRef<string[]>
  resultTarget: ComputedRef<string>
  load: () => Promise<void>
  selectBox: (index: number) => void
  draw: () => Promise<void>
  drawAgain: () => Promise<void>
  openMyRecords: () => Promise<void>
  openPrizePool: () => void
  closePrizeModal: () => void
  closeMyRecordsModal: () => void
  closePrizePoolModal: () => void
  login: () => void
}

export function useBlindboxPage(): BlindboxPageVM {
  const route = useRoute()
  const { t } = useI18n()
  const toast = useToast()
  const authStore = useAuthStore()
  const storeContext = useStoreContext()
  const blindboxApi = useBlindboxApi()
  const { openLogin } = useAuthModal()

  const activityId = computed(() => {
    const fromParam = route.params.id
    if (typeof fromParam === 'string' && fromParam) return fromParam
    const fromQuery = route.query.id
    if (typeof fromQuery === 'string' && fromQuery) return fromQuery
    return 'default'
  })

  const activity = ref<BlindboxActivity | null>(null)
  const loading = ref(true)
  const error = ref('')
  const remainingToday = ref(0)
  const selectedBoxIndex = ref(0)
  const boxOpening = ref(false)
  const drawnRecord = ref<BlindboxRecord | null>(null)
  const recentRecords = ref<BlindboxRecord[]>([])
  const myRecords = ref<BlindboxRecord[]>([])
  const myRecordsLoading = ref(false)

  const showPrizeModal = ref(false)
  const showMyRecordsModal = ref(false)
  const showPrizePoolModal = ref(false)

  const isGuest = computed(() => !authStore.token)
  const accountName = computed(() => authStore.user?.nickname || authStore.user?.email || authStore.user?.phone || '')

  const boxCount = computed(() => {
    const count = activity.value?.boxCount
    return count && count > 0 ? count : 3
  })

  const boxes = computed(() => Array.from({ length: boxCount.value }, (_, i) => i))

  const style = computed(() => {
    const s = activity.value?.style?.toLowerCase() || ''
    if (s.includes('gold') || s.includes('黄')) return 'gold'
    if (s.includes('diamond') || s.includes('钻')) return 'diamond'
    return 'normal'
  })

  const isPaused = computed(() => activity.value?.status?.toLowerCase() === 'paused')
  const isEnded = computed(() => activity.value?.status?.toLowerCase() === 'ended')

  const canDraw = computed(() => {
    if (isGuest.value) return true // 会引导登录
    if (isPaused.value || isEnded.value) return false
    return remainingToday.value > 0 && !boxOpening.value
  })

  const rulesList = computed(() => {
    if (!activity.value?.rules) {
      return [
        t('blindbox.rulesDefault1', '1. 活动期间，用户每日可参与盲盒抽奖，开启盲盒即可获得随机礼品；'),
        t('blindbox.rulesDefault2', '2. 奖品数量有限，先到先得，发完即止；'),
        t('blindbox.rulesDefault3', '3. 中奖权益将直接发放至用户账户，可在“我的订单”中查看；'),
        t('blindbox.rulesDefault4', '4. 本活动最终解释权归主办方所有。'),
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

  function selectBox(index: number) {
    if (boxOpening.value) return
    selectedBoxIndex.value = index
  }

  function login() {
    openLogin()
  }

  async function loadUserStatus() {
    if (isGuest.value) {
      remainingToday.value = 0
      return
    }
    try {
      const res = await blindboxApi.GetBlindboxMe({ id: activityId.value })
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
      const res = await blindboxApi.GetMyBlindboxRecords({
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
      const data = await blindboxApi.GetBlindbox({ id: activityId.value })
      activity.value = data
      await Promise.all([loadUserStatus(), loadMyRecords()])
    } catch (err: any) {
      error.value = err?.message || '加载活动失败'
    } finally {
      loading.value = false
    }
  }

  async function draw() {
    if (isGuest.value) {
      openLogin()
      return
    }

    if (isPaused.value) {
      toast.add({
        title: t('blindbox.statusPaused', '活动已暂停'),
        color: 'warning',
      })
      return
    }

    if (isEnded.value) {
      toast.add({
        title: t('blindbox.statusEnded', '活动已结束'),
        color: 'neutral',
      })
      return
    }

    if (remainingToday.value <= 0) {
      toast.add({
        title: t('blindbox.noRemainingToday', '今日抽奖次数已用完'),
        color: 'warning',
      })
      return
    }

    if (boxOpening.value) return

    boxOpening.value = true
    const requestId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`

    try {
      // 开启盲盒动效持续至少 1 秒，营造悬念与仪式感
      const [record] = await Promise.all([
        blindboxApi.DrawBlindbox({ id: activityId.value, requestId }),
        new Promise(resolve => setTimeout(resolve, 1200)),
      ])

      drawnRecord.value = record
      if (remainingToday.value > 0) {
        remainingToday.value -= 1
      }

      // 中奖记录追加到轮播头部
      recentRecords.value = [record, ...recentRecords.value]
      myRecords.value = [record, ...myRecords.value]

      // 展开中奖祝贺弹窗
      showPrizeModal.value = true
    } catch (err: any) {
      toast.add({
        title: err?.message || t('common.networkError', '网络异常，请重试'),
        color: 'error',
      })
    } finally {
      boxOpening.value = false
    }
  }

  async function drawAgain() {
    showPrizeModal.value = false
    await nextTick()
    await draw()
  }

  async function openMyRecords() {
    if (isGuest.value) {
      openLogin()
      return
    }
    showMyRecordsModal.value = true
    await loadMyRecords()
  }

  function openPrizePool() {
    showPrizePoolModal.value = true
  }

  function closePrizeModal() {
    showPrizeModal.value = false
  }

  function closeMyRecordsModal() {
    showMyRecordsModal.value = false
  }

  function closePrizePoolModal() {
    showPrizePoolModal.value = false
  }

  // 监听登录态变化：当用户在弹窗完成登录后，自动更新用户抽奖剩余额度及中奖记录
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

  // 页面挂载时初始化数据
  onMounted(() => {
    load()
  })

  return {
    activity,
    loading,
    error,
    remainingToday,
    selectedBoxIndex,
    boxOpening,
    drawnRecord,
    recentRecords,
    myRecords,
    myRecordsLoading,
    showPrizeModal,
    showMyRecordsModal,
    showPrizePoolModal,
    isGuest,
    accountName,
    boxCount,
    boxes,
    style,
    isPaused,
    isEnded,
    canDraw,
    rulesList,
    resultTarget,
    load,
    selectBox,
    draw,
    drawAgain,
    openMyRecords,
    openPrizePool,
    closePrizeModal,
    closeMyRecordsModal,
    closePrizePoolModal,
    login,
  }
}

