import type { GrantClaimViewBFF } from '~/generated/api/consumer_bff.pb'
import { grantClaimState, type GrantClaimState } from '~/utils/grant-claim'
import { formatDateTime, formatMoney } from '~/utils/money'

/**
 * 企业福利领取落地页：领取邮件里的链接形如 <商城地址>/grant/claim?token=xxx。
 *
 * 未登录也能看领取信息（发放企业、金额/商品、祝福语、有效期）并被引导登录/注册，登录后留在本页
 * 重新拉视图。状态码 → 页面态见 utils/grant-claim，文案归语言包。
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
  const view = ref<GrantClaimViewBFF | null>(null)
  const loadFailed = ref(false)
  const loadErrorMessage = ref('')
  const loading = ref(true)
  const claiming = ref(false)

  /** loading / invalid（缺 token 或查不到）/ error（网络等，可重试）之外按后端状态码折算 */
  const state = computed<GrantClaimState | 'loading' | 'invalid' | 'error'>(() => {
    if (loading.value) return 'loading'
    if (loadFailed.value) return 'error'
    if (!view.value) return 'invalid'
    return grantClaimState(view.value, !!authStore.token)
  })

  const enterpriseName = computed(() => view.value?.enterpriseName || t('grantClaim.unknownEnterprise'))
  const enterpriseInitial = computed(() => enterpriseName.value.charAt(0).toUpperCase())
  const isBalance = computed(() => view.value?.grantType === 'balance')
  /** 已过期/任务不可领时后端不返金额与商品明细 */
  const hasContent = computed(() => {
    const v = view.value
    if (!v) return false
    return isBalance.value ? Number(v.amount) > 0 : !!v.productId
  })
  const amountText = computed(() => view.value ? formatMoney(view.value.amount, view.value.currency || 'USD') : '')
  const productValueText = computed(() =>
    view.value && Number(view.value.displayPrice) > 0
      ? formatMoney(view.value.displayPrice, view.value.displayCurrency || 'USD')
      : '',
  )
  const expiresText = computed(() => view.value?.expiresAt ? formatDateTime(view.value.expiresAt) : '')

  /** 自增序号：并发 load 只采纳最后一次请求的结果 */
  let loadSeq = 0
  async function load() {
    const seq = ++loadSeq
    loadFailed.value = false
    loadErrorMessage.value = ''
    if (!token.value) {
      view.value = null
      loading.value = false
      return
    }
    loading.value = true
    try {
      const res = await entitlementApi.getGrantClaimView(token.value)
      if (seq !== loadSeq) return
      view.value = res
    } catch (err: any) {
      if (seq !== loadSeq) return
      view.value = null
      // 查不到 token = 链接无效；其余（网络/服务异常）给重试
      if (err?.reason !== 'GRANT_TASK_NOT_FOUND') {
        loadFailed.value = true
        loadErrorMessage.value = err?.message || t('common.networkError')
      }
    } finally {
      if (seq === loadSeq) loading.value = false
    }
  }

  const redirectHere = () => route.fullPath

  function login() {
    openLogin({ redirect: redirectHere() })
  }

  function register() {
    openRegister({ redirect: redirectHere() })
  }

  /** 当前账号领不了：退出后重新登录别的账号 */
  function switchAccount() {
    authStore.logout()
    openLogin({ redirect: redirectHere() })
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

  /** 已领取：余额去余额页，商品去个人中心看权益 */
  const claimedTarget = computed(() => storeContext.path(isBalance.value ? '/balance' : '/profile'))

  // 登录/退出后（AuthModal 留在本页）重新拉视图
  watch(() => authStore.token, () => { load() })
  watch(token, () => { load() })

  onMounted(load)

  return reactive({
    state, view, enterpriseName, enterpriseInitial, isBalance, hasContent, amountText, productValueText,
    expiresText, loadErrorMessage, claiming, claimedTarget, load, login, register, switchAccount, claim,
  })
}

export type GrantClaimPageVM = ReturnType<typeof useGrantClaimPage>
