import {
  activityMode,
  activityResultTarget,
  activityState,
  embedTargetOrigins,
  type ActivityClaimReply,
  type ActivityMine,
  type ActivityState,
  type ActivityView,
} from '~/utils/grant-claim'
import { formatDateTime } from '~/utils/money'

/**
 * 活动页：<商城地址>/e/<pathKey>/<activityCode>[?t=<个人凭证>][&embed=1]。
 *
 * 封面走公开接口（不读登录态）；有登录态时并行拉 /me 取本人状态与内容，/me 401（令牌失效）按未登录。
 * 未登录看封面并被引导登录/注册（AuthModal 留在本页，登录后重新拉）。按 grant_type + reveal_style
 * 渲染普通领取 / 刮刮卡 / 盲盒 / 自选礼包。揭晓类活动领取前 /me 不给内容，内容来自领取回执，
 * 所以领取成功后不重新拉，直接用回执渲染结果。
 *
 * embed=1：被宿主页 iframe 嵌入（public/embed.js）。高度、ready、claimed 经 postMessage 告诉宿主，
 * targetOrigin 见 utils/grant-claim embedTargetOrigins（referrer → ancestorOrigins，都须在 embedOrigins 里；拿不到逐个发）。
 */
export function useActivityPage() {
  const route = useRoute()
  const { t } = useI18n()
  const toast = useToast()
  const authStore = useAuthStore()
  const storeContext = useStoreContext()
  const entitlementApi = useEntitlementApi()
  const { openLogin, openRegister } = useAuthModal()

  const pathKey = String(route.params.key || '')
  const activityCode = String(route.params.activity || '')
  // 存成 ref：query 里的 t 被其他逻辑去掉时不丢，只在出现新的非空值时更新
  const token = ref(String(route.query.t || ''))
  watch(() => route.query.t, (v) => {
    if (typeof v === 'string' && v) token.value = v
  })
  const embed = route.query.embed === '1'
  const hasLinkToken = computed(() => !!token.value)

  const view = ref<ActivityView | null>(null)
  /** 本人状态；null = 未登录（没有登录态或 /me 401） */
  const mine = ref<ActivityMine | null>(null)
  const loading = ref(true)
  const loadFailed = ref(false)
  const unavailable = ref(false)
  const loadErrorMessage = ref('')
  const claiming = ref(false)
  /** 本次在页面上领取成功的回执；有它就用它渲染结果 */
  const receipt = ref<ActivityClaimReply | null>(null)

  /** loading / notFound（活动不存在或不属于本商城）/ error（网络等，可重试）之外按后端状态折算 */
  const state = computed<ActivityState | 'loading' | 'notFound' | 'error' | 'unavailable'>(() => {
    if (loading.value) return 'loading'
    if (unavailable.value) return 'unavailable'
    if (loadFailed.value) return 'error'
    if (!view.value) return 'notFound'
    return activityState(view.value, mine.value, hasLinkToken.value)
  })
  const mode = computed(() => view.value ? activityMode(view.value) : 'plain')

  const enterpriseName = computed(() => view.value?.enterpriseName || t('grantClaim.unknownEnterprise'))
  const enterpriseInitial = computed(() => enterpriseName.value.charAt(0).toUpperCase())
  const expiresText = computed(() => view.value?.expiresAt ? formatDateTime(view.value.expiresAt) : '')
  const deliveryMethod = computed(() => view.value?.deliveryMethod || '')
  const isH5Delivery = computed(() => deliveryMethod.value === 'h5')
  const claimValidityDays = computed(() => Number(view.value?.claimValidityDays || 0))
  const accountText = computed(() => authStore.user?.email || authStore.user?.nickname || t('activity.signedIn'))

  const resultGrantType = computed(() => receipt.value?.grantType || view.value?.grantType || '')
  const resultItems = computed(() => receipt.value?.items || mine.value?.items || [])
  const resultEntitlementIds = computed(() => receipt.value?.entitlementIds || mine.value?.entitlementIds || [])
  const resultTarget = computed(() => storeContext.path(activityResultTarget(resultGrantType.value, resultEntitlementIds.value)))
  const resultLinkText = computed(() => {
    if (resultGrantType.value === 'balance') return t('grantClaim.viewBalance')
    return resultEntitlementIds.value.length === 1 ? t('activity.viewEntitlement') : t('grantClaim.viewEntitlements')
  })
  /** 嵌入模式下跳商城的链接新窗口打开 */
  const linkTarget = embed ? '_blank' : undefined

  // ── 刮刮卡：开始擦就并行发领取；擦够或点「直接揭晓」后，回执到了才揭开 ──
  const revealRequested = ref(false)
  const scratchResetKey = ref(0)
  const scratchRevealed = computed(() => revealRequested.value && !!receipt.value)

  // ── 盲盒：拆盒动画与领取并行，两者都完成才显示内容（减少动态效果时不等动画） ──
  const boxOpening = ref(false)
  const boxOpened = ref(false)

  // ── 自选礼包：选定 → 二次确认 → 领取 ──
  const selectedOptionId = ref('')
  const confirmOpen = ref(false)
  const options = computed(() => mine.value?.options || [])
  const selectedOption = computed(() => options.value.find(o => o.optionId === selectedOptionId.value) || null)

  /** 结果区：已领取，或本页领取成功（揭晓类要等揭开） */
  const showResult = computed(() => {
    if (state.value === 'claimed') return true
    if (!receipt.value) return false
    if (mode.value === 'scratch') return scratchRevealed.value
    if (mode.value === 'blindbox') return boxOpened.value
    return true
  })

  /** 有登录态才拉 /me；401（令牌失效，useApi 已清登录态）按未登录 */
  async function fetchMine(): Promise<ActivityMine | null> {
    if (!authStore.token) return null
    try {
      return await entitlementApi.getMyActivity(pathKey, activityCode, token.value)
    } catch (err: any) {
      if (err?.status === 401) return null
      throw err
    }
  }

  /** 自增序号：封面与 /me 同一序号，并发 load 只采纳最后一次的结果。silent = 不切骨架屏（刷新时保持当前界面可点） */
  let loadSeq = 0
  let readySent = false
  async function load(opts: { silent?: boolean } = {}) {
    const seq = ++loadSeq
    if (!opts.silent) loading.value = true
    try {
      const [res, me] = await Promise.all([entitlementApi.getActivity(pathKey, activityCode), fetchMine()])
      if (seq !== loadSeq) return
      view.value = res
      mine.value = me
      loadFailed.value = false
      unavailable.value = false
      resetClaimFlow()
    } catch (err: any) {
      if (seq !== loadSeq) return
      if (opts.silent && err?.reason !== 'ACTIVITY_UNAVAILABLE') return
      unavailable.value = err?.reason === 'ACTIVITY_UNAVAILABLE'
      view.value = null
      mine.value = null
      // 活动不存在 = 链接无效；其余（网络/服务异常）给重试
      loadFailed.value = err?.reason !== 'ACTIVITY_NOT_FOUND'
      loadErrorMessage.value = loadFailed.value ? (err?.message || t('common.networkError')) : ''
    } finally {
      if (seq === loadSeq) {
        loading.value = false
        nextTick(() => {
          // 首屏：第一次拿到可发送的来源后发一次 ready
          if (!readySent && view.value) readySent = postToHost('ready')
          reportHeight()
        })
      }
    }
  }

  function resetClaimFlow() {
    receipt.value = null
    revealRequested.value = false
    boxOpened.value = false
    selectedOptionId.value = ''
  }

  /** 登录后留在本页；注册后邮箱验证完回本页（见 utils/verify-return）。嵌入时不记：验证页在商城顶层，回不到宿主页 */
  const authOpts = () => ({
    redirect: route.fullPath,
    verifyReturn: embed ? null : route.fullPath,
    registration: { activityPathKey: pathKey, activityCode },
  })
  const login = () => openLogin(authOpts())
  const register = () => openRegister(authOpts())
  /** 当前账号领不了：退出后重新登录别的账号 */
  function switchAccount() {
    authStore.logout()
    openLogin(authOpts())
  }

  /** 领取；成功返回 true。失败已提示，并静默刷新视图展示最新状态 */
  async function claim(optionId?: string): Promise<boolean> {
    if (claiming.value || receipt.value || state.value !== 'claimable') return false
    claiming.value = true
    try {
      const res = await entitlementApi.claimActivity(pathKey, activityCode, {
        ...(token.value ? { t: token.value } : {}),
        ...(optionId ? { optionId } : {}),
      })
      receipt.value = res
      toast.add({ title: t('grantClaim.claimSuccess'), color: 'success', icon: 'i-lucide-circle-check' })
      postToHost('claimed', { grantType: res.grantType })
      return true
    } catch (err: any) {
      if (err?.reason === 'ACTIVITY_UNAVAILABLE') {
        unavailable.value = true
        view.value = null
        mine.value = null
        resetClaimFlow()
      }
      const soldOut = err?.reason === 'GIFT_OPTION_SOLD_OUT'
      toast.add({
        title: soldOut ? err.message : t('grantClaim.claimFailed'),
        description: soldOut ? undefined : err?.message,
        color: 'error',
        icon: 'i-lucide-circle-x',
      })
      await load({ silent: true })
      return false
    } finally {
      claiming.value = false
    }
  }

  function startScratch() {
    if (!receipt.value && !claiming.value) claimScratch()
  }

  function requestReveal() {
    revealRequested.value = true
    if (!receipt.value && !claiming.value) claimScratch()
  }

  async function claimScratch() {
    if (await claim()) return
    // 领取失败：涂层恢复，揭晓请求作废
    revealRequested.value = false
    scratchResetKey.value++
  }

  async function openBox() {
    if (boxOpening.value || boxOpened.value) return
    boxOpening.value = true
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const [ok] = await Promise.all([claim(), new Promise(r => setTimeout(r, reduceMotion ? 0 : 900))])
    boxOpening.value = false
    boxOpened.value = ok
  }

  function chooseOption(optionId: string) {
    const option = options.value.find(o => o.optionId === optionId)
    if (!option || option.soldOut || claiming.value) return
    selectedOptionId.value = optionId
    confirmOpen.value = true
  }

  async function confirmOption() {
    confirmOpen.value = false
    if (selectedOptionId.value) await claim(selectedOptionId.value)
  }

  // ── 嵌入：只发给 referrer 的 origin，且它在活动允许列表里 ──
  function postToHost(type: 'resize' | 'ready' | 'claimed', data: Record<string, unknown> = {}): boolean {
    if (!embed || window.parent === window) return false
    const origins = embedTargetOrigins(document.referrer, location.ancestorOrigins?.[0] || '', view.value?.embedOrigins || [])
    for (const origin of origins) window.parent.postMessage({ source: 'giftumo', type, activity: activityCode, ...data }, origin)
    return origins.length > 0
  }

  let lastHeight = 0
  function reportHeight() {
    const height = Math.ceil(document.body.getBoundingClientRect().height)
    if (height !== lastHeight && postToHost('resize', { height })) lastHeight = height
  }

  let resizeObserver: ResizeObserver | null = null
  /** 回到本页（如在商城顶层完成邮箱验证后，focus 或标签页重新可见）静默刷新；领取中、刮卡中（可领取态）或已出结果时不动 */
  function onWindowFocus() {
    if (claiming.value || receipt.value || state.value === 'loading' || state.value === 'claimable') return
    load({ silent: true })
  }

  function onVisibilityChange() {
    if (document.visibilityState === 'visible') onWindowFocus()
  }

  // 登录/退出后（AuthModal 留在本页）重新拉视图
  watch(() => authStore.token, () => { load() })
  watch(token, () => { load() })

  onMounted(() => {
    load()
    window.addEventListener('focus', onWindowFocus)
    document.addEventListener('visibilitychange', onVisibilityChange)
    if (embed) {
      resizeObserver = new ResizeObserver(reportHeight)
      resizeObserver.observe(document.body)
    }
  })
  onBeforeUnmount(() => {
    window.removeEventListener('focus', onWindowFocus)
    document.removeEventListener('visibilitychange', onVisibilityChange)
    resizeObserver?.disconnect()
  })

  useHead(() => ({ title: view.value?.title || t('grantClaim.title') }))

  return reactive({
    state, mode, view, mine, options, hasLinkToken, embed, enterpriseName, enterpriseInitial, expiresText, deliveryMethod, isH5Delivery, claimValidityDays, accountText, loadErrorMessage,
    claiming, receipt, showResult, resultGrantType, resultItems, resultTarget, resultLinkText, linkTarget,
    scratchResetKey, scratchRevealed, revealRequested, boxOpening, boxOpened, selectedOption, confirmOpen,
    load, login, register, switchAccount, claim, startScratch, requestReveal, openBox, chooseOption, confirmOption,
  })
}

export type ActivityPageVM = ReturnType<typeof useActivityPage>
