/**
 * 订单查询（访客找回订单）：订单号 + 下单邮箱 + 邮箱验证码 → 后端签发该访客的游客凭证 → 进订单详情。
 *
 * 交付 / 临期邮件里的「查看订单」按钮指向本页（?orderNo=…）。访客没有账号，换了浏览器或清了缓存后
 * 只能靠这里找回卡密。已登录会员直接去「我的订单」；会员单被找回时后端返 ORDER_LOOKUP_LOGIN_REQUIRED。
 */
interface LookupGuestOrderReply {
  token: string
  expiresAt: string
  orderNo: string
}

const CODE_COOLDOWN_SECONDS = 60

export function useOrderLookupPage() {
  const route = useRoute()
  const { t } = useI18n()
  const toast = useToast()
  const { post } = useApi()
  const authApi = useAuthApi()
  const authStore = useAuthStore()
  const storeContext = useStoreContext()
  const { openLogin } = useAuthModal()

  const orderNo = ref(String(route.query.orderNo || '').trim())
  const email = ref('')
  const code = ref('')
  const sending = ref(false)
  const submitting = ref(false)
  const cooldown = ref(0)
  const errorText = ref('')
  /** 命中会员订单：提示登录而不是报错 */
  const loginRequired = ref(false)
  let timer: ReturnType<typeof setInterval> | null = null

  const emailValid = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()))
  const canSend = computed(() => emailValid.value && cooldown.value === 0 && !sending.value)
  const canSubmit = computed(() => !!orderNo.value.trim() && emailValid.value && /^\d{4,8}$/.test(code.value.trim()) && !submitting.value)

  function startCooldown() {
    cooldown.value = CODE_COOLDOWN_SECONDS
    if (timer) clearInterval(timer)
    timer = setInterval(() => {
      cooldown.value -= 1
      if (cooldown.value <= 0 && timer) {
        clearInterval(timer)
        timer = null
      }
    }, 1000)
  }

  async function sendCode() {
    if (!canSend.value) return
    sending.value = true
    errorText.value = ''
    try {
      await authApi.sendEmailCode({ email: email.value.trim(), scene: 'order_lookup' })
      toast.add({ title: t('orderLookup.codeSent'), color: 'success', icon: 'i-lucide-mail-check' })
      startCooldown()
    } catch (err: any) {
      errorText.value = err?.message || t('common.networkError')
    } finally {
      sending.value = false
    }
  }

  async function submit() {
    if (!canSubmit.value) return
    submitting.value = true
    errorText.value = ''
    loginRequired.value = false
    try {
      const res = await post<LookupGuestOrderReply>('/v1/consumer/orders/lookup', {
        orderNo: orderNo.value.trim(),
        email: email.value.trim(),
        code: code.value.trim(),
      })
      authStore.setGuestSession(res.token, res.expiresAt, storeContext.currentSlug.value)
      await navigateTo(storeContext.path(`/order-detail/${encodeURIComponent(res.orderNo)}`))
    } catch (err: any) {
      if (err?.reason === 'ORDER_LOOKUP_LOGIN_REQUIRED') loginRequired.value = true
      errorText.value = err?.message || t('common.networkError')
    } finally {
      submitting.value = false
    }
  }

  onMounted(() => {
    // 已登录会员的订单都在「我的订单」里，不必再走验证码
    if (authStore.isLoggedIn) navigateTo(storeContext.path('/orders'), { replace: true })
  })
  onBeforeUnmount(() => {
    if (timer) clearInterval(timer)
  })

  return reactive({
    orderNo, email, code, sending, submitting, cooldown, errorText, loginRequired,
    canSend, canSubmit, sendCode, submit, openLogin,
  })
}

export type OrderLookupPageVM = ReturnType<typeof useOrderLookupPage>
