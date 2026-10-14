/**
 * 兑换码落地页：邮件里的链接形如 <商城地址>/redeem?code=XXXX-XXXX-XXXX-XXXX，预填 code，也可手输。
 *
 * 兑换需登录：未登录时页面照常展示，提交时打开登录弹窗，登录后回到本页（code 保留在 URL 上）。
 * 码不存在 / 已兑换 / 已过期 / 邮箱不匹配 / 邮箱未验证 / 账号停用等由后端 reason 给出，
 * useApi 已按 apiErrors.<REASON> 换成本地化文案。成功后跳权益详情。
 */
export function useRedeemPage() {
  const route = useRoute()
  const router = useRouter()
  const { t } = useI18n()
  const toast = useToast()
  const authStore = useAuthStore()
  const storeContext = useStoreContext()
  const entitlementApi = useEntitlementApi()
  const { openLogin } = useAuthModal()

  const code = ref(String(route.query.code || ''))
  const submitting = ref(false)
  const errorMsg = ref('')
  const loggedIn = computed(() => !!authStore.token)

  watch(code, () => { errorMsg.value = '' })

  async function submit() {
    const value = code.value.trim()
    if (!value || submitting.value) return
    if (!authStore.token) {
      const redirect = router.resolve({ path: route.path, query: { code: value } }).fullPath
      openLogin({ redirect, verifyReturn: redirect })
      return
    }
    submitting.value = true
    errorMsg.value = ''
    try {
      const res = await entitlementApi.redeemCode(value)
      toast.add({ title: t('redeem.success'), color: 'success', icon: 'i-lucide-circle-check' })
      await navigateTo(storeContext.path(`/entitlements/${res.entitlementId}`))
    } catch (err: any) {
      errorMsg.value = err?.message || t('common.networkError')
    } finally {
      submitting.value = false
    }
  }

  return reactive({ code, submitting, errorMsg, loggedIn, submit })
}

export type RedeemPageVM = ReturnType<typeof useRedeemPage>
