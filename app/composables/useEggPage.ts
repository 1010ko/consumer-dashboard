import type { EggActivity, EggPrize, EggRecord } from '~/generated/api/consumer_egg.pb'

export interface EggPageVM {
  activity: Ref<EggActivity | null>
  loading: Ref<boolean>
  error: Ref<string>
  remainingToday: Ref<number>
  isSmashing: Ref<boolean>
  selectedEggIndex: Ref<number>
  brokenEggIndex: Ref<number | null>
  drawnRecord: Ref<EggRecord | null>
  recentRecords: Ref<EggRecord[]>
  myRecords: Ref<EggRecord[]>
  myRecordsLoading: Ref<boolean>
  showPrizeModal: Ref<boolean>
  isGuest: ComputedRef<boolean>
  accountName: ComputedRef<string>
  eggs: ComputedRef<EggPrize[]>
  eggCount: ComputedRef<number>
  hammerStyle: ComputedRef<string>
  particleStyle: ComputedRef<string>
  isPaused: ComputedRef<boolean>
  isEnded: ComputedRef<boolean>
  canDraw: ComputedRef<boolean>
  rulesList: ComputedRef<string[]>
  resultTarget: ComputedRef<string>
  load: () => Promise<void>
  selectEgg: (index: number) => void
  smash: (targetIndex?: number) => Promise<void>
  smashAgain: () => Promise<void>
  closePrizeModal: () => void
  login: () => void
}

export function useEggPage(): EggPageVM {
  const route = useRoute()
  const { t } = useI18n()
  const toast = useToast()
  const authStore = useAuthStore()
  const storeContext = useStoreContext()
  const eggApi = useEggApi()
  const { openLogin } = useAuthModal()

  const activityId = computed(() => {
    const fromParam = route.params.id
    if (typeof fromParam === 'string' && fromParam) return fromParam
    const fromQuery = route.query.id
    if (typeof fromQuery === 'string' && fromQuery) return fromQuery
    return 'default'
  })

  const activity = ref<EggActivity | null>(null)
  const loading = ref(true)
  const error = ref('')
  const remainingToday = ref(0)
  const isSmashing = ref(false)
  const selectedEggIndex = ref(0)
  const brokenEggIndex = ref<number | null>(null)
  const drawnRecord = ref<EggRecord | null>(null)
  const recentRecords = ref<EggRecord[]>([])
  const myRecords = ref<EggRecord[]>([])
  const myRecordsLoading = ref(false)
  const showPrizeModal = ref(false)

  const isGuest = computed(() => !authStore.token)
  const accountName = computed(() => authStore.user?.nickname || authStore.user?.email || authStore.user?.phone || '')

  const eggs = computed(() => {
    const list = activity.value?.eggs || []
    return list.slice().sort((a, b) => a.position - b.position)
  })

  const eggCount = computed(() => {
    return eggs.value.length || activity.value?.eggCount || 6
  })

  const hammerStyle = computed(() => activity.value?.hammer?.toLowerCase() || 'gold')
  const particleStyle = computed(() => activity.value?.particle?.toLowerCase() || 'rich')

  const isPaused = computed(() => activity.value?.status?.toLowerCase() === 'paused')
  const isEnded = computed(() => activity.value?.status?.toLowerCase() === 'ended')

  const canDraw = computed(() => {
    if (isGuest.value) return true // 会引导登录
    if (isPaused.value || isEnded.value) return false
    return remainingToday.value > 0 && !isSmashing.value
  })

  const rulesList = computed(() => {
    if (!activity.value?.rules) {
      return [
        t('egg.rulesDefault1', '1. 活动期间，用户每日可参与砸金蛋抽奖，砸开金蛋即可获得随机丰厚礼品；'),
        t('egg.rulesDefault2', '2. 奖品数量有限，先到先得，发完即止；'),
        t('egg.rulesDefault3', '3. 中奖权益将直接发放至用户账户，可在“我的订单”中查看；'),
        t('egg.rulesDefault4', '4. 本活动最终解释权归主办方所有。'),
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

  function selectEgg(index: number) {
    if (isSmashing.value) return
    selectedEggIndex.value = index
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
      const res = await eggApi.GetEggMe({ id: activityId.value })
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
      const res = await eggApi.GetMyEggRecords({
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
      const data = await eggApi.GetEgg({ id: activityId.value })
      activity.value = data
      await Promise.all([loadUserStatus(), loadMyRecords()])
    } catch (err: any) {
      error.value = err?.message || '加载活动失败'
    } finally {
      loading.value = false
    }
  }

  async function smash(targetIndex?: number) {
    if (isGuest.value) {
      openLogin()
      return
    }

    if (isPaused.value) {
      toast.add({
        title: t('egg.statusPaused', '活动已暂停'),
        color: 'warning',
      })
      return
    }

    if (isEnded.value) {
      toast.add({
        title: t('egg.statusEnded', '活动已结束'),
        color: 'neutral',
      })
      return
    }

    if (remainingToday.value <= 0) {
      toast.add({
        title: t('egg.noRemainingToday', '今日抽奖次数已用完'),
        color: 'warning',
      })
      return
    }

    if (isSmashing.value) return

    if (typeof targetIndex === 'number') {
      selectedEggIndex.value = targetIndex
    }

    isSmashing.value = true
    brokenEggIndex.value = null
    const requestId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
    const revision = activity.value?.revision || ''

    try {
      // 开启砸蛋请求
      const record = await eggApi.DrawEgg({
        id: activityId.value,
        requestId,
        revision,
      })

      // 服务端决定的中奖蛋位置快照
      const n = eggCount.value || 6
      let smashIndex = record.eggIndex
      if (typeof smashIndex !== 'number' || smashIndex < 0 || smashIndex >= n) {
        const found = eggs.value.findIndex(e => e.id === record.eggId)
        smashIndex = found >= 0 ? eggs.value[found].position : selectedEggIndex.value
      }
      selectedEggIndex.value = smashIndex

      // 金锤敲击准备动画（800ms）
      await new Promise(resolve => setTimeout(resolve, 800))

      // 击碎金蛋触发爆裂特效
      brokenEggIndex.value = smashIndex

      // 金花与彩带散落动效（700ms）
      await new Promise(resolve => setTimeout(resolve, 700))

      drawnRecord.value = record
      if (remainingToday.value > 0) {
        remainingToday.value -= 1
      }

      // 实时追加中奖记录
      recentRecords.value = [record, ...recentRecords.value]
      myRecords.value = [record, ...myRecords.value]

      // 展开中奖弹窗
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
      isSmashing.value = false
    }
  }

  async function smashAgain() {
    showPrizeModal.value = false
    brokenEggIndex.value = null
    await nextTick()
    await smash()
  }

  function closePrizeModal() {
    showPrizeModal.value = false
    brokenEggIndex.value = null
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
    isSmashing,
    selectedEggIndex,
    brokenEggIndex,
    drawnRecord,
    recentRecords,
    myRecords,
    myRecordsLoading,
    showPrizeModal,
    isGuest,
    accountName,
    eggs,
    eggCount,
    hammerStyle,
    particleStyle,
    isPaused,
    isEnded,
    canDraw,
    rulesList,
    resultTarget,
    load,
    selectEgg,
    smash,
    smashAgain,
    closePrizeModal,
    login,
  }
}

