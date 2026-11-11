import { activityResultTarget, grantClaimActivityPath, grantClaimState, type GrantClaimCover, type GrantClaimMine, type GrantClaimState } from '~/utils/grant-claim'
import { formatDateTime, formatMoney } from '~/utils/money'

/**
 * 企业福利领取落地页：领取邮件里的链接形如 <商城地址>/grant/claim?token=xxx。
 *
 * 封面走公开接口（发放企业、祝福语、有效期、任务状态），未登录只看封面并被引导登录/注册；有登录态时
 * 并行拉 /me 取本人状态与金额/商品，/me 401（令牌失效）按未登录。登录后留在本页重新拉。
 * 状态码 → 页面态见 utils/grant-claim，文案归语言包。
 */
export function useGrantClaimPage() {
  const route = useRoute()
  const { t } = useI18n()
  const toast = useToast()
  const authStore = useAuthStore()
  const storeContext = useStoreContext()
  const entitlementApi = useEntitlementApi()
  const { openLogin, openRegister } = useAuthModal()

  // 存成 ref：query 里的 token 被其他逻辑去掉时不丢，只在出现新的非空值时更新
  const token = ref(String(route.query.token || ''))
  watch(() => route.query.token, (v) => {
    if (typeof v === 'string' && v) token.value = v
  })
  const view = ref<GrantClaimCover | null>(null)
  /** 本人状态与内容；null = 未登录（没有登录态或 /me 401） */
  const mine = ref<GrantClaimMine | null>(null)
  const loadFailed = ref(false)
  const unavailable = ref(false)
  const loadErrorMessage = ref('')
  const loading = ref(true)
  const claiming = ref(false)

  /** loading / invalid（缺 token 或查不到）/ error（网络等，可重试）之外按后端状态码折算 */
  const state = computed<GrantClaimState | 'loading' | 'invalid' | 'error' | 'unavailable'>(() => {
    if (loading.value) return 'loading'
    if (unavailable.value) return 'unavailable'
    if (loadFailed.value) return 'error'
    if (!view.value) return 'invalid'
    return grantClaimState(view.value, mine.value)
  })

  const enterpriseName = computed(() => view.value?.enterpriseName || t('grantClaim.unknownEnterprise'))
  const enterpriseInitial = computed(() => enterpriseName.value.charAt(0).toUpperCase())
  const isBalance = computed(() => view.value?.grantType === 'balance')
  /** 未登录、已过期/任务不可领、揭晓类未领取时没有金额与商品明细 */
  const hasContent = computed(() => {
    const m = mine.value
    if (!m) return false
    return isBalance.value ? Number(m.amount) > 0 : !!m.productId
  })
  const amountText = computed(() => mine.value ? formatMoney(mine.value.amount, mine.value.currency || 'USD') : '')
  const productValueText = computed(() =>
    mine.value && Number(mine.value.displayPrice) > 0
      ? formatMoney(mine.value.displayPrice, mine.value.displayCurrency || 'USD')
      : '',
  )
  const expiresText = computed(() => view.value?.expiresAt ? formatDateTime(view.value.expiresAt) : '')
  const deliveryMethod = computed(() => view.value?.deliveryMethod || '')
  const isH5Delivery = computed(() => deliveryMethod.value === 'h5')
  const claimValidityDays = computed(() => Number(view.value?.claimValidityDays || 0))

  /** 有登录态才拉 /me；401（令牌失效，useApi 已清登录态）按未登录 */
  async function fetchMine(): Promise<GrantClaimMine | null> {
    if (!authStore.token) return null
    try {
      return await entitlementApi.getMyGrantClaimView(token.value)
    } catch (err: any) {
      if (err?.status === 401) return null
      throw err
    }
  }

  /** 自增序号：封面与 /me 同一序号，并发 load 只采纳最后一次的结果 */
  let loadSeq = 0
  let redirecting = false
  async function load() {
    const seq = ++loadSeq
    loadFailed.value = false
    loadErrorMessage.value = ''
    if (!token.value) {
      view.value = null
      mine.value = null
      loading.value = false
      return
    }
    loading.value = true
    try {
      const [res, me] = await Promise.all([entitlementApi.getGrantClaimView(token.value), fetchMine()])
      if (seq !== loadSeq) return
      // 自选礼包只能在活动页领取：保持骨架屏直接跳过去
      const activityPath = grantClaimActivityPath(res, token.value)
      if (activityPath) {
        redirecting = true
        await navigateTo(storeContext.path(activityPath), { replace: true })
        return
      }
      view.value = res
      mine.value = me
      unavailable.value = false
    } catch (err: any) {
      if (seq !== loadSeq) return
      view.value = null
      mine.value = null
      unavailable.value = err?.reason === 'ACTIVITY_UNAVAILABLE'
      // 查不到 token = 链接无效；其余（网络/服务异常）给重试
      if (err?.reason !== 'GRANT_TASK_NOT_FOUND') {
        loadFailed.value = true
        loadErrorMessage.value = err?.message || t('common.networkError')
      }
    } finally {
      if (seq === loadSeq && !redirecting) loading.value = false
    }
  }

  /** 登录后留在本页；注册后邮箱验证完回本页（见 utils/verify-return） */
  const authOpts = () => ({
    redirect: route.fullPath,
    verifyReturn: route.fullPath,
    registration: { grantToken: token.value },
  })

  function login() {
    openLogin(authOpts())
  }

  function register() {
    openRegister(authOpts())
  }

  /** 当前账号领不了：退出后重新登录别的账号 */
  function switchAccount() {
    authStore.logout()
    openLogin(authOpts())
  }

  async function claim() {
    if (claiming.value || state.value !== 'claimable') return
    claiming.value = true
    try {
      const res = await entitlementApi.claimGrant(token.value)
      toast.add({ title: t('grantClaim.claimSuccess'), color: 'success', icon: 'i-lucide-circle-check' })
      const entitlementId = res.entitlementIds?.[0]
      await navigateTo(storeContext.path(
        res.grantType === 'product' && entitlementId ? `/entitlements/${entitlementId}` : '/balance',
      ))
    } catch (err: any) {
      toast.add({ title: t('grantClaim.claimFailed'), description: err?.message, color: 'error', icon: 'i-lucide-circle-x' })
      // 状态已变（已领取/已过期/不可领/登录失效）→ 刷新视图展示最新状态
      await load()
    } finally {
      claiming.value = false
    }
  }

  /** 已领取：余额去余额页；商品 1 个权益去权益详情，多个或没给 id 去个人中心权益列表 */
  const claimedEntitlementIds = computed(() => mine.value?.entitlementIds || [])
  const claimedTarget = computed(() =>
    storeContext.path(activityResultTarget(view.value?.grantType || '', claimedEntitlementIds.value)))

  // 登录/退出后（AuthModal 留在本页）重新拉视图
  watch(() => authStore.token, () => { load() })
  watch(token, () => { load() })

  onMounted(load)

  return reactive({
    state, view, mine, enterpriseName, enterpriseInitial, isBalance, hasContent, amountText, productValueText,
    expiresText, deliveryMethod, isH5Delivery, claimValidityDays, loadErrorMessage, claiming, claimedTarget, claimedEntitlementIds, load, login, register, switchAccount, claim,
  })
}

export type GrantClaimPageVM = ReturnType<typeof useGrantClaimPage>
