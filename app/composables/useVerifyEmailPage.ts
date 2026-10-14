/**
 * 邮箱激活落地页的数据与流程：挂载后校验 token，失败/过期时可重发激活邮件。
 *
 * 注册后后端发的激活链接形如 <站点域名>/verify-email?token=xxx（站点域名取业务参数
 * consumer_site_base_url）。此前这个页面不存在 —— 邮件发得出去、接口也有
 * （useAuthApi.verifyEmail），点进来却是 404，整条注册激活链路断在最后一步。
 */
import { takeVerifyReturn } from '~/utils/verify-return'

export type VerifyState = 'verifying' | 'success' | 'failed' | 'expired'

export function useVerifyEmailPage() {
  const route = useRoute()
  const { t } = useI18n()
  const toast = useToast()
  const authApi = useAuthApi()
  const storeContext = useStoreContext()
  const storeName = computed(() => storeContext.storeName.value)
  const storeLogo = computed(() => storeContext.store.value?.branding.logoUrl || '')

  const state = ref<VerifyState>('verifying')
  const errorReason = ref('')
  const resendEmail = ref('')
  const resending = ref(false)
  /** 触发注册的原页面（活动/领取/兑换页）；拿不到（过期、换了浏览器、嵌入场景分区存储）为空 */
  const returnTo = ref('')

  /** token 失效与过期分开提示：过期可自助重发，失效（已用过/伪造）重发也没用，但仍给入口以防用户拿错链接。 */
  function classifyError(err: any): VerifyState {
    // 只看 reason：message 已被 useApi 换成本地化文案，再拿它匹配 'EXPIRED' 只会永远不中
    const reason = String(err?.reason || err?.data?.reason || '').toUpperCase()
    if (reason.includes('EXPIRED')) return 'expired'
    return 'failed'
  }

  async function verify() {
    const token = (route.query.token as string) || ''
    if (!token) {
      state.value = 'failed'
      errorReason.value = t('verifyEmail.missingToken')
      return
    }
    try {
      await authApi.verifyEmail({ token })
      state.value = 'success'
      returnTo.value = takeVerifyReturn()
    } catch (err: any) {
      state.value = classifyError(err)
      // 后端只返稳定 reason，useApi 已按 apiErrors.<REASON> 换成本地化文案；
      // 语言包没登记的 reason 才会回落到后端英文 message
      errorReason.value = err?.message || ''
    }
  }

  async function handleResend() {
    if (!resendEmail.value || resending.value) return
    resending.value = true
    try {
      await authApi.resendVerifyEmail({ email: resendEmail.value })
      toast.add({ title: t('verifyEmail.resendSent'), color: 'success', icon: 'i-lucide-mail-check' })
    } catch (err: any) {
      toast.add({ title: err?.message || t('verifyEmail.resendFailed'), color: 'error' })
    } finally {
      resending.value = false
    }
  }

  onMounted(() => {
    verify()
  })

  return reactive({ storeName, storeLogo, state, errorReason, resendEmail, resending, returnTo, handleResend })
}

export type VerifyEmailPageVM = ReturnType<typeof useVerifyEmailPage>
